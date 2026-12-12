/**
 * Birleşik e-Gazete Arşiv Servisi (/api/gazete-arsiv)
 * - mode=list: Son 7+ geçmiş sayıyı listeler (offset/limit destekli)
 * - mode=resolve: Seçilen tarih veya ref için tam GazeteItem (PDF veya sayfalar) döndürür
 */

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

const TR_MONTHS = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
]

const TR_MONTHS_MAP = {
  ocak: '01', subat: '02', 'şubat': '02', mart: '03', nisan: '04', mayis: '05', 'mayıs': '05',
  haziran: '06', temmuz: '07', agustos: '08', 'ağustos': '08', eylul: '09', 'eylül': '09',
  ekim: '10', kasim: '11', 'kasım': '11', aralik: '12', 'aralık': '12',
}

function getTurkeyIso(offsetDays = 0) {
  const trNow = new Date(Date.now() + 3 * 3600 * 1000 + offsetDays * 86400 * 1000)
  const y = trNow.getUTCFullYear()
  const m = String(trNow.getUTCMonth() + 1).padStart(2, '0')
  const d = String(trNow.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function addDaysIso(iso, deltaDays) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d) + deltaDays * 86400 * 1000)
  return dt.toISOString().slice(0, 10)
}

function formatTurkishDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''))
  if (!m) return String(iso || '')
  const monthName = TR_MONTHS[Number(m[2]) - 1] || m[2]
  return `${Number(m[3])} ${monthName} ${m[1]}`
}

function normalizeKey(raw = '') {
  const n = String(raw)
    .toLowerCase()
    .replace(/[çğıöşüâîû]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c] || c)
    .replace(/\bgazetesi\b/g, '')
    .replace(/\bcorum\s+hakimiyet\b/g, 'hakimiyet')
    .replace(/\bgiresun\s+/g, '')
    .replace(/[^a-z0-9]/g, '')
  if (n === 'starkibris') return 'kibrisstar'
  return n
}

function extractIsoFromText(raw = '') {
  const s = String(raw).toLowerCase()
  const trM = s.match(/(\d{1,2})[-_\s]+(ocak|subat|şubat|mart|nisan|mayis|mayıs|haziran|temmuz|agustos|ağustos|eylul|eylül|ekim|kasim|kasım|aralik|aralık)[-_\s]+((?:19|20)\d{2})/)
  if (trM && TR_MONTHS_MAP[trM[2]]) {
    return `${trM[3]}-${TR_MONTHS_MAP[trM[2]]}-${String(trM[1]).padStart(2, '0')}`
  }
  const isoM = s.match(/((?:19|20)\d{2})[-_](\d{2})[-_](\d{2})/)
  if (isoM) return `${isoM[1]}-${isoM[2]}-${isoM[3]}`
  const dmyM = s.match(/(\d{2})\.(\d{2})\.((?:19|20)\d{2})/)
  if (dmyM) return `${dmyM[3]}-${dmyM[2]}-${dmyM[1]}`
  const compactM = s.match(/(?<!\d)(\d{2})(\d{2})((?:19|20)\d{2})(?!\d)/)
  if (compactM && Number(compactM[2]) >= 1 && Number(compactM[2]) <= 12 && Number(compactM[1]) >= 1 && Number(compactM[1]) <= 31) {
    return `${compactM[3]}-${compactM[2]}-${compactM[1]}`
  }
  return ''
}

function clampFutureIso(iso, fallbackChunk = '') {
  const maxAllowed = getTurkeyIso(1)
  const today = getTurkeyIso(0)
  if (!iso || iso <= maxAllowed) return iso
  const rec = extractIsoFromText(fallbackChunk)
  if (rec && rec <= maxAllowed) return rec
  return today
}

async function fetchText(url, extraHeaders = {}) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'text/html,application/json,*/*', ...extraHeaders },
  })
  if (!res.ok) return null
  return await res.text()
}

async function fetchJson(url, extraHeaders = {}) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json', ...extraHeaders },
  })
  if (!res.ok) return null
  return await res.json().catch(() => null)
}

const DIRECT_DAILIES = new Set([
  'cumhuriyet', 'birgun', 'sozcu', 'posta', 'fanatik',
  'aydinlik', 'milligazete', 'yenicag', 'anayurt',
  'telgraf', 'oncu', 'yesilgiresun', 'yenialanya',
])

const TEBILISIM_SITES = {
  sonsoz: { name: 'Sonsöz', base: 'https://sonsoz.com.tr', listPath: '/egazete', linkPrefix: '/egazete/' },
  hakimiyet: { name: 'Hakimiyet', base: 'https://www.corumhakimiyet.net', listPath: '/egazete', linkPrefix: '/egazete/' },
  corumhaber: { name: 'Çorum Haber', base: 'https://corumhaber.net', listPath: '/e-gazete', linkPrefix: '/e-gazete/' },
  baskent: { name: 'Başkent', base: 'https://www.baskentgazete.com.tr', listPath: '/egazete', linkPrefix: '/egazete/' },
  egetelgraf: { name: 'Ege Telgraf', base: 'https://egetelgraf.com', listPath: '/edergi/kategori/genel', linkPrefix: '/edergi/' },
  konyayenigun: { name: 'Konya Yenigün', base: 'https://www.konyayenigun.com', listPath: '/egazete', linkPrefix: '/egazete/' },
  sok: { name: 'Şok', base: 'https://www.sokgazetesi.com.tr', listPath: '/edergi', linkPrefix: '/edergi/' },
  '5ocak': { name: '5 Ocak', base: 'https://www.5ocakgazetesi.com', listPath: '/edergi', linkPrefix: '/edergi/' },
  antalyaekspres: { name: 'Antalya Ekspres', base: 'https://www.antalyaekspres.com.tr', listPath: '/egazete', linkPrefix: '/egazete/' },
  alanyapostasi: { name: 'Alanya Postası', base: 'https://www.alanyapostasi.com.tr', listPath: '/edergi/kategori/e-gazete', linkPrefix: '/edergi/' },
  alanyaturk: { name: 'Alanya Türk', base: 'https://www.alanyaturk.com', listPath: '/egazete', linkPrefix: '/egazete/' },
  korfez: { name: 'Körfez Gazetesi', base: 'https://www.antalyakorfez.com', listPath: '/egazete', linkPrefix: '/egazete/' },
  pusula: { name: 'Pusula Gazetesi', base: 'https://www.batmanpusula.com', listPath: '/e-gazete', linkPrefix: '/e-gazete/' },
  denizligunes: { name: 'Denizli Güneş', base: 'https://www.denizligunes.com', listPath: '/edergi', linkPrefix: '/edergi/' },
  kastamonuistiklal: { name: 'Kastamonu İstiklal', base: 'https://www.kastamonuistiklal.com', listPath: '/e-gazete', linkPrefix: '/e-gazete/' },
  muskarahaber: { name: 'Muşkara Haber', base: 'https://www.muskarahaber.com', listPath: '/egazete', linkPrefix: '/egazete/' },
  buyuklimanpostasi: { name: 'Büyükliman Postası', base: 'https://www.buyuklimanpostasi.com', listPath: '/edergi', linkPrefix: '/edergi/' },
}

const ARSIVGALERI_SITES = {
  hurses: { name: 'Hürses', base: 'https://www.haberantalya.com', listPath: '/gazete-arsivi', imgHost: 'images.haberantalya.com', prefix: 'hurses-' },
  giresunileri: { name: 'Giresun İleri', base: 'https://www.giresunileri.com', listPath: '/gazete-arsivi', imgHost: 'images.giresunileri.com', prefix: '' },
  gunaydin: { name: 'Günaydın', base: 'https://www.gunaydingazetesi.com.tr', listPath: '/gazete-arsivi', imgHost: 'images.gunaydingazetesi.com.tr', prefix: '' },
  gazetekayseri: { name: 'Gazete Kayseri', base: 'https://www.gazetekayseri.com.tr', listPath: '/gazete-arsivi', imgHost: 'images.gazetekayseri.com.tr', prefix: '' },
}

// ------------------------------------------------------------- 1. AKŞAM (ESMEDYA ID — 2017..2026)

function extractEsmedyaIso(item) {
  if (!item) return ''
  const pid = String(item.productId || '')
  const dmyEnd = pid.match(/\.(\d{2})(\d{2})((?:19|20)\d{2})$/)
  if (dmyEnd) {
    return `${dmyEnd[3]}-${dmyEnd[2]}-${dmyEnd[1]}`
  }
  const isoFromRel = extractIsoFromText(item.relDate || '')
  if (isoFromRel) return isoFromRel
  const isoFromName = extractIsoFromText(item.name || '')
  if (isoFromName) return isoFromName
  const pdfStr = String(item.pdf || '')
  const pdfYmd = pdfStr.match(/\/((?:19|20)\d{2})\/(\d{2})\/(\d{2})\//)
  if (pdfYmd) return `${pdfYmd[1]}-${pdfYmd[2]}-${pdfYmd[3]}`
  return ''
}

function parseAksamItem(item) {
  if (!item || !item.pdf) return null
  if (item.brandId !== 2 && !/akşam|aksam/i.test(`${item.name || ''} ${item.productId || ''}`)) return null
  const isoDate = extractEsmedyaIso(item) || getTurkeyIso(0)
  return {
    id: `aksam_${item.id}`,
    name: 'Akşam',
    title: 'Akşam',
    date: formatTurkishDate(isoDate),
    isoDate,
    ref: String(item.id),
    thumb: item.thumb ? `https://members.esmedya.com.tr/${item.thumb}` : '',
    pdf: `https://members.esmedya.com.tr/${item.pdf}`,
  }
}

async function listAksamArchive(offset, limit, latestId) {
  const trToday = getTurkeyIso(0)
  const diffDays = Math.round((new Date(trToday).getTime() - new Date('2026-11-07').getTime()) / 86400000)
  const parsedLatestId = Number(String(latestId || '').replace(/\D+/g, '')) || (17282 + diffDays)
  const startId = parsedLatestId - 1 - offset
  const items = []
  let cursor = startId
  let attempts = 0
  while (items.length < limit && cursor > 1000 && attempts < 4) {
    attempts++
    const batchSize = Math.min(limit - items.length + 5, 12)
    const ids = []
    for (let i = 0; i < batchSize && cursor > 1000; i++) ids.push(cursor--)
    const resList = await Promise.all(
      ids.map((id) => fetchJson(`https://members.esmedya.com.tr/products?productId=${id}&memberId=0`).catch(() => null))
    )
    for (const r of resList) {
      const parsed = parseAksamItem(r?.ResultTable?.[0])
      if (parsed) items.push(parsed)
    }
  }
  return {
    items: items.slice(0, limit),
    hasMore: cursor > 1000,
    nextOffset: offset + Math.max(1, startId - cursor),
  }
}

const ESMEDYA_ANCHORS = [
  [2500, '2016-01-01'],
  [5000, '2017-04-30'],
  [8000, '2018-05-29'],
  [10000, '2019-06-15'],
  [12000, '2020-09-23'],
  [13500, '2022-03-01'],
  [15000, '2024-01-17'],
  [16500, '2024-09-21'],
  [17282, '2026-11-07'],
]

async function resolveAksam(isoDate, ref) {
  if (ref && /^\d+$/.test(ref)) {
    const j = await fetchJson(`https://members.esmedya.com.tr/products?productId=${ref}&memberId=0`)
    return parseAksamItem(j?.ResultTable?.[0])
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null

  // Yakın tarihler (2026 Ekim ve sonrası): doğrudan hızlı adım taraması
  if (isoDate >= '2026-10-01') {
    const diffDays = Math.round((new Date(isoDate).getTime() - new Date('2026-11-07').getTime()) / 86400000)
    const estId = 17282 + diffDays
    const probeIds = [estId]
    for (let d = 1; d <= 12; d++) probeIds.push(estId + d, estId - d)
    for (let i = 0; i < probeIds.length; i += 6) {
      const chunk = probeIds.slice(i, i + 6).filter((x) => x > 1000)
      const resList = await Promise.all(
        chunk.map((id) => fetchJson(`https://members.esmedya.com.tr/products?productId=${id}&memberId=0`).catch(() => null))
      )
      for (const r of resList) {
        const parsed = parseAksamItem(r?.ResultTable?.[0])
        if (parsed && parsed.isoDate === isoDate) return parsed
      }
    }
    return null
  }

  // Tarihsel arşiv (2017..2026): çapa destekli ikili arama (tüm ESMedya markalarının tarihinden yararlanır)
  const trToday = getTurkeyIso(0)
  const maxEstId = 17282 + Math.max(30, Math.round((new Date(trToday).getTime() - new Date('2026-11-07').getTime()) / 86400000) + 20)
  let lo = 1500
  let hi = maxEstId
  for (let i = 0; i < ESMEDYA_ANCHORS.length; i++) {
    const [aid, adate] = ESMEDYA_ANCHORS[i]
    if (adate <= isoDate && aid > lo) lo = Math.max(1500, aid - 300)
    if (adate >= isoDate && aid < hi) hi = Math.min(maxEstId, aid + 300)
  }
  if (lo >= hi) {
    lo = 1500
    hi = maxEstId
  }

  let bestCenter = Math.floor((lo + hi) / 2)
  for (let step = 0; step < 9 && hi - lo > 14; step++) {
    const mid = Math.floor((lo + hi) / 2)
    bestCenter = mid
    let row = null
    for (const off of [0, 1, -1, 2]) {
      const j = await fetchJson(`https://members.esmedya.com.tr/products?productId=${mid + off}&memberId=0`).catch(() => null)
      const candidate = j?.ResultTable?.[0]
      if (candidate) {
        const aks = parseAksamItem(candidate)
        if (aks && aks.isoDate === isoDate) return aks
        if (extractEsmedyaIso(candidate)) {
          row = candidate
          break
        }
      }
    }
    if (!row) {
      // Boş bölge: aralığı hafifçe daralt
      lo = Math.min(hi - 1, mid + 3)
      continue
    }
    const midIso = extractEsmedyaIso(row)
    if (midIso === isoDate) {
      bestCenter = Number(row.id) || mid
      break
    }
    if (midIso < isoDate) {
      lo = Math.max(lo + 1, mid)
    } else {
      hi = Math.min(hi - 1, mid)
    }
  }

  // Hedef çevresini paralel tara (±12 ID)
  const scanIds = [bestCenter]
  for (let d = 1; d <= 12; d++) {
    scanIds.push(bestCenter + d, bestCenter - d)
  }
  for (let i = 0; i < scanIds.length; i += 8) {
    const chunk = scanIds.slice(i, i + 8).filter((x) => x > 1000)
    const resList = await Promise.all(
      chunk.map((id) => fetchJson(`https://members.esmedya.com.tr/products?productId=${id}&memberId=0`).catch(() => null))
    )
    for (const r of resList) {
      const parsed = parseAksamItem(r?.ResultTable?.[0])
      if (parsed && parsed.isoDate === isoDate) return parsed
    }
  }
  return null
}


// ------------------------------------------------------------- 2. TEBİLİŞİM & ARŞİVGALERİ & YEREL LİSTELER

async function fetchTebilisimList(site, latestDate) {
  const html = await fetchText(`${site.base}${site.listPath}`)
  if (!html) return []
  const escaped = site.linkPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`href=["'](?:${site.base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})?(${escaped}(?!kategori/)[^"'?#]+)["']`, 'gi')
  const seen = new Map()
  let m
  while ((m = re.exec(html)) !== null) {
    const href = m[1]
    const chunk = html.slice(Math.max(0, m.index - 250), Math.min(html.length, m.index + 500))
    let isoDate = extractIsoFromText(href) || extractIsoFromText(chunk)
    if (!isoDate) continue
    isoDate = clampFutureIso(isoDate, chunk)
    if (latestDate && isoDate >= latestDate) continue
    if (!seen.has(isoDate)) {
      const imgM = chunk.match(/<img[^>]+src=["']([^"']+)["']/i)
      const thumb = imgM?.[1] ? `/api/proxy-image?url=${encodeURIComponent(imgM[1])}` : ''
      seen.set(isoDate, {
        id: `${normalizeKey(site.name)}_${isoDate.replace(/-/g, '')}`,
        name: site.name,
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: href,
        thumb,
      })
    }
  }
  return [...seen.values()].sort((a, b) => b.isoDate.localeCompare(a.isoDate))
}

async function resolveTebilisim(site, isoDate, ref) {
  let detailPath = ref
  if (!detailPath) {
    const list = await fetchTebilisimList(site, '')
    detailPath = list.find((x) => x.isoDate === isoDate)?.ref || ''
  }
  if (!detailPath) return null
  const dHtml = await fetchText(detailPath.startsWith('http') ? detailPath : `${site.base}${detailPath}`)
  if (!dHtml) return null
  const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
  if (!pdfM) return null
  const imgM = dHtml.match(/https?:\/\/[^"'\s<>]*teimg\.com\/resize\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i) ||
    dHtml.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
  const rawImg = imgM ? (imgM[1] || imgM[0]) : ''
  return {
    id: `${normalizeKey(site.name)}_${isoDate.replace(/-/g, '')}`,
    name: site.name,
    title: site.name,
    date: formatTurkishDate(isoDate),
    thumb: rawImg ? `/api/proxy-image?url=${encodeURIComponent(rawImg)}` : '',
    pdf: pdfM[0],
  }
}

async function fetchArsivGaleriList(site, latestDate) {
  const html = await fetchText(`${site.base}${site.listPath}`, { Referer: `${site.base}/` })
  if (!html) return []
  const re = /href=["'](?:https?:\/\/[^"']+)?(\/gazete-arsiv\/[^"']+)["']/gi
  const seen = new Map()
  let m
  while ((m = re.exec(html)) !== null) {
    const path = m[1]
    const isoDate = clampFutureIso(extractIsoFromText(path))
    if (!isoDate) continue
    if (latestDate && isoDate >= latestDate) continue
    if (!seen.has(isoDate)) {
      const chunk = html.slice(Math.max(0, m.index - 200), Math.min(html.length, m.index + 500))
      const imgM = chunk.match(/<img[^>]+(?:src|data-src)=["']([^"']+\.(?:jpe?g|png|webp))["']/i)
      seen.set(isoDate, {
        id: `${normalizeKey(site.name)}_${isoDate.replace(/-/g, '')}`,
        name: site.name,
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: path,
        thumb: imgM?.[1] ? `/api/proxy-image?url=${encodeURIComponent(imgM[1])}` : '',
      })
    }
  }
  return [...seen.values()].sort((a, b) => b.isoDate.localeCompare(a.isoDate))
}

async function resolveArsivGaleri(site, isoDate, ref) {
  let path = ref
  if (!path) {
    const list = await fetchArsivGaleriList(site, '')
    path = list.find((x) => x.isoDate === isoDate)?.ref || ''
  }
  if (!path) return null
  const dHtml = await fetchText(`${site.base}${path}`, { Referer: `${site.base}/` })
  if (!dHtml) return null
  const imgRe = new RegExp(`https:\\/\\/${site.imgHost.replace(/\./g, '\\.')}\\/arsivgaleri\\/\\d{4}\\/\\d{2}\\/${site.prefix}[^\\s"')]+\\.(?:webp|jpe?g|png)`, 'gi')
  const rawList = [...dHtml.matchAll(imgRe)].map((x) => x[0])
  const byStem = new Map()
  for (const u of rawList) {
    const stem = u.replace(/\.(?:webp|jpe?g|png)$/i, '')
    const prev = byStem.get(stem)
    if (!prev || (/\.webp$/i.test(u) && !/\.webp$/i.test(prev))) {
      byStem.set(stem, u)
    }
  }
  const unique = [...byStem.values()]
  if (unique.length === 0) return null
  if (unique.every((u) => /\/(\d+)-[^/]+$/.test(u))) {
    unique.sort((a, b) => {
      const pa = parseInt((a.match(/\/(\d+)-[^/]+$/) || [])[1] || '0', 10)
      const pb = parseInt((b.match(/\/(\d+)-[^/]+$/) || [])[1] || '0', 10)
      return pa - pb
    })
  }
  const pages = unique.map((u, i) => ({
    page: i + 1,
    img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
  }))
  return {
    id: `${normalizeKey(site.name)}_${path.split('/').pop() || isoDate}`,
    name: site.name,
    title: `${site.name} Gazetesi`,
    date: formatTurkishDate(isoDate),
    thumb: pages[0].thumb,
    pdf: '',
    pageCount: pages.length,
    pages,
  }
}

async function fetchTorosList(latestDate) {
  const html = await fetchText('https://torosgazetesi.com/egazete/index.jsp')
  if (!html) return []
  const re = /href=["']([^"']*egazete-detay\.jsp\?id=(\d+))["'][\s\S]{0,700}?(?:src=["']([^"']*dosyalar\/egazete\/[^"']+\.(?:jpe?g|png|webp))["'][\s\S]{0,400}?)?(\d{2}\.\d{2}\.20\d{2})/gi
  const seen = new Map()
  let m
  while ((m = re.exec(html)) !== null) {
    const isoDate = extractIsoFromText(m[4])
    if (!isoDate || (latestDate && isoDate >= latestDate)) continue
    if (!seen.has(isoDate)) {
      let cover = m[3] || ''
      if (cover && !cover.startsWith('http')) cover = `https://torosgazetesi.com/${cover.replace(/^\/+/, '')}`
      seen.set(isoDate, {
        id: `toros_${isoDate.replace(/-/g, '')}`,
        name: 'Toros',
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: m[2],
        thumb: cover ? `/api/proxy-image?url=${encodeURIComponent(cover)}` : '',
      })
    }
  }
  return [...seen.values()].sort((a, b) => b.isoDate.localeCompare(a.isoDate))
}

async function resolveToros(isoDate, ref) {
  let id = ref
  if (!id) {
    const list = await fetchTorosList('')
    id = list.find((x) => x.isoDate === isoDate)?.ref || ''
  }
  if (!id) return null
  const dHtml = await fetchText(`https://torosgazetesi.com/egazete/egazete-detay.jsp?id=${id}`)
  if (!dHtml) return null
  const pdfM = dHtml.match(/(?:https?:\/\/torosgazetesi\.com\/)?dosyalar\/egazete\/[^"'\s<>#]+\.pdf/i)
  if (!pdfM) return null
  const pdfUrl = pdfM[0].startsWith('http') ? pdfM[0] : `https://torosgazetesi.com/${pdfM[0].replace(/^\/+/, '')}`
  const covM = dHtml.match(/(?:https?:\/\/torosgazetesi\.com\/)?dosyalar\/egazete\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i)
  let cover = covM?.[0] || ''
  if (cover && !cover.startsWith('http')) cover = `https://torosgazetesi.com/${cover.replace(/^\/+/, '')}`
  return {
    id: `toros_${isoDate.replace(/-/g, '')}`,
    name: 'Toros',
    title: 'Toros Gazetesi',
    date: formatTurkishDate(isoDate),
    thumb: cover ? `/api/proxy-image?url=${encodeURIComponent(cover)}` : '',
    pdf: pdfUrl,
  }
}

async function fetchAfyonSehirList(latestDate) {
  const html = await fetchText('https://afyonsehir.com/yayinlar/afyon-sehir-gazetesi/')
  if (!html) return []
  const re = /href=["'](?:https?:\/\/afyonsehir\.com)?(\/yayin\/([^"'/?#]+)\/?)["'][\s\S]{0,600}?(?:(?:data-src|src)=["'](https?:\/\/afyonsehir\.com\/wp-content\/uploads\/[^"']+\.(?:jpe?g|png|webp))["'])?/gi
  const seen = new Map()
  let m
  while ((m = re.exec(html)) !== null) {
    const slug = m[2].toLowerCase()
    if (!slug.includes('afyon')) continue
    const isoDate = extractIsoFromText(slug)
    if (!isoDate || (latestDate && isoDate >= latestDate)) continue
    if (!seen.has(isoDate)) {
      const thumbRaw = m[3] && !m[3].includes('svg') ? m[3] : ''
      seen.set(isoDate, {
        id: `afyonsehir_${isoDate.replace(/-/g, '')}`,
        name: 'Afyon Şehir',
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: m[1],
        thumb: thumbRaw ? `/api/proxy-image?url=${encodeURIComponent(thumbRaw)}` : '',
      })
    }
  }
  return [...seen.values()].sort((a, b) => b.isoDate.localeCompare(a.isoDate))
}

async function resolveAfyonSehir(isoDate, ref) {
  let path = ref
  if (!path) {
    const list = await fetchAfyonSehirList('')
    path = list.find((x) => x.isoDate === isoDate)?.ref || ''
  }
  if (!path) return null
  const dHtml = await fetchText(path.startsWith('http') ? path : `https://afyonsehir.com${path}`, { Referer: 'https://afyonsehir.com/' })
  if (!dHtml) return null
  const unique = [...new Set([...dHtml.matchAll(/https?:\/\/afyonsehir\.com\/wp-content\/uploads\/\d{4}\/\d{2}\/[^"'\s<>]+\.(?:jpe?g|png|webp)/gi)].map((x) => x[0]))]
    .filter((u) => {
      const low = u.toLowerCase()
      return !/-\d+x\d+\.(?:jpe?g|png|webp)$/.test(low) && !low.includes('cropped-') && !low.includes('logo') && !low.includes('favicon') && !low.includes('simge')
    })
  if (!unique.length) return null
  unique.sort((a, b) => {
    const pa = parseInt((a.match(/_page-(\d+)/i) || [])[1] || '0', 10)
    const pb = parseInt((b.match(/_page-(\d+)/i) || [])[1] || '0', 10)
    return pa && pb && pa !== pb ? pa - pb : 0
  })
  const pages = unique.map((u, i) => ({
    page: i + 1,
    img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
  }))
  return {
    id: `afyonsehir_${isoDate.replace(/-/g, '')}`,
    name: 'Afyon Şehir',
    title: 'Afyon Şehir Gazetesi',
    date: formatTurkishDate(isoDate),
    thumb: pages[0].thumb,
    pdf: '',
    pageCount: pages.length,
    pages,
  }
}

async function fetchAksarayEgemenList(latestDate) {
  const html = await fetchText('https://www.aksarayegemen.com.tr/e-gazeteler')
  if (!html) return []
  const re = /href=["'](?:https?:\/\/www\.aksarayegemen\.com\.tr)?(\/e-gazete\/(\d+)\/([^"'?#]+))["']/gi
  const curYear = Number(getTurkeyIso(0).slice(0, 4))
  const curMo = Number(getTurkeyIso(0).slice(5, 7))
  const seen = new Map()
  let m
  while ((m = re.exec(html)) !== null) {
    const href = m[1]
    const idNum = m[2]
    const slug = m[3].toLowerCase()
    const dm = slug.match(/(\d{1,2})-([a-zçğıöşü]+)/)
    if (!dm || !TR_MONTHS_MAP[dm[2]]) continue
    const mo = TR_MONTHS_MAP[dm[2]]
    const yr = Number(mo) > curMo + 1 ? curYear - 1 : curYear
    const isoDate = `${yr}-${mo}-${String(parseInt(dm[1], 10)).padStart(2, '0')}`
    if (latestDate && isoDate >= latestDate) continue
    if (!seen.has(idNum)) {
      const chunk = html.slice(Math.max(0, m.index - 200), Math.min(html.length, m.index + 500))
      const imgM = chunk.match(/<img[^>]+src=["']([^"']*uploads\/enews\/[^"']+)["']/i)
      const thumbRaw = imgM?.[1] ? (imgM[1].startsWith('http') ? imgM[1] : `https://www.aksarayegemen.com.tr${imgM[1]}`) : ''
      seen.set(idNum, {
        id: `aksarayegemen_${idNum}`,
        name: 'Aksaray Egemen',
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: href,
        thumb: thumbRaw ? `/api/proxy-image?url=${encodeURIComponent(thumbRaw)}` : '',
      })
    }
  }
  return [...seen.values()].sort((a, b) => b.isoDate.localeCompare(a.isoDate))
}

async function resolveAksarayEgemen(isoDate, ref) {
  let href = ref
  if (!href) {
    const list = await fetchAksarayEgemenList('')
    href = list.find((x) => x.isoDate === isoDate)?.ref || ''
  }
  if (!href) return null
  const dHtml = await fetchText(href.startsWith('http') ? href : `https://www.aksarayegemen.com.tr${href}`, { Referer: 'https://www.aksarayegemen.com.tr/e-gazeteler' })
  if (!dHtml) return null
  const pdfM = dHtml.match(/https?:\/\/(?:www\.)?aksarayegemen\.com\.tr\/uploads\/[^"'\s<>]+\.pdf/i)
  if (!pdfM) return null
  const covM = dHtml.match(/https?:\/\/(?:www\.)?aksarayegemen\.com\.tr\/uploads\/enews\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i)
  const rawThumb = covM ? covM[0].replace(/\/cropImages\/[^/]+\//, '/') : ''
  const idM = href.match(/\/e-gazete\/(\d+)/)
  return {
    id: `aksarayegemen_${idM ? idM[1] : isoDate.replace(/-/g, '')}`,
    name: 'Aksaray Egemen',
    title: 'Aksaray Egemen Gazetesi',
    date: formatTurkishDate(isoDate),
    thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
    pdf: pdfM[0],
  }
}

async function fetchLiderList(latestDate) {
  const html = await fetchText('https://www.lidergazete.com/egazete')
  if (!html) return []
  const re = /href=["'](?:https?:\/\/www\.lidergazete\.com)?(\/egazete\/(\d+))["'][\s\S]{0,400}?<img[^>]+src=["']([^"']*uploads\/[^"']+)["'][\s\S]{0,150}?(20\d{2}-\d{2}-\d{2})?/gi
  const seen = new Map()
  let m
  while ((m = re.exec(html)) !== null) {
    const idNum = m[2]
    const imgUrl = m[3].startsWith('http') ? m[3] : `https://www.lidergazete.com${m[3]}`
    const isoDate = extractIsoFromText(imgUrl) || m[4] || ''
    if (!isoDate || (latestDate && isoDate >= latestDate)) continue
    if (!seen.has(idNum)) {
      seen.set(idNum, {
        id: `lidergazete_${idNum}`,
        name: 'Lider Gazetesi',
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: m[1],
        thumb: `/api/proxy-image?url=${encodeURIComponent(imgUrl)}`,
      })
    }
  }
  return [...seen.values()].sort((a, b) => Number(b.id.split('_')[1] || 0) - Number(a.id.split('_')[1] || 0))
}

async function resolveLider(isoDate, ref) {
  let href = ref
  if (!href) {
    const list = await fetchLiderList('')
    href = list.find((x) => x.isoDate === isoDate)?.ref || ''
  }
  if (!href) return null
  const dHtml = await fetchText(href.startsWith('http') ? href : `https://www.lidergazete.com${href}`, { Referer: 'https://www.lidergazete.com/egazete' })
  if (!dHtml) return null
  const arrM = dHtml.match(/const\s+newsImages\s*=\s*(\[[\s\S]*?\])\s*;/)
  if (!arrM) return null
  const newsImages = JSON.parse(arrM[1])
  if (!Array.isArray(newsImages) || !newsImages.length) return null
  newsImages.sort((a, b) => (Number(a.sortby || 0) - Number(b.sortby || 0)) || (Number(a.id || 0) - Number(b.id || 0)))
  const pages = newsImages.filter((it) => it && it.images).map((it, i) => {
    const cleanFile = String(it.images).replace(/^\/+/, '')
    const u = cleanFile.startsWith('http') ? cleanFile : `https://www.lidergazete.com/uploads/${cleanFile}`
    return { page: i + 1, img: `/api/proxy-image?url=${encodeURIComponent(u)}`, thumb: `/api/proxy-image?url=${encodeURIComponent(u)}` }
  })
  if (!pages.length) return null
  const idM = href.match(/\/egazete\/(\d+)/)
  return {
    id: `lidergazete_${idM ? idM[1] : isoDate.replace(/-/g, '')}`,
    name: 'Lider Gazetesi',
    title: 'Lider Gazetesi',
    date: formatTurkishDate(isoDate),
    thumb: pages[0].thumb,
    pdf: '',
    pageCount: pages.length,
    pages,
  }
}

async function fetchBatmanGazetesiList(latestDate) {
  const html = await fetchText('https://www.batmangazetesi.com.tr/egazete')
  if (!html) return []
  const re = /href=["'](?:https?:\/\/www\.batmangazetesi\.com\.tr)?(\/(?:egazete|galeri)\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})-[^"']*?-(\d+)\.html)["']/gi
  const seen = new Map()
  let m
  while ((m = re.exec(html)) !== null) {
    const mo = TR_MONTHS_MAP[m[3].toLowerCase()]
    if (!mo) continue
    const isoDate = `${m[4]}-${mo}-${String(parseInt(m[2], 10)).padStart(2, '0')}`
    const gid = m[5]
    if (latestDate && isoDate >= latestDate) continue
    if (!seen.has(gid)) {
      const chunk = html.slice(Math.max(0, m.index - 200), Math.min(html.length, m.index + 500))
      const imgRe = new RegExp(`https:\\/\\/batmangazetesi-com-tr\\.cdn\\.newsdata\\.com\\.tr\\/files\\/uploads\\/gallery\\/default\\/${gid}-[^"'\\s<>]+\\.(?:webp|jpe?g|png)`, 'i')
      const imgM = chunk.match(imgRe)
      seen.set(gid, {
        id: `batmangazetesi_${gid}`,
        name: 'Batman Gazetesi',
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: m[1],
        thumb: imgM?.[0] ? `/api/proxy-image?url=${encodeURIComponent(imgM[0])}` : '',
      })
    }
  }
  return [...seen.values()].sort((a, b) => b.isoDate.localeCompare(a.isoDate))
}

async function resolveBatmanGazetesi(isoDate, ref) {
  let href = ref
  if (!href) {
    const list = await fetchBatmanGazetesiList('')
    href = list.find((x) => x.isoDate === isoDate)?.ref || ''
  }
  if (!href) return null
  const gidM = href.match(/-(\d+)\.html$/)
  if (!gidM) return null
  const gid = gidM[1]
  const dHtml = await fetchText(href.startsWith('http') ? href : `https://www.batmangazetesi.com.tr${href}`, { Referer: 'https://www.batmangazetesi.com.tr/egazete' })
  if (!dHtml) return null
  const re = new RegExp(`https://batmangazetesi-com-tr\\.cdn\\.newsdata\\.com\\.tr/files/uploads/gallery/default/${gid}-[^"'\\s<>]+\\.(?:webp|jpe?g|png)`, 'gi')
  const unique = [...new Set([...dHtml.matchAll(re)].map((x) => x[0]))]
  if (!unique.length) return null
  unique.sort((a, b) => {
    const pa = parseInt((a.match(new RegExp(`/${gid}-(\\d+)-`)) || [])[1] || '0', 10)
    const pb = parseInt((b.match(new RegExp(`/${gid}-(\\d+)-`)) || [])[1] || '0', 10)
    return pa && pb && pa !== pb ? pa - pb : 0
  })
  const pages = unique.map((u, i) => ({
    page: i + 1,
    img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
  }))
  return {
    id: `batmangazetesi_${gid}`,
    name: 'Batman Gazetesi',
    title: 'Batman Gazetesi',
    date: formatTurkishDate(isoDate),
    thumb: pages[0].thumb,
    pdf: '',
    pageCount: pages.length,
    pages,
  }
}

async function fetchMerhabaList(latestDate) {
  const html = await fetchText('https://www.merhabahaber.com/egazete/merhaba-gazetesi-1.htm', {
    Referer: 'https://www.merhabahaber.com/',
  })
  if (!html) return []
  const re = /href=["'](?:https?:\/\/www\.merhabahaber\.com)?(\/egazete\/merhaba-gazetesi\/(\d{2})-(\d{2})-(20\d{2})-(\d+)\.htm)["']/gi
  const seen = new Map()
  let m
  while ((m = re.exec(html)) !== null) {
    const isoDate = `${m[4]}-${m[3]}-${m[2]}`
    const issueId = m[5]
    if (latestDate && isoDate >= latestDate) continue
    if (!seen.has(issueId)) {
      const thumbRaw = `https://d.merhabahaber.com/gazette/${issueId}/1.jpg`
      seen.set(issueId, {
        id: `merhaba_${issueId}`,
        name: 'Merhaba Gazetesi',
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: m[1],
        thumb: `/api/proxy-image?url=${encodeURIComponent(thumbRaw)}`,
      })
    }
  }
  return [...seen.values()].sort((a, b) => b.isoDate.localeCompare(a.isoDate))
}

async function resolveMerhaba(isoDate, ref) {
  let href = ref
  if (!href) {
    const list = await fetchMerhabaList('')
    href = list.find((x) => x.isoDate === isoDate)?.ref || ''
  }
  if (!href) return null
  const idM = href.match(/-(\d+)\.htm$/i)
  const issueId = idM ? idM[1] : isoDate.replace(/-/g, '')
  const dHtml = await fetchText(
    href.startsWith('http') ? href : `https://www.merhabahaber.com${href}`,
    { Referer: 'https://www.merhabahaber.com/egazete/merhaba-gazetesi-1.htm' },
  )
  if (!dHtml) return null
  const byPage = new Map()
  const imgRe = /data-img=["'](https?:\/\/d\.merhabahaber\.com\/gazette\/\d+\/(\d+)\.jpe?g)["']/gi
  let pm
  while ((pm = imgRe.exec(dHtml)) !== null) {
    const pNum = parseInt(pm[2], 10)
    if (!byPage.has(pNum)) byPage.set(pNum, pm[1])
  }
  const pages = [...byPage.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([pNum, u]) => ({
      page: pNum,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    }))
  if (!pages.length) return null
  return {
    id: `merhaba_${issueId}`,
    name: 'Merhaba Gazetesi',
    title: 'Merhaba Gazetesi',
    date: formatTurkishDate(isoDate),
    thumb: pages[0].thumb,
    pdf: '',
    pageCount: pages.length,
    pages,
  }
}

// ------------------------------------------------------------- 2b. AGOS, TÜRKGÜN, ANALİZ, KESİN KARAR, DAMGA

const AGOS_ANCHOR_MS = Date.UTC(2026, 10, 13) // 13 Kasım 2026 = 1575. Sayı

function agosIssueFromMs(ms) {
  return 1575 + Math.round((ms - AGOS_ANCHOR_MS) / (7 * 86400000))
}

function isoFromUtcMs(ms) {
  return new Date(ms).toISOString().slice(0, 10)
}

async function listAgosArchive(offset, limit, latestDate) {
  const baseIso = latestDate || getTurkeyIso(0)
  const [by, bm, bd] = baseIso.split('-').map(Number)
  let ms = Date.UTC(by, bm - 1, bd)
  if (latestDate) ms -= 86400000
  while (new Date(ms).getUTCDay() !== 5) {
    ms -= 86400000
  }

  const items = []
  for (let i = 0; i < limit; i++) {
    const curMs = ms - (offset + i) * 7 * 86400000
    const isoDate = isoFromUtcMs(curMs)
    const [y, m] = isoDate.split('-')
    const issueNo = agosIssueFromMs(curMs)
    const thumbRaw = `https://static.agos.com.tr/${y}/${m}/agos-sayfa-1-renkli-${issueNo}.jpg`
    items.push({
      id: `agos_${issueNo}`,
      name: 'Agos',
      isoDate,
      date: formatTurkishDate(isoDate),
      ref: isoDate,
      thumb: `/api/proxy-image?url=${encodeURIComponent(thumbRaw)}`,
    })
  }
  return {
    items,
    hasMore: offset + limit < 520,
    nextOffset: offset + items.length,
  }
}

async function resolveAgos(isoDate, ref) {
  const target = ref && /^\d{4}-\d{2}-\d{2}$/.test(ref) ? ref : isoDate
  const [y0, m0, d0] = target.split('-').map(Number)
  const baseMs = Date.UTC(y0, m0 - 1, d0)

  const candidates = [isoFromUtcMs(baseMs)]
  for (let back = 0; back < 7; back++) {
    const cMs = baseMs - back * 86400000
    if (new Date(cMs).getUTCDay() === 5) {
      candidates.push(isoFromUtcMs(cMs))
      break
    }
  }
  for (let fwd = 1; fwd < 7; fwd++) {
    const cMs = baseMs + fwd * 86400000
    if (new Date(cMs).getUTCDay() === 5) {
      candidates.push(isoFromUtcMs(cMs))
      break
    }
  }

  const unique = [...new Set(candidates)]
  for (const hitIso of unique) {
    const [y, m, d] = hitIso.split('-')
    const testUrl = `https://wikilalacom.blob.core.windows.net/bookpdf/Files/EXCEL/Agos_1996/${y}/${m}/${d}_${m}_${y}/01.pdf`
    const r = await fetch(testUrl, { method: 'HEAD', headers: { 'User-Agent': UA } }).catch(() => null)
    if (r?.ok) {
      const hitMs = Date.UTC(Number(y), Number(m) - 1, Number(d))
      const issueNo = agosIssueFromMs(hitMs)
      const thumbRaw = `https://static.agos.com.tr/${y}/${m}/agos-sayfa-1-renkli-${issueNo}.jpg`
      const thumb = `/api/proxy-image?url=${encodeURIComponent(thumbRaw)}`
      const pages = Array.from({ length: 16 }, (_, i) => {
        const p = String(i + 1).padStart(2, '0')
        return {
          page: i + 1,
          img: `https://wikilalacom.blob.core.windows.net/bookpdf/Files/EXCEL/Agos_1996/${y}/${m}/${d}_${m}_${y}/${p}.pdf`,
          thumb,
        }
      })
      return {
        id: `agos_${issueNo}`,
        name: 'Agos',
        title: 'Agos',
        date: formatTurkishDate(hitIso),
        thumb,
        pdf: '',
        pageCount: 16,
        pages,
      }
    }
  }
  return null
}


/** Enews CMS siteleri (Türkgün, Kesin Karar, Damga) için sayfalı liste okuyucu. */
async function collectPaginatedList(pageFetcher, perPageEst, offset, limit, latestDate) {
  const startPage = Math.floor(offset / perPageEst) + 1
  const rawIndex = offset % perPageEst
  const pagesToFetch = [startPage]
  if (rawIndex + limit > perPageEst - 2 || latestDate) {
    pagesToFetch.push(startPage + 1)
  }
  const results = []
  const seen = new Set()
  let lastPageFull = false
  for (const p of pagesToFetch) {
    const pageItems = await pageFetcher(p)
    lastPageFull = pageItems.length >= Math.max(10, perPageEst - 5)
    for (const it of pageItems) {
      if (seen.has(it.id)) continue
      seen.add(it.id)
      if (latestDate && it.isoDate >= latestDate) continue
      results.push(it)
    }
  }
  // Eğer latestDate nedeniyle 1. sayfadan öğeler atlandıysa rawIndex'i sıfırdan al
  const sliceStart = latestDate ? 0 : rawIndex
  const items = results.slice(sliceStart, sliceStart + limit)
  return {
    items,
    hasMore: results.length > sliceStart + limit || lastPageFull,
    nextOffset: offset + items.length,
  }
}

async function fetchTurkgunPage(pageNum) {
  const html = await fetchText(`https://www.turkgun.com/e-gazeteler?page=${pageNum}`, {
    Referer: 'https://www.turkgun.com/',
  })
  if (!html) return []
  const re = /<a[^>]+href=["'](?:https?:\/\/www\.turkgun\.com)?(\/e-gazete\/(\d+)\/([^"']+))["'][^>]*>\s*<img[^>]+src=["']([^"']+\/uploads\/enews\/[^"']+)["']/gi
  const items = []
  let m
  while ((m = re.exec(html)) !== null) {
    const [, path, idStr, slug, rawThumb] = m
    const isoDate = extractIsoFromText(slug)
    if (!isoDate) continue
    const absThumb = rawThumb.startsWith('http') ? rawThumb : `https://www.turkgun.com${rawThumb}`
    items.push({
      id: `turkgun_${idStr}`,
      name: 'Türkgün',
      isoDate,
      date: formatTurkishDate(isoDate),
      ref: path,
      thumb: `/api/proxy-image?url=${encodeURIComponent(absThumb)}`,
    })
  }
  return items
}

async function resolveTurkgun(isoDate, ref) {
  let detailPath = ref
  if (!detailPath) {
    for (let p = 1; p <= 3; p++) {
      const list = await fetchTurkgunPage(p)
      const hit = list.find((x) => x.isoDate === isoDate)
      if (hit) {
        detailPath = hit.ref
        break
      }
    }
  }
  if (!detailPath) return null
  const dHtml = await fetchText(
    detailPath.startsWith('http') ? detailPath : `https://www.turkgun.com${detailPath}`,
    { Referer: 'https://www.turkgun.com/e-gazeteler' },
  )
  if (!dHtml) return null
  const pdfM = dHtml.match(/href=["'](https?:\/\/[^"'\s]+\.pdf)["']/i)
  if (!pdfM) return null
  const imgM = dHtml.match(/src=["'](https?:\/\/[^"'\s]*\/uploads\/enews\/[^"'\s]+?\.(?:png|jpg|jpeg|webp))["']/i)
  const rawThumb = imgM ? imgM[1] : ''
  return {
    id: `turkgun_${isoDate}`,
    name: 'Türkgün',
    title: 'Türkgün',
    date: formatTurkishDate(isoDate),
    thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
    pdf: pdfM[1],
  }
}

async function fetchAnalizPage(pageNum) {
  const html = await fetchText(`https://www.analizgazetesi.com.tr/gazete/?pg=${pageNum}`, {
    Referer: 'https://www.analizgazetesi.com.tr/gazete/',
  })
  if (!html) return []
  const re = /<a[^>]+href=["'](https?:\/\/www\.analizgazetesi\.com\.tr)?(\/gazete\/(\d{1,2})-([a-zçğıöşü]+)-(20\d{2})-(?:\d+-)*(\d+)\/?)["'][^>]*>[\s\S]{0,450}?<img[^>]+src=["']([^"']+)["']/gi
  const items = []
  let m
  while ((m = re.exec(html)) !== null) {
    const [, , path, dayStr, moWord, yearStr, idStr, rawImg] = m
    const mo = TR_MONTHS_MAP[moWord.toLowerCase()]
    if (!mo) continue
    const isoDate = `${yearStr}-${mo}-${String(parseInt(dayStr, 10)).padStart(2, '0')}`
    const cleanThumb = rawImg.replace(/&amp;/g, '&')
    items.push({
      id: `analiz_${idStr}_${isoDate}`,
      name: 'Analiz',
      isoDate,
      date: formatTurkishDate(isoDate),
      ref: path,
      thumb: cleanThumb.startsWith('http') ? `/api/proxy-image?url=${encodeURIComponent(cleanThumb)}` : '',
    })
  }
  return items
}

async function resolveAnaliz(isoDate, ref) {
  let detailPath = ref
  if (!detailPath) {
    for (let p = 1; p <= 3; p++) {
      const list = await fetchAnalizPage(p)
      const hit = list.find((x) => x.isoDate === isoDate)
      if (hit) {
        detailPath = hit.ref
        break
      }
    }
  }
  if (!detailPath) return null
  const detHtml = await fetchText(
    detailPath.startsWith('http') ? detailPath : `https://www.analizgazetesi.com.tr${detailPath}`,
    { Referer: 'https://www.analizgazetesi.com.tr/gazete/' },
  )
  if (!detHtml) return null
  const fancyMatches = [...detHtml.matchAll(/href=["'](https?:\/\/[^"']+\/modules\/gazete\/galleries\/[^"']+\.jpg)["']/gi)].map((x) => x[1])
  const uniqueImgs = [...new Set(fancyMatches)]
  if (!uniqueImgs.length) return null

  const pages = uniqueImgs.map((imgUrl, idx) => {
    const pageThumb = `https://www.analizgazetesi.com.tr/thumbmaker.php?src=${encodeURIComponent(imgUrl)}&w=250&h=400&s=1&a=t&q=90`
    return {
      page: idx + 1,
      img: `/api/proxy-image?url=${encodeURIComponent(imgUrl)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(pageThumb)}`,
    }
  })
  return {
    id: `analiz_${isoDate}`,
    name: 'Analiz',
    title: 'Analiz',
    date: formatTurkishDate(isoDate),
    thumb: pages[0].thumb,
    pdf: '',
    pageCount: pages.length,
    pages,
  }
}

async function fetchKesinKararPage(pageNum) {
  const html = await fetchText(`https://www.kesinkarar.com/e-gazeteler?page=${pageNum}`, {
    Referer: 'https://www.kesinkarar.com/',
  })
  if (!html) return []
  const re = /<a[^>]+href=["'](?:https?:\/\/www\.kesinkarar\.com)?(\/e-gazete\/(\d+)\/(\d{2})(\d{2})(20\d{2}))["'][^>]*>\s*<img[^>]+src=["']([^"']+\/uploads\/enews\/[^"']+)["']/gi
  const items = []
  let m
  while ((m = re.exec(html)) !== null) {
    const [, path, idStr, dd, mm, yyyy, thumbSrc] = m
    const isoDate = `${yyyy}-${mm}-${dd}`
    let rawThumb = thumbSrc.replace(/\/cropImages\/[^/]+\//, '/')
    if (rawThumb.startsWith('/')) rawThumb = `https://www.kesinkarar.com${rawThumb}`
    items.push({
      id: `kesinkarar_${idStr}`,
      name: 'Kesin Karar',
      isoDate,
      date: formatTurkishDate(isoDate),
      ref: path,
      thumb: `/api/proxy-image?url=${encodeURIComponent(rawThumb)}&crop=15.6,20.1,70.7,76.6`,
    })
  }
  return items
}

async function resolveKesinKarar(isoDate, ref) {
  let detailPath = ref
  if (!detailPath) {
    for (let p = 1; p <= 3; p++) {
      const list = await fetchKesinKararPage(p)
      const hit = list.find((x) => x.isoDate === isoDate)
      if (hit) {
        detailPath = hit.ref
        break
      }
    }
  }
  if (!detailPath) return null
  const dHtml = await fetchText(
    detailPath.startsWith('http') ? detailPath : `https://www.kesinkarar.com${detailPath}`,
    { Referer: 'https://www.kesinkarar.com/e-gazeteler' },
  )
  if (!dHtml) return null
  const pdfM = dHtml.match(/https?:\/\/(?:www\.)?kesinkarar\.com\/uploads\/[^"'\s<>]+\.pdf/i)
  if (!pdfM) return null
  const imgM = dHtml.match(/src=["']([^"']+\/uploads\/enews\/[^"']+)["']/i)
  let rawThumb = imgM ? imgM[1].replace(/\/cropImages\/[^/]+\//, '/') : ''
  if (rawThumb && rawThumb.startsWith('/')) rawThumb = `https://www.kesinkarar.com${rawThumb}`
  return {
    id: `kesinkarar_${isoDate.replace(/-/g, '')}`,
    name: 'Kesin Karar',
    title: 'Kesin Karar Gazetesi',
    date: formatTurkishDate(isoDate),
    thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}&crop=15.6,20.1,70.7,76.6` : '',
    pdf: pdfM[0],
  }
}

async function fetchDamgaPage(pageNum) {
  const html = await fetchText(`https://www.damgagazetesi.com/e-gazeteler?page=${pageNum}`, {
    Referer: 'https://www.damgagazetesi.com/',
  })
  if (!html) return []
  const re = /<a[^>]+href=["'](?:https?:\/\/www\.damgagazetesi\.com)?(\/e-gazete\/(\d+)\/([^"']+))["'][^>]*>\s*<img[^>]+src=["']([^"']+\/uploads\/enews\/[^"']+)["']/gi
  const nowIso = getTurkeyIso(0)
  let curYear = Number(nowIso.slice(0, 4))
  const curMonth = Number(nowIso.slice(5, 7))
  let prevMonth = null
  const items = []
  let m
  while ((m = re.exec(html)) !== null) {
    const [, path, idStr, slug, thumbSrc] = m
    const dm = slug.toLowerCase().match(/(\d{1,2})-([a-zçğıöşü]+)/)
    if (!dm || !TR_MONTHS_MAP[dm[2]]) continue
    const mo = Number(TR_MONTHS_MAP[dm[2]])
    if (prevMonth === null) {
      if (mo > curMonth + 1) curYear -= 1
      if (pageNum > 1 && mo > curMonth) curYear -= Math.floor((pageNum - 1) / 18)
    } else if (mo > prevMonth + 1) {
      curYear -= 1
    }
    prevMonth = mo
    const isoDate = `${curYear}-${String(mo).padStart(2, '0')}-${String(parseInt(dm[1], 10)).padStart(2, '0')}`
    const absThumb = thumbSrc.startsWith('http') ? thumbSrc : `https://www.damgagazetesi.com${thumbSrc}`
    items.push({
      id: `damga_${idStr}`,
      name: 'Damga',
      isoDate,
      date: formatTurkishDate(isoDate),
      ref: path,
      thumb: `/api/proxy-image?url=${encodeURIComponent(absThumb)}`,
    })
  }
  return items
}

async function resolveDamga(isoDate, ref) {
  let detailPath = ref
  if (!detailPath) {
    for (let p = 1; p <= 3; p++) {
      const list = await fetchDamgaPage(p)
      const hit = list.find((x) => x.isoDate === isoDate)
      if (hit) {
        detailPath = hit.ref
        break
      }
    }
  }
  if (!detailPath) return null
  const dHtml = await fetchText(
    detailPath.startsWith('http') ? detailPath : `https://www.damgagazetesi.com${detailPath}`,
    { Referer: 'https://www.damgagazetesi.com/e-gazeteler' },
  )
  if (!dHtml) return null
  const pdfM = dHtml.match(/https?:\/\/www\.damgagazetesi\.com\/uploads\/[^"'\s<>]+\.pdf/i)
    || dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
  if (!pdfM) return null
  const imgM = dHtml.match(/src=["']([^"']+\/uploads\/enews\/[^"']+)["']/i)
  const rawThumb = imgM ? (imgM[1].startsWith('http') ? imgM[1] : `https://www.damgagazetesi.com${imgM[1]}`) : ''
  return {
    id: `damga_${isoDate.replace(/-/g, '')}`,
    name: 'Damga',
    title: 'Damga Gazetesi',
    date: formatTurkishDate(isoDate),
    thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
    pdf: pdfM[0],
  }
}

// ------------------------------------------------------------- 2c. ÜRGÜP HABER, NİĞDE GÜNAYDIN

async function fetchUrgupHaberPage(pageNum) {
  const posts = await fetchJson(
    `https://www.urguphaber.com.tr/wp-json/wp/v2/posts?categories=15&per_page=10&page=${pageNum}&_embed=wp:featuredmedia`,
  )
  if (!Array.isArray(posts) || !posts.length) return []
  const out = []
  for (const p of posts) {
    const postIso = String(p?.date || '').slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(postIso)) continue
    const content = String(p?.content?.rendered || '')
    const dflipM = content.match(/"source"\s*:\s*"(https?:\\\/\\\/[^"]+\.pdf)"/i)
    const directPdfM = content.match(/https?:\/\/www\.urguphaber\.com\.tr\/wp-content\/uploads\/[^"'\s<>]+\.pdf/i)
    const pdfUrl = dflipM ? dflipM[1].replace(/\\\//g, '/') : (directPdfM ? directPdfM[0] : '')
    if (!pdfUrl) continue
    const coverIso = addDaysIso(postIso, 1)
    const thumb = p?._embedded?.['wp:featuredmedia']?.[0]?.source_url || ''
    out.push({
      id: `urguphaber_${p.id}_${coverIso.replace(/-/g, '')}`,
      name: 'Ürgüp Haber',
      isoDate: coverIso,
      date: formatTurkishDate(coverIso),
      ref: String(p.id),
      thumb,
      pdf: pdfUrl,
    })
  }
  return out
}

async function resolveUrgupHaber(isoDate, ref) {
  if (ref && /^\d+$/.test(ref)) {
    const p = await fetchJson(`https://www.urguphaber.com.tr/wp-json/wp/v2/posts/${ref}?_embed=wp:featuredmedia`)
    if (p?.content?.rendered) {
      const content = String(p.content.rendered)
      const dflipM = content.match(/"source"\s*:\s*"(https?:\\\/\\\/[^"]+\.pdf)"/i)
      const directPdfM = content.match(/https?:\/\/www\.urguphaber\.com\.tr\/wp-content\/uploads\/[^"'\s<>]+\.pdf/i)
      const pdfUrl = dflipM ? dflipM[1].replace(/\\\//g, '/') : (directPdfM ? directPdfM[0] : '')
      if (pdfUrl) {
        const postIso = String(p.date || '').slice(0, 10)
        const coverIso = /^\d{4}-\d{2}-\d{2}$/.test(postIso) ? addDaysIso(postIso, 1) : isoDate
        return {
          id: `urguphaber_${p.id}_${coverIso.replace(/-/g, '')}`,
          name: 'Ürgüp Haber',
          title: 'Ürgüp Haber',
          date: formatTurkishDate(coverIso),
          thumb: p?._embedded?.['wp:featuredmedia']?.[0]?.source_url || '',
          pdf: pdfUrl,
        }
      }
    }
  }
  for (let p = 1; p <= 4; p++) {
    const list = await fetchUrgupHaberPage(p)
    const hit = list.find((x) => x.isoDate === isoDate || addDaysIso(x.isoDate, -1) === isoDate)
    if (hit && hit.pdf) {
      return {
        id: hit.id,
        name: 'Ürgüp Haber',
        title: 'Ürgüp Haber',
        date: hit.date,
        thumb: hit.thumb,
        pdf: hit.pdf,
      }
    }
  }
  return null
}


function parseNigdeCards(html) {
  const re = /href=["']?(\/e-gazete\/2-(\d+))["']?[^>]*>[\s\S]{0,300}?<img[^>]+src=['"]([^'"]+)['"][^>]+alt=['"]([^'"]+)['"]/gi
  const seen = new Map()
  let m
  while ((m = re.exec(html)) !== null) {
    const idNum = m[2]
    if (seen.has(idNum)) continue
    const imgPath = m[3]
    const altTxt = m[4]
      .replace(/&#199;/g, 'Ç').replace(/&#231;/g, 'ç')
      .replace(/&#304;/g, 'İ').replace(/&#305;/g, 'ı')
      .replace(/&#214;/g, 'Ö').replace(/&#246;/g, 'ö')
      .replace(/&#350;/g, 'Ş').replace(/&#351;/g, 'ş')
      .replace(/&#220;/g, 'Ü').replace(/&#252;/g, 'ü')
    let isoDate = extractIsoFromText(altTxt)
    if (!isoDate) {
      const pm = imgPath.match(/resimler\/((?:19|20)\d{2})-(\d{1,2})\/(\d{1,2})\//)
      if (pm) isoDate = `${pm[1]}-${String(pm[2]).padStart(2, '0')}-${String(pm[3]).padStart(2, '0')}`
    }
    if (!isoDate) continue
    const absThumb = imgPath.startsWith('http') ? imgPath : `https://nigdegunaydin.com${imgPath.startsWith('/') ? '' : '/'}${imgPath}`
    seen.set(idNum, {
      id: `nigdegunaydin_${idNum}`,
      name: 'Niğde Günaydın',
      isoDate,
      date: formatTurkishDate(isoDate),
      ref: m[1],
      thumb: `/api/proxy-image?url=${encodeURIComponent(absThumb)}`,
    })
  }
  return [...seen.values()].sort((a, b) => Number(b.id.split('_')[1] || 0) - Number(a.id.split('_')[1] || 0))
}

async function fetchNigdeAjaxBatch(noOffset, ilktarih = '', sontarih = '') {
  try {
    const res = await fetch('https://nigdegunaydin.com/ajxegazeteliste', {
      method: 'POST',
      headers: {
        'User-Agent': UA,
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        Referer: 'https://nigdegunaydin.com/e-gazete/',
      },
      body: JSON.stringify({
        linktip: '0',
        sefurl: '/e-gazete/',
        resimtip: '0',
        baslikks: '1',
        spotks: '1',
        aktif: '0',
        no: String(noOffset),
        view: 'Egazete_Arsiv_001_ajax',
        kelime: '',
        ilktarih,
        sontarih,
        siralama: '0',
      }),
    })
    if (!res.ok) return []
    const txt = await res.text()
    const html = txt.trim().startsWith('{') ? (JSON.parse(txt)?.html || JSON.parse(txt)?.data || txt) : txt
    return parseNigdeCards(String(html))
  } catch {
    return []
  }
}

async function listNigdeGunaydinArchive(offset, limit, latestDate) {
  const pageHtml = await fetchText('https://nigdegunaydin.com/e-gazete/', { Referer: 'https://nigdegunaydin.com/' })
  let pool = pageHtml ? parseNigdeCards(pageHtml) : []
  if (latestDate) pool = pool.filter((x) => x.isoDate < latestDate)

  if (offset + limit > pool.length) {
    const ajaxStart = Math.max(30, offset)
    const more = await fetchNigdeAjaxBatch(ajaxStart)
    const seenIds = new Set(pool.map((x) => x.id))
    for (const it of more) {
      if (!seenIds.has(it.id) && (!latestDate || it.isoDate < latestDate)) {
        seenIds.add(it.id)
        pool.push(it)
      }
    }
    if (offset >= 30 && more.length > 0) {
      const sliced = more.filter((x) => !latestDate || x.isoDate < latestDate).slice(0, limit)
      return {
        items: sliced,
        hasMore: more.length >= 10 && offset + sliced.length < 1250,
        nextOffset: offset + sliced.length,
      }
    }
  }

  const sliced = pool.slice(offset, offset + limit)
  return {
    items: sliced,
    hasMore: pool.length > offset + limit || (pool.length >= 25 && offset + limit < 1250),
    nextOffset: offset + sliced.length,
  }
}

async function resolveNigdeGunaydin(isoDate, ref) {
  let path = ref
  let cover = ''
  if (!path) {
    const pageHtml = await fetchText('https://nigdegunaydin.com/e-gazete/', { Referer: 'https://nigdegunaydin.com/' })
    const p1 = pageHtml ? parseNigdeCards(pageHtml) : []
    const hit1 = p1.find((x) => x.isoDate === isoDate)
    if (hit1) {
      path = hit1.ref
      cover = hit1.thumb
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      const [y, m, d] = isoDate.split('-')
      const dmy = `${d}.${m}.${y}`
      const searched = await fetchNigdeAjaxBatch(0, dmy, dmy)
      const hit2 = searched.find((x) => x.isoDate === isoDate) || searched[0]
      if (hit2) {
        path = hit2.ref
        cover = hit2.thumb
      }
    }
  }
  if (!path) return null
  const dHtml = await fetchText(
    path.startsWith('http') ? path : `https://nigdegunaydin.com${path}`,
    { Referer: 'https://nigdegunaydin.com/e-gazete/' },
  )
  if (!dHtml) return null
  const pdfM = dHtml.match(/pdf\s*:\s*['"]([^'"]+\.pdf)['"]/i) || dHtml.match(/(?:https?:\/\/nigdegunaydin\.com)?(\/resimler\/[^"'\s<>]+\.pdf)/i)
  if (!pdfM) return null
  const rawPdf = pdfM[1] || pdfM[0]
  const pdfUrl = rawPdf.startsWith('http') ? rawPdf : `https://nigdegunaydin.com${rawPdf.startsWith('/') ? '' : '/'}${rawPdf}`
  const idM = path.match(/2-(\d+)/)
  return {
    id: `nigdegunaydin_${idM ? idM[1] : isoDate.replace(/-/g, '')}`,
    name: 'Niğde Günaydın',
    title: 'Niğde Günaydın',
    date: formatTurkishDate(isoDate),
    thumb: cover,
    pdf: pdfUrl,
  }
}

// ------------------------------------------------------------- 3. DOĞRUDAN TARİHLİ ÇÖZÜMLEME

async function resolveDirectDateNewspaper(key, isoDate) {
  const ymd = isoDate.replace(/-/g, '')
  const [y, m, d] = isoDate.split('-')
  const yymmdd = `${y.slice(2)}${m}${d}`

  if (key === 'birgun') {
    const pdfUrl = `https://abone.birgun.net/storage/gazete/${ymd}.pdf`
    const h = await fetch(pdfUrl, { method: 'HEAD', headers: { 'User-Agent': UA } }).catch(() => null)
    if (!h?.ok) return null
    return {
      id: `birgun_${isoDate}`,
      name: 'BirGün',
      title: 'BirGün',
      date: formatTurkishDate(isoDate),
      thumb: `https://static.birgun.net/resim/gazete/${ymd}.jpg`,
      pdf: pdfUrl,
    }
  }

  if (key === 'evrensel') {
    const pdfUrl = `https://www.evrensel.net/abone/egazete/pdf/EVR${ymd}.pdf`
    const h = await fetch(pdfUrl, { method: 'HEAD', headers: { 'User-Agent': UA } }).catch(() => null)
    if (!h?.ok) return null
    return {
      id: `evrensel_${isoDate}`,
      name: 'Evrensel',
      title: 'Evrensel',
      date: formatTurkishDate(isoDate),
      thumb: `https://www.evrensel.net/abone/egazete/pdf/EVR${ymd}.jpg`,
      pdf: pdfUrl,
    }
  }

  if (key === 'cumhuriyet') {
    const res = await fetch('https://egazete.cumhuriyet.com.tr/Monitor/GetAllWithSearch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': UA, Referer: 'https://egazete.cumhuriyet.com.tr/' },
      body: JSON.stringify({ Year: Number(y), Month: Number(m), Day: Number(d) }),
    }).catch(() => null)
    const list = res?.ok ? await res.json().catch(() => null) : null
    if (!Array.isArray(list) || !list.length) return null

    // Ana Cumhuriyet yayınını ayır (ek dergileri karıştırma) ve sayfa numarasına göre sırala
    const onlyMain = list.filter((p) => /^cumhuriyet$/i.test(String(p?.PublicationName || '').trim()))
    const chosen = (onlyMain.length ? onlyMain : list)
      .filter((p) => p?.NewspaperCover)
      .sort((a, b) => (Number(a.PageNumber || 0) - Number(b.PageNumber || 0)) || (Number(a.IdNewspaperPage || 0) - Number(b.IdNewspaperPage || 0)))
    if (!chosen.length) return null

    const first = chosen[0]
    const cover = first.NewspaperCover || ''
    const thumb = cover ? `https://egazete.cumhuriyet.com.tr${cover}` : ''
    const mergedPath = cover.replace(/_1_thumbnail\.jpe?g$/i, '.pdf').replace(/_thumbnail\.jpe?g$/i, '.pdf')
    const mergedUrl = mergedPath ? `https://egazete.cumhuriyet.com.tr${mergedPath}` : ''

    // 1924..1988 ve 2021..2026 dönemlerinde tek parça PDF var; 1989..2020 arası sayfa sayfa PDF (.pdf HEAD 404 döner)
    if (mergedUrl) {
      const head = await fetch(mergedUrl, { method: 'HEAD', headers: { 'User-Agent': UA, Referer: 'https://egazete.cumhuriyet.com.tr/' } }).catch(() => null)
      if (head?.ok) {
        return {
          id: `cumhuriyet_${first.IdNewspaperPage || isoDate}`,
          name: 'Cumhuriyet',
          title: 'Cumhuriyet',
          date: formatTurkishDate(isoDate),
          thumb,
          pdf: mergedUrl,
        }
      }
    }

    // Birleşik PDF yoksa her sayfanın kendi PDF'ini döndür (Android StreamingPdfWriter ve web okuyucu destekler)
    const seenPages = new Set()
    const pages = []
    for (const p of chosen) {
      const pgNum = Number(p.PageNumber || pages.length + 1)
      if (seenPages.has(pgNum)) continue
      seenPages.add(pgNum)
      const pCov = p.NewspaperCover
      const pPdf = pCov.replace(/_thumbnail\.jpe?g$/i, '.pdf')
      if (!/\.pdf$/i.test(pPdf)) continue
      pages.push({
        page: pgNum,
        img: `https://egazete.cumhuriyet.com.tr${pPdf}`,
        thumb: `https://egazete.cumhuriyet.com.tr${pCov}`,
      })
    }
    if (!pages.length) return null
    return {
      id: `cumhuriyet_${first.IdNewspaperPage || isoDate}`,
      name: 'Cumhuriyet',
      title: 'Cumhuriyet',
      date: formatTurkishDate(isoDate),
      thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  }

  if (key === 'posta' || key === 'fanatik') {
    const displayName = key === 'posta' ? 'Posta' : 'Fanatik'
    const url = `https://voltran-egazeteapi.hurriyet.com.tr/api/v1/content/issue/?appcode=${key}&deviceid=${key}_arch&machine=Samsung&model=SM-S918B&platform=android&userid=null&ssoid=null&issue=${isoDate}`
    const data = await fetchJson(url, { 'User-Agent': 'okhttp/5.0.0-alpha.14' })
    const parts = (data?.parts || []).filter((p) => (p.pages || []).length)
    if (!parts.length) return null
    const main = parts.find((p) => p.name?.trim().toLowerCase() === key) || parts[0]
    const pages = (main.pages || []).map((p, idx) => {
      const high = (p.fullNameUrl || '').replace('http://', 'https://')
      const thumb = high ? high.replace(/\/80\/\d+x\d+\//, '/75/600x1015/') : ''
      return { page: p.page || idx + 1, img: high, thumb }
    }).filter((p) => p.img)
    if (!pages.length) return null
    return {
      id: `${key}_${isoDate}`,
      name: displayName,
      title: displayName,
      date: formatTurkishDate(isoDate),
      thumb: pages[0].thumb || pages[0].img,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  }

  if (key === 'sozcu') {
    const html = await fetchText(`https://www.sozcu.com.tr/e-gazete?date=${isoDate}`)
    if (!html) return null
    const slideRegex = /<a[^>]+data-pswp-src=["']([^"']+)["'][^>]*>[\s\S]*?<img[^>]+src=["']([^"']+)["']/gi
    const pages = []
    let match
    let pn = 1
    while ((match = slideRegex.exec(html)) !== null) {
      pages.push({ page: pn++, img: match[1].replace(/&amp;/g, '&'), thumb: match[2].replace(/&amp;/g, '&') })
    }
    if (!pages.length) return null
    return {
      id: `sozcu_${isoDate}`,
      name: 'Sözcü',
      title: 'Sözcü',
      date: formatTurkishDate(isoDate),
      thumb: pages[0].thumb || pages[0].img,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  }

  if (key === 'milligazete') {
    const data = await fetchJson(
      `https://api.milligazete.com.tr/api/newspapers/publishDate?value=${isoDate}&cb=${Date.now()}`,
      { Referer: 'https://dijital.milligazete.com.tr/' },
    )
    const pdfPath = data?.newspaperFile?.path
    if (!pdfPath) return null
    return {
      id: `milligazete_${isoDate}`,
      name: 'Milli Gazete',
      title: 'Milli Gazete',
      date: formatTurkishDate(isoDate),
      thumb: `https://statictebilisim.teimg.com/statictebilisim/newspapers/${isoDate}/big_milli-gazete.jpg`,
      pdf: pdfPath,
    }
  }

  if (key === 'aydinlik') {
    for (const off of [1, 0, 2]) {
      const upIso = addDaysIso(isoDate, -off)
      const [uy, um, ud] = upIso.split('-')
      const pdfUrl = `https://egazete.aydinlik.com.tr/sites/default/files/gazeteler/${uy}/${um}/${ud}/Aydinlik-${yymmdd}.pdf`
      const h = await fetch(pdfUrl, { method: 'HEAD', headers: { 'User-Agent': UA } }).catch(() => null)
      if (h?.ok) {
        return {
          id: `aydinlik_${isoDate}`,
          name: 'Aydınlık',
          title: 'Aydınlık',
          date: formatTurkishDate(isoDate),
          thumb: `https://egazete.aydinlik.com.tr/sites/default/files/gazete-gorselleri/${uy}/${um}/${ud}/Aydinlik-${yymmdd}1.jpeg`,
          pdf: pdfUrl,
        }
      }
    }
    return null
  }

  if (key === 'anayurt') {
    const html = await fetchText(`https://anayurtgazetesi.com/arsiv/${isoDate}`)
    if (!html) return null
    const matches = [...html.matchAll(/https:\/\/static\.daktilo\.com\/sites\/1165\/uploads\/[^"'\s<>]+\.(?:webp|jpe?g|png)/gi)].map((x) => x[0])
    const unique = [...new Set(matches)]
    if (!unique.length) return null
    const pages = unique.map((u, i) => ({
      page: i + 1,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    }))
    return {
      id: `anayurt_${isoDate}`,
      name: 'Anayurt',
      title: 'Anayurt',
      date: formatTurkishDate(isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  }

  if (key === 'telgraf') {
    const html = await fetchText(`https://telgraf.net/arsiv/${isoDate}`)
    if (!html) return null
    const matches = [...html.matchAll(/https:\/\/static\.daktilo\.com\/sites\/1168\/uploads\/[^"'\s<>]+\.(?:webp|jpe?g|png)/gi)].map((x) => x[0])
    const unique = [...new Set(matches)]
    if (!unique.length) return null
    const pages = unique.map((u, i) => ({
      page: i + 1,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    }))
    return {
      id: `telgraf_${isoDate}`,
      name: 'Telgraf',
      title: 'Telgraf',
      date: formatTurkishDate(isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  }

  if (key === 'oncu' || key === 'yesilgiresun') {
    const isOncu = key === 'oncu'
    const domain = isOncu ? 'giresunoncu.com' : 'www.yesilgiresun.com.tr'
    const siteId = isOncu ? '1370' : '622'
    const name = isOncu ? 'Öncü' : 'Yeşil Giresun'
    const html = await fetchText(`https://${domain}/arsiv/${isoDate}`)
    if (!html) return null
    const re = new RegExp(`https:\\/\\/static\\.daktilo\\.com\\/sites\\/${siteId}\\/uploads\\/[^"'\\s<>]+\\.(?:webp|jpe?g|png)`, 'gi')
    const unique = [...new Set([...html.matchAll(re)].map((x) => x[0]))]
    if (!unique.length) return null
    const pages = unique.map((u, i) => ({
      page: i + 1,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    }))
    return {
      id: `${isOncu ? 'giresunoncu' : 'yesilgiresun'}_${ymd}`,
      name,
      title: name,
      date: formatTurkishDate(isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  }

  if (key === 'yenicag') {
    const monthNames = ['', 'ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik']
    const slug = `${Number(d)}-${monthNames[Number(m)]}-${y}`
    const html = await fetchText(`https://www.yenicaggazetesi.com/egazete/${slug}`)
    if (!html) return null
    const matches = [...html.matchAll(/https:\/\/img\.yenicaggazetesi\.com\/[^"'\s<>]+\.(?:jpe?g|png|webp)/gi)].map((x) => x[0])
    const unique = [...new Set(matches)].filter((u) => !u.includes('logo'))
    if (!unique.length) return null
    const pages = unique.map((u, i) => ({
      page: i + 1,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    }))
    return {
      id: `yenicag_${isoDate}`,
      name: 'Yeniçağ',
      title: 'Yeniçağ',
      date: formatTurkishDate(isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  }

  return null
}


// ------------------------------------------------------------- HANDLER

export async function handleGazeteArsiv(request, env) {
  const url = new URL(request.url)
  const rawName = url.searchParams.get('name') || url.searchParams.get('key') || ''
  const key = normalizeKey(rawName)
  const mode = (url.searchParams.get('mode') || 'list').toLowerCase()
  const offset = Math.max(0, Number(url.searchParams.get('offset') || 0))
  const limit = Math.min(15, Math.max(1, Number(url.searchParams.get('limit') || 7)))
  const latestDate = (url.searchParams.get('latestDate') || '').slice(0, 10)
  const latestId = url.searchParams.get('latestId') || ''
  const targetDate = (url.searchParams.get('date') || '').slice(0, 10)
  const ref = url.searchParams.get('ref') || ''

  if (!key) {
    return { ok: false, error: 'Gazete adı eksik' }
  }

  if (mode === 'resolve') {
    if (!targetDate && !ref) {
      return { ok: false, notFound: true, message: 'Tarih belirtilmedi' }
    }
    const isoDate = targetDate || getTurkeyIso(0)
    let item = null
    if (key === 'aksam') {
      item = await resolveAksam(isoDate, ref)
    } else if (TEBILISIM_SITES[key]) {
      item = await resolveTebilisim(TEBILISIM_SITES[key], isoDate, ref)
    } else if (ARSIVGALERI_SITES[key]) {
      item = await resolveArsivGaleri(ARSIVGALERI_SITES[key], isoDate, ref)
    } else if (key === 'toros') {
      item = await resolveToros(isoDate, ref)
    } else if (key === 'afyonsehir') {
      item = await resolveAfyonSehir(isoDate, ref)
    } else if (key === 'aksarayegemen') {
      item = await resolveAksarayEgemen(isoDate, ref)
    } else if (key === 'lider') {
      item = await resolveLider(isoDate, ref)
    } else if (key === 'batman') {
      item = await resolveBatmanGazetesi(isoDate, ref)
    } else if (key === 'merhaba') {
      item = await resolveMerhaba(isoDate, ref)
    } else if (key === 'agos') {
      item = await resolveAgos(isoDate, ref)
    } else if (key === 'turkgun') {
      item = await resolveTurkgun(isoDate, ref)
    } else if (key === 'analiz') {
      item = await resolveAnaliz(isoDate, ref)
    } else if (key === 'kesinkarar') {
      item = await resolveKesinKarar(isoDate, ref)
    } else if (key === 'damga') {
      item = await resolveDamga(isoDate, ref)
    } else if (key === 'urguphaber') {
      item = await resolveUrgupHaber(isoDate, ref)
    } else if (key === 'nigdegunaydin') {
      item = await resolveNigdeGunaydin(isoDate, ref)
    } else if (key === 'akdeniz') {
      item = await resolveAkdeniz(isoDate, ref)
    } else if (key === 'kibrisstar') {
      item = await resolveKibrisStar(isoDate)
    } else if (key === 'yenisafak') {
      item = await resolveYeniSafak(isoDate, ref)
    } else if (key === 'konyapusula') {
      item = await resolveKonyaPusula(isoDate, ref)
    } else if (key === 'yarimada') {
      item = await resolveKurumsalx(KURUMSALX_SITES.yarimada, isoDate, ref)
    } else if (key === 'cokertme') {
      item = await resolveKurumsalx(KURUMSALX_SITES.cokertme, isoDate, ref)
    } else if (key === 'evrensel') {
      item = await resolveDirectDateNewspaper('evrensel', isoDate)
    } else if (DIRECT_DAILIES.has(key)) {
      item = await resolveDirectDateNewspaper(key, isoDate)
    } else if (key === 'oksijen') {
      const data = await fetchJson('https://gazeteoksijen.com/api/newspapers?page=1')
      const cand = (data?.data || []).find((x) => String(x.id) === ref || String(x.date || '').slice(0, 10) === isoDate)
      if (cand?.id) {
        const token = env?.OKSIJEN_TOKEN || ''
        const det = await fetchJson(`https://gazeteoksijen.com/api/newspapers/${cand.id}`, {
          Authorization: `Bearer ${token}`,
          Referer: 'https://gazeteoksijen.com/e-gazete',
        })
        const pdfUrl = det?.data?.file || det?.data?.optimized_file || ''
        if (pdfUrl) {
          item = {
            id: `oksijen_${cand.id}`,
            name: 'Oksijen',
            title: cand.title || 'Gazete Oksijen',
            date: formatTurkishDate(String(cand.date || isoDate).slice(0, 10)),
            thumb: cand.image || '',
            pdf: pdfUrl,
          }
        }
      }
    }

    if (!item || (!item.pdf && !(item.pages && item.pages.length))) {
      return { ok: false, notFound: true, message: 'Bu tarihte yayın bulunamadı' }
    }
    return { ok: true, item }
  }

  // mode === 'list'
  if (key === 'aksam') {
    const res = await listAksamArchive(offset, limit, latestId)
    return {
      ok: true,
      key,
      name: rawName || 'Akşam',
      supportsDatePicker: true,
      hasMore: res.hasMore,
      nextOffset: res.nextOffset,
      items: res.items,
    }
  }

  if (key === 'oksijen') {
    const page = Math.floor(offset / 10) + 1
    const data = await fetchJson(`https://gazeteoksijen.com/api/newspapers?page=${page}`)
    const cands = (data?.data || [])
      .filter((x) => x.type === 'oksijen' && x.id)
      .map((x) => ({
        id: `oksijen_${x.id}`,
        name: 'Oksijen',
        isoDate: String(x.date || '').slice(0, 10),
        date: formatTurkishDate(String(x.date || '').slice(0, 10)),
        ref: String(x.id),
        thumb: x.image || '',
      }))
      .filter((x) => !latestDate || !x.isoDate || x.isoDate < latestDate)
    const sliced = cands.slice(0, limit)
    return {
      ok: true,
      key,
      name: 'Oksijen',
      supportsDatePicker: false,
      hasMore: cands.length >= limit,
      nextOffset: offset + sliced.length,
      items: sliced,
    }
  }

  if (key === 'evrensel') {
    const data = await fetchJson(`https://app.evrensel.net/api_get_issues.php?_=${Date.now()}`)
    const files = (Array.isArray(data) ? data : data?.issues || [])
      .map((x) => (typeof x === 'string' ? x : x.file || x.name || ''))
      .filter((x) => /EVR\d{8}\.pdf/i.test(x))
      .sort()
      .reverse()
    const mapped = files.map((fn) => {
      const m = fn.match(/EVR(\d{4})(\d{2})(\d{2})\.pdf/i)
      const isoDate = `${m[1]}-${m[2]}-${m[3]}`
      return {
        id: `evrensel_${isoDate}`,
        name: 'Evrensel',
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: isoDate,
        thumb: `https://www.evrensel.net/abone/egazete/pdf/${fn.replace(/\.pdf$/i, '')}.jpg`,
        pdf: `https://www.evrensel.net/abone/egazete/pdf/${fn}`,
      }
    }).filter((x) => !latestDate || x.isoDate < latestDate)
    if (mapped.length > 0 && offset < mapped.length) {
      const sliced = mapped.slice(offset, offset + limit)
      return {
        ok: true,
        key,
        name: 'Evrensel',
        supportsDatePicker: true,
        hasMore: offset + limit < 3650,
        nextOffset: offset + sliced.length,
        items: sliced,
      }
    }
    const baseIso = (mapped.length > 0 ? mapped[mapped.length - 1].isoDate : (latestDate || getTurkeyIso(0)))
    const extraOffset = mapped.length > 0 ? Math.max(0, offset - mapped.length) : offset
    const items = []
    for (let i = 0; i < limit; i++) {
      const isoDate = addDaysIso(baseIso, -(extraOffset + 1 + i))
      const ymd = isoDate.replace(/-/g, '')
      items.push({
        id: `evrensel_${isoDate}`,
        name: 'Evrensel',
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: isoDate,
        thumb: `https://www.evrensel.net/abone/egazete/pdf/EVR${ymd}.jpg`,
        pdf: `https://www.evrensel.net/abone/egazete/pdf/EVR${ymd}.pdf`,
      })
    }
    return {
      ok: true,
      key,
      name: 'Evrensel',
      supportsDatePicker: true,
      hasMore: offset + limit < 3650,
      nextOffset: offset + items.length,
      items,
    }
  }

  if (key === 'agos') {
    const res = await listAgosArchive(offset, limit, latestDate)
    return {
      ok: true,
      key,
      name: 'Agos',
      supportsDatePicker: true,
      hasMore: res.hasMore,
      nextOffset: res.nextOffset,
      items: res.items,
    }
  }

  if (key === 'turkgun' || key === 'analiz' || key === 'kesinkarar' || key === 'damga' || key === 'urguphaber') {
    const cfg = {
      turkgun: { name: 'Türkgün', fn: fetchTurkgunPage, perPage: 20 },
      analiz: { name: 'Analiz', fn: fetchAnalizPage, perPage: 23 },
      kesinkarar: { name: 'Kesin Karar', fn: fetchKesinKararPage, perPage: 20 },
      damga: { name: 'Damga', fn: fetchDamgaPage, perPage: 20 },
      urguphaber: { name: 'Ürgüp Haber', fn: fetchUrgupHaberPage, perPage: 10 },
    }[key]
    const res = await collectPaginatedList(cfg.fn, cfg.perPage, offset, limit, latestDate)
    return {
      ok: true,
      key,
      name: cfg.name,
      supportsDatePicker: true,
      hasMore: res.hasMore,
      nextOffset: res.nextOffset,
      items: res.items,
    }
  }

  if (key === 'nigdegunaydin') {
    const res = await listNigdeGunaydinArchive(offset, limit, latestDate)
    return {
      ok: true,
      key,
      name: 'Niğde Günaydın',
      supportsDatePicker: true,
      hasMore: res.hasMore,
      nextOffset: res.nextOffset,
      items: res.items,
    }
  }

  if (key === 'akdeniz') {
    const all = await fetchAkdenizList(latestDate)
    const sliced = all.slice(offset, offset + limit)
    return {
      ok: true,
      key,
      name: 'Akdeniz Gazetesi',
      supportsDatePicker: true,
      hasMore: all.length > offset + limit,
      nextOffset: offset + sliced.length,
      items: sliced,
    }
  }

  if (key === 'kibrisstar') {
    const res = await listKibrisStarArchive(offset, limit, latestDate)
    return {
      ok: true,
      key,
      name: 'Kıbrıs Star',
      supportsDatePicker: true,
      hasMore: res.hasMore,
      nextOffset: res.nextOffset,
      items: res.items,
    }
  }

  if (key === 'yenisafak') {
    const res = await listYeniSafakArchive(offset, limit, latestDate)
    return {
      ok: true,
      key,
      name: 'Yeni Şafak',
      supportsDatePicker: true,
      hasMore: res.hasMore,
      nextOffset: res.nextOffset,
      items: res.items,
    }
  }

  if (key === 'konyapusula') {
    const res = await listKonyaPusulaArchive(offset, limit, latestDate)
    return {
      ok: true,
      key,
      name: 'Konya Pusula',
      supportsDatePicker: true,
      hasMore: res.hasMore,
      nextOffset: res.nextOffset,
      items: res.items,
    }
  }

  if (key === 'yarimada' || key === 'cokertme') {
    const cfg = KURUMSALX_SITES[key]
    const res = await listKurumsalxArchive(cfg, offset, limit, latestDate)
    return {
      ok: true,
      key,
      name: cfg.name,
      supportsDatePicker: true,
      hasMore: res.hasMore,
      nextOffset: res.nextOffset,
      items: res.items,
    }
  }

  if (DIRECT_DAILIES.has(key)) {
    let baseIso = latestDate || getTurkeyIso(0)
    if (key === 'sozcu' && baseIso > '2026-11-17') {
      baseIso = '2026-11-17'
    }
    const items = []
    for (let i = 0; i < limit; i++) {
      const isoDate = addDaysIso(baseIso, -(offset + 1 + i))
      items.push({
        id: `${key}_${isoDate}`,
        name: rawName,
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: isoDate,
        thumb: '',
      })
    }
    return {
      ok: true,
      key,
      name: rawName,
      supportsDatePicker: true,
      hasMore: offset + limit < 36500,
      nextOffset: offset + items.length,
      items,
    }
  }

  if (TEBILISIM_SITES[key]) {
    const all = await fetchTebilisimList(TEBILISIM_SITES[key], latestDate)
    const sliced = all.slice(offset, offset + limit)
    return {
      ok: true,
      key,
      name: TEBILISIM_SITES[key].name,
      supportsDatePicker: true,
      hasMore: all.length > offset + limit,
      nextOffset: offset + sliced.length,
      items: sliced,
    }
  }

  if (ARSIVGALERI_SITES[key]) {
    const all = await fetchArsivGaleriList(ARSIVGALERI_SITES[key], latestDate)
    const sliced = all.slice(offset, offset + limit)
    return {
      ok: true,
      key,
      name: ARSIVGALERI_SITES[key].name,
      supportsDatePicker: true,
      hasMore: all.length > offset + limit,
      nextOffset: offset + sliced.length,
      items: sliced,
    }
  }

  if (key === 'toros') {
    const all = await fetchTorosList(latestDate)
    const sliced = all.slice(offset, offset + limit)
    return {
      ok: true,
      key,
      name: 'Toros',
      supportsDatePicker: true,
      hasMore: all.length > offset + limit,
      nextOffset: offset + sliced.length,
      items: sliced,
    }
  }

  if (key === 'afyonsehir' || key === 'aksarayegemen' || key === 'lider' || key === 'batman' || key === 'merhaba') {
    const listMap = {
      afyonsehir: { name: 'Afyon Şehir', fn: fetchAfyonSehirList },
      aksarayegemen: { name: 'Aksaray Egemen', fn: fetchAksarayEgemenList },
      lider: { name: 'Lider Gazetesi', fn: fetchLiderList },
      batman: { name: 'Batman Gazetesi', fn: fetchBatmanGazetesiList },
      merhaba: { name: 'Merhaba Gazetesi', fn: fetchMerhabaList },
    }
    const entry = listMap[key]
    const all = await entry.fn(latestDate)
    const sliced = all.slice(offset, offset + limit)
    return {
      ok: true,
      key,
      name: entry.name,
      supportsDatePicker: false,
      hasMore: all.length > offset + limit,
      nextOffset: offset + sliced.length,
      items: sliced,
    }
  }

  // Diğer yerel gazeteler için temiz boş dönüş + tarih seçici desteği
  return {
    ok: true,
    key,
    name: rawName,
    supportsDatePicker: false,
    hasMore: false,
    nextOffset: 0,
    items: [],
  }
}

const AKDENIZ_MONTH_LOC_MAP = {
  '01': 'ocakta', '02': 'subatta', '03': 'martta', '04': 'nisanda',
  '05': 'mayista', '06': 'haziranda', '07': 'temmuzda', '08': 'agustosta',
  '09': 'eylulde', '10': 'ekimde', '11': 'kasimda', '12': 'aralikta',
}

async function fetchAkdenizList(latestDate) {
  const html = await fetchText('https://www.akdenizgazetesi.com/egazete/', { Referer: 'https://www.akdenizgazetesi.com/' })
  if (!html) return []
  const trToday = getTurkeyIso(0)
  const [ty, tm] = trToday.split('-')
  const normMap = { ocak: '01', subat: '02', mart: '03', nisan: '04', mayis: '05', haziran: '06', temmuz: '07', agustos: '08', eylul: '09', ekim: '10', kasim: '11', aralik: '12' }
  const linkRe = /href=["'](?:https?:\/\/www\.akdenizgazetesi\.com)?(\/egazete\/akdeniz-gazetesi-(\d{1,2})-([a-zçğıöşü]+?)(?:ta|te|da|de)-[^"'?#]+)["']/gi
  const seen = new Map()
  let m
  while ((m = linkRe.exec(html)) !== null) {
    const dd = Number(m[2])
    const rawMon = m[3].toLowerCase().replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    const mo = normMap[rawMon] || TR_MONTHS_MAP[m[3].toLowerCase()]
    if (!mo) continue
    const chunk = html.slice(m.index, m.index + 450)
    const yrM = chunk.match(/uploads\/(20\d{2})\//)
    let yy = yrM ? Number(yrM[1]) : Number(ty)
    if (!yrM && Number(mo) > Number(tm) + 1) yy -= 1
    const isoDate = `${yy}-${mo}-${String(dd).padStart(2, '0')}`
    if (latestDate && isoDate >= latestDate) continue
    if (!seen.has(isoDate)) {
      const imgM = chunk.match(/src=["'](https?:\/\/akdenizgazetesicom\.teimg\.com\/[^"']+\.(?:jpe?g|png|webp))["']/i)
      const thumb = imgM?.[1] ? `/api/proxy-image?url=${encodeURIComponent(imgM[1])}` : ''
      seen.set(isoDate, {
        id: `akdenizgazetesi_${isoDate.replace(/-/g, '')}`,
        name: 'Akdeniz Gazetesi',
        isoDate,
        date: formatTurkishDate(isoDate),
        ref: m[1],
        thumb,
      })
    }
  }
  return [...seen.values()].sort((a, b) => b.isoDate.localeCompare(a.isoDate))
}

async function resolveAkdeniz(isoDate, ref) {
  const candidates = []
  if (ref) candidates.push(ref.startsWith('http') ? ref : `https://www.akdenizgazetesi.com${ref}`)
  const [, mm, dd] = String(isoDate || '').split('-')
  const loc = AKDENIZ_MONTH_LOC_MAP[mm]
  if (loc && dd) {
    candidates.push(`https://www.akdenizgazetesi.com/egazete/akdeniz-gazetesi-${dd}-${loc}-hangi-haberlere-yer-verdi`)
    candidates.push(`https://www.akdenizgazetesi.com/egazete/akdeniz-gazetesi-${dd}-${loc}-hangi-haberlere-yer-verdi-1`)
  }
  const seenUrls = new Set()
  for (const url of candidates) {
    if (!url || seenUrls.has(url)) continue
    seenUrls.add(url)
    const dHtml = await fetchText(url, { Referer: 'https://www.akdenizgazetesi.com/egazete/' })
    if (!dHtml) continue
    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) continue
    const resizeM = dHtml.match(/https?:\/\/akdenizgazetesicom\.teimg\.com\/resize\/\d+x\d+\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i)
    const rawThumb = (resizeM?.[0] || '').replace(/\/resize\/\d+x\d+\//i, '/')
    return {
      id: `akdenizgazetesi_${isoDate.replace(/-/g, '')}`,
      name: 'Akdeniz Gazetesi',
      title: 'Akdeniz Gazetesi',
      date: formatTurkishDate(isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  }
  const list = await fetchAkdenizList('')
  const match = list.find((x) => x.isoDate === isoDate)
  if (match?.ref && !seenUrls.has(`https://www.akdenizgazetesi.com${match.ref}`)) {
    const dHtml = await fetchText(`https://www.akdenizgazetesi.com${match.ref}`, { Referer: 'https://www.akdenizgazetesi.com/egazete/' })
    const pdfM = dHtml?.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (pdfM) {
      return {
        id: `akdenizgazetesi_${isoDate.replace(/-/g, '')}`,
        name: 'Akdeniz Gazetesi',
        title: 'Akdeniz Gazetesi',
        date: formatTurkishDate(isoDate),
        thumb: match.thumb || '',
        pdf: pdfM[0],
      }
    }
  }
  return null
}


function isStarKibrisLmForIso(lmMs, isoDate) {
  if (!lmMs || !isoDate) return false
  const targetMidUtc = Date.parse(`${isoDate}T00:00:00Z`) - 3 * 3600 * 1000
  return Math.abs(lmMs - targetMidUtc) <= 30 * 3600 * 1000
}

async function listKibrisStarArchive(offset, limit, latestDate) {
  const baseIso = latestDate || getTurkeyIso(0)
  const items = []
  let cursor = offset + 1
  while (items.length < limit && cursor <= 28) {
    const batch = []
    for (let k = 0; k < 6 && cursor <= 28; k++, cursor++) {
      const isoDate = addDaysIso(baseIso, -cursor)
      const dayNum = Number(isoDate.slice(8, 10))
      const imgUrl = `https://www.starkibris.net/egazete/images/${dayNum}sayfa1.jpg`
      batch.push(
        fetch(imgUrl, { method: 'HEAD', headers: { 'User-Agent': UA, Referer: 'https://www.starkibris.net/egazete/egazete.asp' } })
          .then((r) => {
            if (!r?.ok) return null
            const lmMs = Date.parse(r.headers.get('last-modified') || '')
            if (!isStarKibrisLmForIso(lmMs, isoDate)) return null
            return {
              id: `kibrisstar_${isoDate.replace(/-/g, '')}`,
              name: 'Kıbrıs Star',
              isoDate,
              date: formatTurkishDate(isoDate),
              ref: isoDate,
              thumb: `/api/proxy-image?url=${encodeURIComponent(imgUrl)}`,
            }
          })
          .catch(() => null),
      )
    }
    const res = await Promise.all(batch)
    for (const it of res) {
      if (it && items.length < limit) items.push(it)
    }
  }
  return {
    items,
    hasMore: cursor <= 28 && items.length >= limit,
    nextOffset: cursor - 1,
  }
}

async function resolveKibrisStar(isoDate) {
  const dayNum = Number(String(isoDate || '').slice(8, 10))
  if (!dayNum) return null
  const headCheck = async (pageNo, refLmMs) => {
    const url = `https://www.starkibris.net/egazete/images/${dayNum}sayfa${pageNo}.jpg`
    const r = await fetch(url, {
      method: 'HEAD',
      headers: { 'User-Agent': UA, Referer: 'https://www.starkibris.net/egazete/egazete.asp' },
    }).catch(() => null)
    if (!r?.ok) return { ok: false, lmMs: 0 }
    const lmMs = Date.parse(r.headers.get('last-modified') || '')
    if (refLmMs && lmMs && Math.abs(lmMs - refLmMs) > 36 * 3600 * 1000) return { ok: false, lmMs }
    return { ok: true, lmMs }
  }
  const p1 = await headCheck(1, 0)
  if (!p1.ok || !isStarKibrisLmForIso(p1.lmMs, isoDate)) return null
  const p2 = await headCheck(2, p1.lmMs)
  if (!p2.ok) return null
  let lo = 2
  let hi = 20
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    const probe = await headCheck(mid, p1.lmMs)
    if (probe.ok) lo = mid
    else hi = mid - 1
  }
  const pages = []
  for (let p = 1; p <= lo; p++) {
    const u = `https://www.starkibris.net/egazete/images/${dayNum}sayfa${p}.jpg`
    pages.push({
      page: p,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    })
  }
  return {
    id: `kibrisstar_${isoDate.replace(/-/g, '')}`,
    name: 'Kıbrıs Star',
    title: 'Kıbrıs Star',
    date: formatTurkishDate(isoDate),
    thumb: pages[0].thumb,
    pdf: '',
    pageCount: pages.length,
    pages,
  }
}

/**
 * Yeni Şafak Arşivi:
 * - Eylül 2024 – Günümüz: yenisafak.com aylık foto galeri sitemap'i -> 4 sayfa (1858x3000 px)
 * - Mart 2014 – Ağustos 2024 (veya yedek): gazetemanset.gzt.com ham 1. sayfa JPG
 */
async function listYeniSafakArchive(offset, limit, latestDate) {
  const baseIso = latestDate || getTurkeyIso(0)
  const items = []
  const seenIso = new Set()
  const monthsToScan = []
  const baseDt = new Date(`${baseIso}T12:00:00Z`)
  for (let mOff = 0; mOff < 3; mOff++) {
    const d = new Date(Date.UTC(baseDt.getUTCFullYear(), baseDt.getUTCMonth() - mOff, 1))
    monthsToScan.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`)
  }

  const allCandidates = []
  for (const ym of monthsToScan) {
    const xml = await fetchText(`https://www.yenisafak.com/sitemap/photo-gallery/${ym}`)
    if (!xml) continue
    const urlRe = /<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/gi
    let m
    while ((m = urlRe.exec(xml)) !== null) {
      const loc = m[1].trim()
      const lm = m[2].trim()
      if (!loc.includes('/galeri/gundem/')) continue
      if (!/T0[1-5]:/.test(lm)) continue
      const iso = lm.slice(0, 10)
      if (iso >= baseIso) continue
      allCandidates.push({ iso, lm, loc })
    }
  }
  allCandidates.sort((a, b) => b.lm.localeCompare(a.lm))

  const slice = allCandidates.slice(offset, offset + Math.max(limit * 3, 18))
  for (const cand of slice) {
    if (items.length >= limit) break
    if (seenIso.has(cand.iso)) continue
    const html = await fetchText(cand.loc)
    if (!html) continue
    if (
      !html.includes('Yeni Şafak Gazetesi') &&
      !html.includes('sayısına hoş geldiniz') &&
      !html.includes('birinci sayfasında')
    ) {
      continue
    }
    const dtM = html.match(/name=["']datePublished["'][^>]+content=["'](\d{4}-\d{2}-\d{2})/i)
    const isoDate = dtM ? dtM[1] : cand.iso
    if (seenIso.has(isoDate)) continue
    const firstImgM = html.match(/class=["'][^"']*gallery-modal-figure[^"']*["'][\s\S]*?<img[^>]+src=["']([^"']+)["']/i)
    if (!firstImgM) continue
    seenIso.add(isoDate)
    items.push({
      id: `yenisafak_${isoDate}`,
      name: 'Yeni Şafak',
      isoDate,
      date: formatTurkishDate(isoDate),
      ref: cand.loc,
      thumb: firstImgM[1].trim(),
    })
  }

  return {
    items,
    hasMore: offset + slice.length < allCandidates.length,
    nextOffset: offset + slice.length,
  }
}

async function resolveYeniSafak(isoDate, ref) {
  const extractFromGalleryUrl = async (url) => {
    const html = await fetchText(url)
    if (!html) return null
    if (
      !html.includes('Yeni Şafak Gazetesi') &&
      !html.includes('sayısına hoş geldiniz') &&
      !html.includes('birinci sayfasında')
    ) {
      return null
    }
    const dtM = html.match(/name=["']datePublished["'][^>]+content=["'](\d{4}-\d{2}-\d{2})/i)
    const realIso = dtM ? dtM[1] : isoDate
    const figRe = /class=["'][^"']*gallery-modal-figure[^"']*["'][\s\S]*?<img[^>]+src=["']([^"']+)["']/gi
    const pages = []
    const seen = new Set()
    let fm
    while ((fm = figRe.exec(html)) !== null) {
      const imgUrl = fm[1].trim()
      if (!imgUrl || seen.has(imgUrl)) continue
      seen.add(imgUrl)
      pages.push({ page: pages.length + 1, img: imgUrl, thumb: imgUrl })
    }
    if (pages.length < 1) return null
    return {
      id: `yenisafak_${realIso}`,
      name: 'Yeni Şafak',
      title: 'Yeni Şafak Gazetesi',
      date: formatTurkishDate(realIso),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  }

  if (ref && String(ref).startsWith('https://www.yenisafak.com/galeri/')) {
    const direct = await extractFromGalleryUrl(ref)
    if (direct) return direct
  }

  if (isoDate && isoDate >= '2024-09-01') {
    const ym = isoDate.slice(0, 7)
    const xml = await fetchText(`https://www.yenisafak.com/sitemap/photo-gallery/${ym}`)
    if (xml) {
      const urlRe = /<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/gi
      const dayCands = []
      let m
      while ((m = urlRe.exec(xml)) !== null) {
        const loc = m[1].trim()
        const lm = m[2].trim()
        if (!loc.includes('/galeri/gundem/')) continue
        if (!/T0[1-5]:/.test(lm)) continue
        if (lm.slice(0, 10) === isoDate) dayCands.push(loc)
      }
      for (const loc of dayCands) {
        const res = await extractFromGalleryUrl(loc)
        if (res) return res
      }
    }
  }

  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''))
  if (dm) {
    const gztUrl = `https://gazetemanset.gzt.com/yenisafak-gazetesi/${dm[3]}-${dm[2]}-${dm[1]}`
    const html = await fetchText(gztUrl)
    if (html) {
      const imgs = [...new Set([...html.matchAll(/https:\/\/img\.piri\.net\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp)/gi)].map((x) => x[0]))]
        .filter((u) => !/resize|crop/i.test(u))
      if (imgs.length > 0) {
        return {
          id: `yenisafak_${isoDate}`,
          name: 'Yeni Şafak',
          title: 'Yeni Şafak Gazetesi (Arşiv)',
          date: formatTurkishDate(isoDate),
          thumb: imgs[0],
          pdf: '',
          pageCount: 1,
          pages: [{ page: 1, img: imgs[0], thumb: imgs[0] }],
        }
      }
    }
  }
  return null
}

// ------------------------------------------------------------- KONYA PUSULA (pusulahaber.com.tr — Haftalık, ~48 sayı)

async function parseKonyaPusulaList() {
  const html = await fetchText('https://www.pusulahaber.com.tr/egazete/pusula-gazetesi-1.htm')
  if (!html) return []
  const re = /href=["'](\/egazete\/pusula-gazetesi\/([^"']+-(\d+))\.htm)["']/gi
  const seen = new Set()
  const raw = []
  let m
  while ((m = re.exec(html)) !== null) {
    const href = m[1]
    const slug = m[2].toLowerCase()
    const issueId = m[3]
    if (seen.has(issueId)) continue
    seen.add(issueId)
    raw.push({ href, slug, issueId })
  }

  let runningYear = Number(getTurkeyIso(0).slice(0, 4))
  let prevMonth = 13
  const items = []
  for (const r of raw) {
    const dm = r.slug.match(/(\d{1,2})-(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)(?:-(\d{4}))?/)
    let isoDate = ''
    if (dm && TR_MONTHS_MAP[dm[2]]) {
      const mo = Number(TR_MONTHS_MAP[dm[2]])
      if (dm[3]) {
        runningYear = Number(dm[3])
      } else if (mo > prevMonth) {
        runningYear -= 1
      }
      prevMonth = mo
      isoDate = `${runningYear}-${TR_MONTHS_MAP[dm[2]]}-${String(dm[1]).padStart(2, '0')}`
    }
    items.push({
      id: `konyapusula_${r.issueId}`,
      name: 'Konya Pusula',
      isoDate: isoDate || getTurkeyIso(0),
      date: isoDate ? formatTurkishDate(isoDate) : `Sayı #${r.issueId}`,
      ref: r.href,
      thumb: `https://d.pusulahaber.com.tr/gazette/${r.issueId}/1_s.jpg`,
    })
  }
  return items
}

async function listKonyaPusulaArchive(offset, limit, latestDate) {
  const all = (await parseKonyaPusulaList()).filter((x) => !latestDate || !x.isoDate || x.isoDate < latestDate)
  const sliced = all.slice(offset, offset + limit)
  return {
    items: sliced,
    hasMore: offset + sliced.length < all.length,
    nextOffset: offset + sliced.length,
  }
}

async function resolveKonyaPusula(isoDate, ref) {
  let targetHref = ref && String(ref).startsWith('/egazete/') ? String(ref) : ''
  let resolvedIso = isoDate
  if (!targetHref) {
    const all = await parseKonyaPusulaList()
    const exact = all.find((x) => x.isoDate === isoDate)
      || all.find((x) => x.isoDate && x.isoDate <= isoDate)
    if (!exact) return null
    targetHref = exact.ref
    resolvedIso = exact.isoDate
  }
  const idM = targetHref.match(/-(\d+)\.htm$/i)
  if (!idM) return null
  const issueId = idM[1]
  const dHtml = await fetchText(`https://www.pusulahaber.com.tr${targetHref}`, {
    Referer: 'https://www.pusulahaber.com.tr/egazete/pusula-gazetesi-1.htm',
  })
  if (!dHtml) return null
  const nums = [...new Set(
    [...dHtml.matchAll(new RegExp(`https:\\/\\/d\\.pusulahaber\\.com\\.tr\\/gazette\\/${issueId}\\/(\\d+)\\.jpg`, 'gi'))]
      .map((x) => Number(x[1]))
      .filter((n) => n > 0),
  )].sort((a, b) => a - b)
  if (nums.length === 0) return null
  const pages = nums.map((p) => ({
    page: p,
    img: `https://d.pusulahaber.com.tr/gazette/${issueId}/${p}.jpg`,
    thumb: `https://d.pusulahaber.com.tr/gazette/${issueId}/${p}_s.jpg`,
  }))
  return {
    id: `konyapusula_${issueId}`,
    name: 'Konya Pusula',
    title: 'Pusula Gazetesi (Konya)',
    date: formatTurkishDate(resolvedIso),
    thumb: `https://d.pusulahaber.com.tr/gazette/${issueId}/1.jpg`,
    pdf: '',
    pageCount: pages.length,
    pages,
  }
}

// ------------------------------------------------------------- YARIMADA & ÇÖKERTME (KurumsalX / wow_book)

const KURUMSALX_SITES = {
  yarimada: { key: 'yarimada', name: 'Yarımada', title: 'Yarımada Gazetesi (Bodrum)', base: 'https://yarimadagazetesi.com' },
  cokertme: { key: 'cokertme', name: 'Çökertme', title: 'Çökertme Gazetesi (Bodrum)', base: 'https://cokertmegazetesi.com' },
}

function parseKurumsalxCards(html, cfg) {
  const out = []
  const seen = new Set()
  const cardRe = /<a[^>]+href=["']?(\/e-gazete\/(\d+-\d+))["']?[^>]*>[\s\S]*?<img[^>]+src=['"]([^'"]+)['"][\s\S]*?<\/a>/gi
  let m
  while ((m = cardRe.exec(html)) !== null) {
    const issuePath = m[1]
    const issueId = m[2]
    if (seen.has(issueId)) continue
    seen.add(issueId)
    const rawThumb = m[3]
    const thumb = rawThumb.startsWith('http') ? rawThumb : `${cfg.base}${rawThumb}`
    let isoDate = ''
    const pd = rawThumb.match(/\/resimler\/(\d{4})-(\d{2})\/(\d{2})\//)
    if (pd) {
      isoDate = `${pd[1]}-${pd[2]}-${pd[3]}`
    } else {
      const hd = m[0].match(/(\d{2})\.(\d{2})\.(\d{4})/)
      if (hd) isoDate = `${hd[3]}-${hd[2]}-${hd[1]}`
    }
    out.push({
      id: `${cfg.key}_${issueId}`,
      name: cfg.name,
      isoDate: isoDate || getTurkeyIso(0),
      date: isoDate ? formatTurkishDate(isoDate) : issueId,
      ref: issuePath,
      thumb,
    })
  }
  return out
}

async function fetchKurumsalxList(cfg, startNo = 0) {
  if (startNo <= 0) {
    const html = await fetchText(`${cfg.base}/e-gazete/`)
    return html ? parseKurumsalxCards(html, cfg) : []
  }
  try {
    const body = new URLSearchParams({
      no: String(startNo),
      linktip: '0',
      sefurl: '/e-gazete/',
      resimtip: '0',
      baslikks: '1',
      spotks: '1',
      siralama: '0',
      v: 'Egazete_Arsiv_001_ajax',
      a: '0',
      kelime: '',
      ilktarih: '',
      sontarih: '',
    })
    const res = await fetch(`${cfg.base}/ajxegazeteliste`, {
      method: 'POST',
      headers: {
        'User-Agent': UA,
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
        Referer: `${cfg.base}/e-gazete/`,
      },
      body: body.toString(),
    })
    if (!res.ok) return []
    const html = await res.text()
    return parseKurumsalxCards(html, cfg)
  } catch {
    return []
  }
}

async function listKurumsalxArchive(cfg, offset, limit, latestDate) {
  const all = []
  const seen = new Set()
  const pageBatch = Math.floor(offset / 30) * 30
  for (const start of [pageBatch, pageBatch + 30]) {
    const chunk = await fetchKurumsalxList(cfg, start)
    for (const it of chunk) {
      if (seen.has(it.ref)) continue
      seen.add(it.ref)
      if (latestDate && it.isoDate && it.isoDate >= latestDate) continue
      all.push(it)
    }
    if (chunk.length < 20) break
  }
  const localOffset = offset - pageBatch
  const sliced = all.slice(localOffset, localOffset + limit)
  return {
    items: sliced,
    hasMore: sliced.length >= limit,
    nextOffset: offset + sliced.length,
  }
}

async function resolveKurumsalx(cfg, isoDate, ref) {
  let targetPath = ref && String(ref).startsWith('/e-gazete/') ? String(ref) : ''
  let fallbackThumb = ''
  let resolvedIso = isoDate
  if (!targetPath) {
    const first = await fetchKurumsalxList(cfg, 0)
    const found = first.find((x) => x.isoDate === isoDate)
    if (found) {
      targetPath = found.ref
      fallbackThumb = found.thumb
      resolvedIso = found.isoDate
    } else if (isoDate) {
      // Tarih filtresiyle doğrudan AJAX araması dene
      const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
      if (dm) {
        const dmy = `${dm[3]}.${dm[2]}.${dm[1]}`
        try {
          const body = new URLSearchParams({
            no: '0', linktip: '0', sefurl: '/e-gazete/', resimtip: '0',
            baslikks: '1', spotks: '1', siralama: '0', v: 'Egazete_Arsiv_001_ajax',
            a: '0', kelime: '', ilktarih: dmy, sontarih: dmy,
          })
          const res = await fetch(`${cfg.base}/ajxegazeteliste`, {
            method: 'POST',
            headers: {
              'User-Agent': UA,
              'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
              'X-Requested-With': 'XMLHttpRequest',
              Referer: `${cfg.base}/e-gazete/`,
            },
            body: body.toString(),
          })
          if (res.ok) {
            const cands = parseKurumsalxCards(await res.text(), cfg)
            const hit = cands.find((x) => x.isoDate === isoDate) || cands[0]
            if (hit) {
              targetPath = hit.ref
              fallbackThumb = hit.thumb
              resolvedIso = hit.isoDate
            }
          }
        } catch {}
      }
    }
  }
  if (!targetPath) return null

  const dHtml = await fetchText(`${cfg.base}${targetPath}`, { Referer: `${cfg.base}/e-gazete/` })
  if (!dHtml) return null
  const issueId = targetPath.replace(/^\/e-gazete\//i, '')

  const pdfM = dHtml.match(/pdf\s*:\s*['"]([^'"]+\.pdf)['"]/i)
  if (pdfM) {
    const pdfUrl = pdfM[1].startsWith('http') ? pdfM[1] : `${cfg.base}${pdfM[1]}`
    return {
      id: `${cfg.key}_${issueId}`,
      name: cfg.name,
      title: cfg.title,
      date: formatTurkishDate(resolvedIso),
      thumb: fallbackThumb,
      pdf: pdfUrl,
    }
  }

  const bookMatch = dHtml.match(/<div[^>]+id=["']book["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/i)
  const bookChunk = bookMatch ? bookMatch[1] : dHtml
  const imgs = [...new Set(
    [...bookChunk.matchAll(/<img[^>]+src=["'](\/resimler\/[^"']+\.(?:webp|jpg|jpeg|png))["']/gi)]
      .map((x) => `${cfg.base}${x[1]}`),
  )]
  if (imgs.length === 0) return null
  return {
    id: `${cfg.key}_${issueId}`,
    name: cfg.name,
    title: cfg.title,
    date: formatTurkishDate(resolvedIso),
    thumb: imgs[0] || fallbackThumb,
    pdf: '',
    pageCount: imgs.length,
    pages: imgs.map((u, idx) => ({ page: idx + 1, img: u, thumb: u })),
  }
}
