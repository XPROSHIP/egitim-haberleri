/**
 * Toplayıcı hattı:
 *   kaynaklar → alaka süzgeci → tekrar kümeleme → görsel + tam metin → Gemini → veritabanı
 *
 * Yayın kuralı: yalnızca gerçek fotoğrafı olan haberler yayınlanır.
 * Google News kayıtları kümeleme için okunur, tek başına yayına giremez
 * (sayfanın görseli Google'ın boş yer tutucusudur).
 */
import {
  RSS_FEEDS,
  SECTION_PAGES,
  GOOGLE_NEWS_QUERIES,
  BLOCK_SOURCES,
  MAX_AI_PER_RUN,
  AUTO_PUBLISH_SCORE,
  GEMINI_MODELS,
} from './config.js'
import { fetchFeed, googleNewsRssUrl } from './rss.js'
import { fetchSectionLinks } from './section.js'
import { dedupeKey, isSameStory, slugify, hash, normalizeTitleCase } from './text.js'
import { scoreItem, detectCategory, detectProvince, detectExtraTags } from './classify.js'
import { collectForeign } from './foreign.js'
import { createGemini, enrichWithGemini, cleanBodies } from './gemini.js'
import { fetchArticle } from './article.js'

const MAX_SECTION_FETCH = 75 // tur başına açılacak en fazla bölüm bağlantısı
const MAX_PER_SECTION = 8 // her bölüm kaynağından tur başına alınacak en fazla yeni bağlantı

/** Aynı konudaki farklı kaynak kopyalarını tek kayda indirger. */
function clusterItems(items) {
  const clusters = []
  for (const item of items) {
    let target = null
    for (const c of clusters) {
      if (isSameStory(c, item)) {
        target = c
        break
      }
    }
    if (target) {
      target.duplicates.push(item)
      // Doğrudan kaynak (gerçek makale adresi) her zaman önceliklidir
      if (item.direct && !target.direct) Object.assign(target, item, { direct: true })
      else if (item.score > target.score) {
        Object.assign(target, {
          title: item.title,
          link: item.link,
          sourceName: item.sourceName,
          sourceUrl: item.sourceUrl,
          score: item.score,
          publishedAt: item.publishedAt,
          direct: item.direct,
        })
      }
    } else {
      clusters.push({ ...item, duplicates: [] })
    }
  }
  return clusters
}

function clean(raw) {
  const seen = new Set()
  return raw
    .filter((i) => i.link)
    .filter((i) => !BLOCK_SOURCES.some((b) => (i.sourceName ?? '').toLowerCase().includes(b)))
    .filter((i) => {
      if (seen.has(i.link)) return false
      seen.add(i.link)
      return true
    })
}

/**
 * Haberin kategorisini belirler.
 * Kural tabanlı tespit güçlü bir eşleşme bulduysa onu kullanır; aksi hâlde
 * modelin seçimine güvenilir.
 */
function pickCategory(text, aiCategory) {
  const rule = detectCategory(text)
  if (rule === 'mesem') return 'mesem'
  if (aiCategory && aiCategory !== 'gundem') return aiCategory
  return rule
}

/**
 * Kaynak sayfası okunamadığında (yayıncı 5xx/anti-bot) RSS özetinden gövde kurar.
 * Gemini'nin 2-3 kısa paragrafına göre daha dolu bir metin verir.
 */
function bodyFromDescription(description, title) {
  const text = String(description ?? '').trim()
  if (!text || text.length < 120) return [title]
  const sentences = text
    .split(/(?<=[.!?…])\s+(?=[A-ZÇĞİÖŞÜ0-9"«])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 40)
  if (sentences.length < 2) return [text]
  const groups = []
  for (const s of sentences) {
    const last = groups[groups.length - 1]
    if (last && (last + ' ' + s).length < 700) groups[groups.length - 1] = last + ' ' + s
    else groups.push(s)
  }
  return groups.slice(0, 6)
}

export async function collect({
  keys,
  store,
  logger = console,
  maxAi = MAX_AI_PER_RUN,
  autoPublishScore = AUTO_PUBLISH_SCORE,
  minScore = 3.5,
  enrich = true,
  saveImage = null,
  knownTitles: knownTitlesArg = null,
  knownItems: knownItemsArg = null,
} = {}) {
  const startedAt = new Date().toISOString()
  const run = {
    startedAt,
    fetched: 0,
    sectionLinks: 0,
    gnews: 0,
    clusters: 0,
    inserted: 0,
    skipped: 0,
    published: 0,
    withImage: 0,
    withFullText: 0,
    noImage: 0,
    foreign: 0,
    errors: [],
  }

  // 1) Kaynakları paralel oku
  const [rssResults, sectionResults, gnewsResults] = await Promise.all([
    Promise.allSettled(
      RSS_FEEDS.map(async (src) => {
        const items = await fetchFeed(src.url)
        return items.map((i) => ({
          ...i,
          sourceName: i.sourceName || src.name,
          sourceUrl: src.url,
          direct: true,
          feedWeight: src.weight,
          feedProvince: src.province ?? null,
          feedCategory: src.category ?? null,
        }))
      }),
    ),
    Promise.allSettled(
      SECTION_PAGES.map(async (src) => {
        const links = await fetchSectionLinks(src.url, src.prefix)
        return { name: src.name, links, weight: src.weight }
      }),
    ),
    Promise.allSettled(
      GOOGLE_NEWS_QUERIES.map(async (src) => {
        const items = await fetchFeed(googleNewsRssUrl(src.q))
        return items.map((i) => ({ ...i, queryCat: src.cat, direct: false }))
      }),
    ),
  ])

  const feedItems = []
  rssResults.forEach((f, idx) => {
    if (f.status === 'fulfilled') {
      run.fetched += f.value.length
      feedItems.push(...f.value)
    } else {
      run.errors.push(`besleme ${RSS_FEEDS[idx].name}: ${String(f.reason).slice(0, 70)}`)
    }
  })

  const knownUrls = await store.listUrls()

  // 2) Bölüm sayfalarından yeni makale bağlantılarını al
  const freshSectionLinks = []
  sectionResults.forEach((f, idx) => {
    if (f.status !== 'fulfilled') {
      run.errors.push(`bölüm ${SECTION_PAGES[idx].name}: ${String(f.reason).slice(0, 70)}`)
      return
    }
    const { name, links, weight } = f.value
    run.sectionLinks += links.length
    let addedFromSection = 0
    for (const link of links) {
      if (freshSectionLinks.length >= MAX_SECTION_FETCH) break
      if (addedFromSection >= MAX_PER_SECTION) break
      if (knownUrls.has(link)) continue
      if (freshSectionLinks.some((x) => x.link === link)) continue
      freshSectionLinks.push({ link, sourceName: name, feedWeight: weight })
      addedFromSection++
    }
  })
  logger.log(
    `[collect] ${run.fetched} RSS + ${run.sectionLinks} bölüm bağlantısı (${freshSectionLinks.length} yeni) · ${knownUrls.size} bilinen`,
  )

  // 3) Yeni bölüm bağlantılarının başlıklarını ve görsellerini al
  const sectionItems = []
  if (enrich && freshSectionLinks.length > 0) {
    let done = 0
    await Promise.all(
      freshSectionLinks.map(async ({ link, sourceName, feedWeight }) => {
        try {
          const art = await fetchArticle(link)
          const title = art.title
          if (!title) return
          sectionItems.push({
            title,
            link,
            description: art.description ?? '',
            sourceName: art.siteName || sourceName,
            sourceUrl: link,
            publishedAt: art.publishedAt ?? new Date().toISOString(),
            direct: true,
            feedWeight,
            image: art.image,
            paragraphs: art.paragraphs,
          })
        } catch {
          /* tekil hatalar akışı durdurmaz */
        } finally {
          done++
          if (done % 10 === 0) logger.log(`[collect] bölüm haberi açıldı ${done}/${freshSectionLinks.length}`)
        }
      }),
    )
    logger.log(`[collect] ${sectionItems.length} bölüm haberi başlığıyla eşleşti`)
  }

  const gnewsItems = []
  gnewsResults.forEach((f) => {
    if (f.status === 'fulfilled') {
      run.gnews += f.value.length
      gnewsItems.push(...f.value)
    }
  })

  // 4) Süzgeç + puanlama
  const pool = clean([...feedItems, ...sectionItems, ...gnewsItems])
  const scored = pool
    .map((i) => ({
      ...i,
      score: scoreItem(i),
      key: dedupeKey(i.title),
      category: i.feedCategory ?? detectCategory(`${i.title} ${i.description} ${i.queryCat ?? ''}`),
      province: i.feedProvince ?? detectProvince(`${i.title} ${i.description}`),
    }))
    .filter((i) => i.score >= minScore)
  logger.log(`[collect] ${pool.length} kayıttan ${scored.length} tanesi eğitim haberi`)

  // 5) Zaten yayınlanmış olanları ele
  const knownKeys = await store.listKeys()
  let fresh = scored.filter((i) => !knownKeys.has(i.key))

  // 5b) Aynı haberin benzer varyasyonlarını ele.
  // Anahtar (hash) birebir başlık eşleşmesini yakalar; ama aynı olay farklı
  // yayıncılarda farklı başlıklarla anlatılabiliyor. Son yayınlanan haberlerle
  // içerik kökü + trigram benzerliği ile karşılaştırıp tekrarları eliyoruz.
  const knownPool = Array.isArray(knownItemsArg) && knownItemsArg.length
    ? knownItemsArg
    : (knownTitlesArg ?? (await store.listTitles?.()) ?? []).map((t) =>
        typeof t === 'string' ? { title: t } : t,
      )
  if (knownPool.length) {
    const before = fresh.length
    fresh = fresh.filter((i) => !knownPool.some((k) => isSameStory(k, i)))
    const dropped = before - fresh.length
    if (dropped > 0) {
      logger.log(`[collect] ${dropped} benzer varyasyon elendi (tekrar koruması)`)
    }
  }
  logger.log(`[collect] ${fresh.length} yeni aday (${knownKeys.size} kayıtla karşılaştırıldı)`)

  // 6) Kümelendir — doğrudan kaynak öncelikli
  const clusters = clusterItems(fresh)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(maxAi * 2, 24))
  run.clusters = clusters.length
  logger.log(`[collect] ${clusters.length} küme işlenecek`)

  // 7) Görsel ve tam metin (doğrudan kaynaklarda)
  if (enrich) {
    await Promise.all(
      clusters.map(async (c) => {
        const isGoogleRedirect = !c.direct && /news\.google\.com/i.test(c.link || '')
        if (isGoogleRedirect) {
          if (!c.image) c.image = null
        } else if (!c.image || !(c.paragraphs?.length >= 2)) {
          try {
            const art = await fetchArticle(c.link)
            if (art) {
              if (!c.image && art.image) c.image = art.image
              if (art.paragraphs?.length >= 2 && !(c.paragraphs?.length >= 2)) {
                c.paragraphs = art.paragraphs
              } else if (art.paragraphs?.length && !c.paragraphs?.length) {
                c.paragraphs = art.paragraphs
              }
              if (art.siteName && !c.siteName) c.siteName = art.siteName
            }
          } catch {
            /* yoksay */
          }
        }
        if (c.image) run.withImage++
        if (c.paragraphs?.length >= 2) run.withFullText++
        if (c.image && saveImage) {
          const saved = await saveImage(c.image, c.link, c)
          if (saved) c.localImage = saved
        }
      }),
    )
  }

  // 7b) Gövde temizliği: reklam, "ilgili haberler" ve benzeri kalıntılar
  // ucuz modelle (flash-lite) toplu hâlde ayıklanır. Metnin özü korunur,
  // sadece çöp temizlenir — sesli okuma da böylece temiz olur.
  if (enrich) {
    try {
      const cleaner = createGemini(keys, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'])
      const cleaned = await cleanBodies(cleaner, clusters)
      let changed = 0
      for (const c of clusters) {
        const next = cleaned.get(c.key)
        if (next) {
          c.paragraphs = next
          changed++
        }
      }
      if (changed) logger.log(`[collect] ${changed} haberin metni temizlendi`)
    } catch (err) {
      run.errors.push(`temizleme: ${String(err?.message ?? err).slice(0, 90)}`)
    }
  }

  // 8) Görseli olmayanlar yayınlanmaz.
  //    Ancak görseli OLUP yüklenemeyen haber yayından düşmez: depolama dolu,
  //    kaynak engelli gibi geçici durumlarda bütün tur boşa gitmesin. Böyle
  //    haberler görselsiz yayınlanır, arayüz kategori renkli yedeği gösterir;
  //    metin ve ses yerinde kalır.
  const withImage = clusters.filter((c) => c.localImage || c.image)
  const localOnly = withImage.filter((c) => c.localImage).length
  run.noImage = clusters.length - withImage.length
  logger.log(
    `[collect] görsel: ${localOnly}, yedeğe düşecek: ${withImage.length - localOnly}, tam metin: ${run.withFullText}, görselsiz elenen: ${run.noImage}`,
  )

  // 9) Gemini ile başlık, özet, etiket, kategori
  const targets = withImage.slice(0, maxAi)
  const gemini = createGemini(keys, GEMINI_MODELS)
  let enriched = []
  try {
    enriched = await enrichWithGemini(gemini, targets)
    logger.log(`[collect] Gemini ${enriched.length}/${targets.length} kaydı işledi`)
  } catch (err) {
    run.errors.push(`gemini: ${String(err.message ?? err).slice(0, 140)}`)
    logger.warn('[collect] Gemini başarısız, ham başlıklar kullanılacak')
    enriched = targets.map((c) => ({ cluster: c, ai: null }))
  }

  // 10) Haber kayıtlarına dönüştür
  const items = enriched.map(({ cluster, ai }) => {
    const title = normalizeTitleCase(ai?.title || cluster.title, cluster.title, {
      bodyText: cluster.paragraphs,
    })
    const rawLen = Array.isArray(cluster.paragraphs) ? cluster.paragraphs.join(' ').length : 0
    const aiLen = Array.isArray(ai?.paragraphs) ? ai.paragraphs.join(' ').length : 0
    const fullText = Array.isArray(cluster.paragraphs) && cluster.paragraphs.length >= 2
    const sourceName = cluster.siteName || cluster.sourceName || 'Eğitim Haberleri'
    return {
      id: `n_${hash(cluster.key)}_${Date.now().toString(36)}`,
      slug: `${slugify(title)}-${cluster.key.slice(0, 6)}`,
      title,
      excerpt: ai?.excerpt || cluster.description || title,
      body: fullText
        ? (aiLen >= rawLen * 0.85 && (ai?.paragraphs?.length ?? 0) >= 2 ? ai.paragraphs : cluster.paragraphs)
        : (ai?.paragraphs?.length
            ? ai.paragraphs
            : bodyFromDescription(cluster.description, title)),
      // Kategori önceliği: kural tabanlı tespit güçlü bir eşleşme bulduysa
      // (ör. MESEM terimleri) modelin seçiminden önce gelir. Model, terimi
      // bilmediği kategorileri "gundem" seçebiliyor ve MESEM hep boş kalıyordu.
      category: pickCategory(`${title} ${cluster.description ?? ''}`, ai?.category),
      // Ana kategorisi Çorum olsa bile MESEM haberi "mesem" etiketiyle
      // MESEM kategorisinde de listelenir.
      tags: [
        ...new Set([
          ...(ai?.tags?.length ? ai.tags : [sourceName]),
          ...detectExtraTags(`${title} ${cluster.description ?? ''}`),
        ]),
      ],
      source: { name: sourceName, url: cluster.link, image: cluster.localImage || cluster.image || null },
      publishedAt: cluster.publishedAt,
      views: 0,
      likes: 0,
      commentsCount: 0,
      featured: Boolean(ai?.featured) || cluster.score >= 8.5,
      province: ai?.province || cluster.province || undefined,
      fullText,
      score: cluster.score,
      dedupeKey: cluster.key,
      rawTitle: cluster.title,
      status: cluster.score >= autoPublishScore ? 'published' : 'review',
      lang: 'tr',
    }
  })

  // 10b) Gemini başlık/özetleri sadeleştirdikten sonra son tekrar kontrolü:
  // Aynı turdaki yeni haberler arasında ve bilinen havuzla çift olayları ele.
  const dedupedItems = []
  let postDropped = 0
  for (const item of items) {
    const dupKnown = knownPool.length > 0 && knownPool.some((k) => isSameStory(k, item))
    const dupBatch = dedupedItems.some((k) => isSameStory(k, item))
    if (dupKnown || dupBatch) {
      postDropped++
      continue
    }
    dedupedItems.push(item)
  }
  if (postDropped > 0) {
    logger.log(`[collect] Gemini sonrası ${postDropped} tekrar haber elendi`)
  }

  // 11) Yabancı dilde eğitim haberleri (İngilizce kaynaklar, Türkçeye çevrilir)
  let foreignItems = []
  if (enrich) {
    try {
      foreignItems = await collectForeign({ keys, logger, saveImage, knownUrls: knownUrls })
    } catch (err) {
      run.errors.push(`foreign: ${String(err?.message ?? err).slice(0, 90)}`)
    }
  }
  if (foreignItems.length) {
    dedupedItems.push(...foreignItems)
    run.foreign = foreignItems.length
  }

  const result = await store.upsert(dedupedItems)
  run.inserted = result.inserted
  run.skipped = result.skipped
  run.published = dedupedItems.filter((i) => i.status === 'published').length
  run.finishedAt = new Date().toISOString()

  return { run, items: result.items ?? dedupedItems }
}
