/** Depolama katmanı: bellek (test), JSON dosya (yerel), D1 ve Supabase (üretim). */
import { sanitizeBodyParagraphs } from './article.js'

const itemUrl = (i) => i?.source?.url ?? i?.url ?? ''

export function createMemoryStore(initial = []) {
  let rows = [...initial]
  return {
    name: 'memory',
    async listKeys() {
      return new Set(rows.map((r) => r.dedupeKey).filter(Boolean))
    },
    async listUrls() {
      return new Set(rows.map(itemUrl).filter(Boolean))
    },
    async listTitles() {
      return rows.flatMap((r) => [r.title, r.rawTitle].filter(Boolean))
    },
    async upsert(items) {
      const known = new Set(rows.map((r) => r.dedupeKey).filter(Boolean))
      const fresh = items.filter((i) => !known.has(i.dedupeKey))
      rows = [...fresh, ...rows]
      return { inserted: fresh.length, skipped: items.length - fresh.length, items: rows }
    },
    async all() {
      return rows
    },
    async page({ limit = 20, offset = 0, q = '', category = '' } = {}) {
      let list = [...rows]
      if (category) {
        const cLow = category.toLowerCase()
        list = list.filter((r) => (r.category || '').toLowerCase() === cLow || (r.tags || []).some((t) => t.toLowerCase() === cLow))
      }
      if (q) {
        const qLow = q.toLowerCase()
        list = list.filter((r) =>
          (r.title || '').toLowerCase().includes(qLow) ||
          (r.excerpt || '').toLowerCase().includes(qLow) ||
          (r.source?.name || '').toLowerCase().includes(qLow),
        )
      }
      const total = list.length
      const items = list.slice(offset, offset + limit)
      return { items, total, hasMore: offset + items.length < total }
    },
    async bySlug(slug) {
      return rows.find((r) => r.slug === slug) ?? null
    },
  }
}

/** Node için dosya tabanlı depo. */
export function createJsonStore(path) {
  return {
    name: `json:${path}`,
    async listKeys() {
      return new Set((await readJson(path)).map((r) => r.dedupeKey).filter(Boolean))
    },
    async listUrls() {
      return new Set((await readJson(path)).map(itemUrl).filter(Boolean))
    },
    async listTitles() {
      return (await readJson(path)).flatMap((r) => [r.title, r.rawTitle].filter(Boolean))
    },
    async upsert(items) {
      const rows = await readJson(path)
      const known = new Set(rows.map((r) => r.dedupeKey).filter(Boolean))
      const fresh = items.filter((i) => !known.has(i.dedupeKey))
      const merged = [...fresh, ...rows].sort(
        (a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt),
      )
      await writeJson(path, merged)
      return { inserted: fresh.length, skipped: items.length - fresh.length, items: merged }
    },
    async all() {
      return readJson(path)
    },
    async bySlug(slug) {
      return (await readJson(path)).find((r) => r.slug === slug) ?? null
    },
  }
}

/** Cloudflare D1 — Worker ile aynı hesapta, ücretsiz (5 GB). */
export function createD1Store(db) {
  return {
    name: 'd1',
    async listKeys() {
      const { results } = await db
        .prepare('SELECT dedupe_key FROM news WHERE dedupe_key IS NOT NULL LIMIT 20000')
        .all()
      return new Set(results.map((r) => r.dedupe_key).filter(Boolean))
    },
    async listUrls() {
      const { results } = await db
        .prepare('SELECT source_url FROM news WHERE source_url IS NOT NULL LIMIT 20000')
        .all()
      return new Set(results.map((r) => r.source_url).filter(Boolean))
    },
    /**
     * Son yayınlanan haberlerin başlıkları.
     * Aynı haberin farklı varyasyonlarının tekrar yayınlanmasını engellemek
     * için başlık benzerliği karşılaştırmasında kullanılır.
     */
    async listTitles(limit = 500) {
      const { results } = await db
        .prepare(
          `SELECT title, raw_title FROM news
           WHERE published_at > datetime('now', '-21 days')
           ORDER BY published_at DESC LIMIT ?`,
        )
        .bind(limit)
        .all()
      return results.flatMap((r) => [r.title, r.raw_title].filter(Boolean))
    },
    async upsert(items) {
      if (items.length === 0) return { inserted: 0, skipped: 0, items: [] }

      // Ön-kontrol: zaten D1'de olan ve gövde/özeti uzamamış kayıtları
      // hiç yazmadan atla (D1 satır yazma kotasını %90+ korur).
      const normalized = items.map((i) => {
        const cleanBody = sanitizeBodyParagraphs(i.body ?? [])
        const bodyJson = JSON.stringify(cleanBody)
        return { raw: i, cleanBody, bodyJson, excerpt: String(i.excerpt ?? '') }
      })

      const existingMap = new Map()
      const keys = [...new Set(normalized.map((x) => x.raw.dedupeKey).filter(Boolean))]
      for (let i = 0; i < keys.length; i += 50) {
        const slice = keys.slice(i, i + 50)
        const marks = slice.map(() => '?').join(',')
        const { results } = await db
          .prepare(
            `SELECT dedupe_key, LENGTH(body) AS body_len, LENGTH(excerpt) AS excerpt_len
             FROM news WHERE dedupe_key IN (${marks})`,
          )
          .bind(...slice)
          .all()
        for (const r of results || []) {
          existingMap.set(r.dedupe_key, {
            bodyLen: Number(r.body_len ?? 0),
            excerptLen: Number(r.excerpt_len ?? 0),
          })
        }
      }

      const toWrite = normalized.filter((x) => {
        const k = x.raw.dedupeKey
        if (!k || !existingMap.has(k)) return true
        const prev = existingMap.get(k)
        return x.bodyJson.length > prev.bodyLen || x.excerpt.length > prev.excerptLen
      })

      if (toWrite.length === 0) {
        return { inserted: 0, skipped: items.length, items }
      }

      // Gövde ve özet kısalırsa üzerine yazılmaz; ayrıca indeksli sütunlar
      // (category, status, province, published_at) çakışmada güncellenmez.
      const stmt = db.prepare(`
        INSERT INTO news (id, slug, title, excerpt, body, category, tags, source_name, source_url,
                          source_image, published_at, views, likes, featured, province, score,
                          dedupe_key, status, raw_title, full_text, lang)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(dedupe_key) DO UPDATE SET
          excerpt=CASE WHEN LENGTH(excluded.excerpt) > LENGTH(news.excerpt) THEN excluded.excerpt ELSE news.excerpt END,
          body=CASE WHEN LENGTH(excluded.body) > LENGTH(news.body) THEN excluded.body ELSE news.body END,
          source_image=COALESCE(news.source_image, excluded.source_image),
          full_text=CASE WHEN LENGTH(excluded.body) > LENGTH(news.body) THEN excluded.full_text ELSE news.full_text END
        WHERE LENGTH(excluded.body) > LENGTH(news.body) OR LENGTH(excluded.excerpt) > LENGTH(news.excerpt)
      `)
      const bound = toWrite.map(({ raw: i, cleanBody, bodyJson, excerpt }) =>
        stmt.bind(
          i.id,
          i.slug,
          i.title,
          excerpt,
          bodyJson,
          i.category,
          JSON.stringify(i.tags ?? []),
          i.source.name,
          i.source.url,
          i.source.image ?? null,
          i.publishedAt,
          i.views ?? 0,
          i.likes ?? 0,
          i.featured ? 1 : 0,
          i.province ?? null,
          i.score ?? 0,
          i.dedupeKey,
          i.status ?? 'published',
          i.rawTitle ?? null,
          cleanBody.length >= 2 || i.fullText ? 1 : 0,
          i.lang ?? 'tr',
        ),
      )
      const result = await db.batch(bound)
      const inserted = result.reduce((sum, r) => sum + (r?.meta?.changes ?? 0), 0)
      return { inserted, skipped: items.length - inserted, items }
    },
    async all(limit = 5000, includeBody = false) {
      const sql = includeBody
        ? `SELECT * FROM news WHERE status = 'published' ORDER BY published_at DESC LIMIT ?`
        : `SELECT id, slug, title, excerpt, category, tags, source_name, source_url,
                  source_image, published_at, views, likes, featured, province, score,
                  status, raw_title, full_text, lang, audio_id, audio_duration
           FROM news WHERE status = 'published' ORDER BY published_at DESC LIMIT ?`
      const { results } = await db.prepare(sql).bind(limit).all()
      return results.map(fromRow)
    },
    async page({ limit = 20, offset = 0, q = '', category = '', includeBody = false } = {}) {
      const conditions = ["status = 'published'"]
      const bindings = []
      const cleanCat = String(category || '').trim()
      if (cleanCat) {
        conditions.push('(LOWER(category) = LOWER(?) OR LOWER(tags) LIKE LOWER(?))')
        bindings.push(cleanCat, `%"${cleanCat}"%`)
      }
      const cleanQ = String(q || '').trim()
      if (cleanQ) {
        conditions.push('(title LIKE ? OR excerpt LIKE ? OR source_name LIKE ? OR tags LIKE ?)')
        const pat = `%${cleanQ}%`
        bindings.push(pat, pat, pat, pat)
      }
      const where = conditions.join(' AND ')
      const countSql = `SELECT COUNT(*) AS total FROM news WHERE ${where}`
      const countRow = bindings.length
        ? await db.prepare(countSql).bind(...bindings).first()
        : await db.prepare(countSql).first()
      const total = Number(countRow?.total ?? 0)

      const cols = includeBody
        ? '*'
        : `id, slug, title, excerpt, category, tags, source_name, source_url,
           source_image, published_at, views, likes, featured, province, score,
           status, raw_title, full_text, lang, audio_id, audio_duration`
      const dataSql = `SELECT ${cols} FROM news WHERE ${where} ORDER BY published_at DESC LIMIT ? OFFSET ?`
      const { results } = bindings.length
        ? await db.prepare(dataSql).bind(...bindings, limit, offset).all()
        : await db.prepare(dataSql).bind(limit, offset).all()
      const items = (results || []).map(fromRow)
      return { items, total, hasMore: offset + items.length < total }
    },
    async bySlug(slug) {
      const row = await db.prepare('SELECT * FROM news WHERE slug = ?').bind(slug).first()
      if (!row) return null
      const item = fromRow(row)
      return { ...item, body: sanitizeBodyParagraphs(item.body) }
    },
  }
}

/** Supabase (PostgREST) deposu. */
export function createSupabaseStore(url, serviceKey) {
  const base = `${url.replace(/\/$/, '')}/rest/v1`
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'content-type': 'application/json',
  }
  return {
    name: 'supabase',
    async listKeys() {
      const res = await fetch(`${base}/news?select=dedupe_key&limit=5000`, { headers })
      if (!res.ok) throw new Error(`Supabase listKeys ${res.status}`)
      return new Set((await res.json()).map((r) => r.dedupe_key).filter(Boolean))
    },
    async listUrls() {
      const res = await fetch(`${base}/news?select=source_url&limit=5000`, { headers })
      if (!res.ok) throw new Error(`Supabase listUrls ${res.status}`)
      return new Set((await res.json()).map((r) => r.source_url).filter(Boolean))
    },
    async upsert(items) {
      const payload = items.map((i) => ({
        id: i.id,
        slug: i.slug,
        title: i.title,
        excerpt: i.excerpt,
        body: i.body,
        category: i.category,
        tags: i.tags,
        source_name: i.source.name,
        source_url: i.source.url,
        source_image: i.source.image ?? null,
        published_at: i.publishedAt,
        views: i.views,
        likes: i.likes ?? 0,
        featured: i.featured,
        province: i.province ?? null,
        score: i.score,
        dedupe_key: i.dedupeKey,
        status: i.status,
        full_text: i.fullText,
      }))
      const res = await fetch(`${base}/news?on_conflict=dedupe_key`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error(`Supabase upsert ${res.status}`)
      return { inserted: payload.length, skipped: 0, items: payload }
    },
    async all(limit = 500) {
      const res = await fetch(
        `${base}/news?select=*&status=eq.published&order=published_at.desc&limit=${limit}`,
        { headers },
      )
      if (!res.ok) throw new Error(`Supabase all ${res.status}`)
      return (await res.json()).map(fromRow)
    },
    async bySlug(slug) {
      const res = await fetch(`${base}/news?select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`, {
        headers,
      })
      if (!res.ok) throw new Error(`Supabase bySlug ${res.status}`)
      const rows = await res.json()
      return rows[0] ? fromRow(rows[0]) : null
    },
  }
}

function parseJson(value, fallback) {
  if (Array.isArray(value)) return value
  if (typeof value !== 'string' || !value) return fallback
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

export function fromRow(r) {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    body: parseJson(r.body, []),
    category: r.category,
    tags: parseJson(r.tags, []),
    source: { name: r.source_name, url: r.source_url, image: r.source_image ?? undefined },
    publishedAt: r.published_at,
    views: r.views ?? 0,
    likes: r.likes ?? 0,
    commentsCount: 0,
    featured: !!r.featured,
    province: r.province ?? undefined,
    dedupeKey: r.dedupe_key ?? undefined,
    score: r.score ?? 0,
    fullText: !!r.full_text,
    lang: r.lang ?? 'tr',
    rawTitle: r.raw_title ?? undefined,
    hasAudio: !!r.audio_id,
    audioDuration: r.audio_duration ?? undefined,
    /** Sesin üretildiği okuma tarifi sürümü (yalnızca kayıt/denetim amaçlı). */
    audioRecipe: r.audio_recipe ?? undefined,
    /**
     * Ses kotası dolduğu için sesi silinmiş haber. Bir daha seslendirilmez;
     * aksi halde silme ile üretim birbirini kovalar.
     */
    audioRetired: !!r.audio_retired,
  }
}

async function readJson(path) {
  try {
    const { readFile } = await import('node:fs/promises')
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    return []
  }
}

async function writeJson(path, data) {
  const { writeFile } = await import('node:fs/promises')
  await writeFile(path, JSON.stringify(data, null, 2), 'utf8')
}
