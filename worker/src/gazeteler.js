/**

 * Günlük e-Gazeteler & Manşetler Servisi

 *

 * 1. Tam Sayı e-Gazeteler (PDF):

 *    - Akşam: Esmedya API'sinden en son güncel sayı tespit edilir (thumb + full PDF).

 *    - Cumhuriyet: Cumhuriyet e-Arşiv API'sinden bugünün veya dünün sayısı tespit edilir (thumb + full PDF).

 *

 * 2. Günün Manşetleri (15 Gazete):

 *    - Sözcü, Nefes, Karar, Tavır, Korkusuz, Birgün, Evrensel, Yeniçağ, Oksijen,

 *      Posta, Hürriyet, Milliyet, Sabah, Takvim, Türkiye.

 *    - D1 ve Edge önbelleği ile hızlı yanıt ve kesintisiz erişim sağlanır.

 */

const UA =

  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

export const TARGET_NEWSPAPERS = [
  { name: 'Sözcü', slug: 'sozcu-gazetesi-manseti' },
  { name: 'Nefes', slug: 'nefes-gazetesi-manseti' },
  { name: 'Karar', slug: 'karar-gazetesi-manseti' },
  { name: 'Tavır', slug: 'tavir-gazetesi-manseti' },
  { name: 'Korkusuz', slug: 'korkusuz-gazetesi-manseti' },
  { name: 'Birgün', slug: 'birgun-gazetesi-manseti' },
  { name: 'Evrensel', slug: 'evrensel-gazetesi-manseti' },
  { name: 'Yeniçağ', slug: 'yenicag-gazetesi-manseti' },
  { name: 'Oksijen', slug: 'oksijen-gazetesi-gazetesi-manseti' },
  { name: 'Posta', slug: 'posta-gazetesi-manseti' },
  { name: 'Hürriyet', slug: 'hurriyet-gazetesi-manseti' },
  { name: 'Milliyet', slug: 'milliyet-gazetesi-manseti' },
  { name: 'Sabah', slug: 'sabah-gazetesi-manseti' },
  { name: 'Takvim', slug: 'takvim-gazetesi-manseti' },
  { name: 'Türkiye', slug: 'turkiye-gazetesi-gazetesi-manseti' },
  { name: 'Diriliş Postası', slug: 'dirilis-postasi-gazetesi-manseti' },
  { name: 'Yeni Asya', slug: 'yeni-asya-gazetesi-manseti' },
  { name: 'Yeni Birlik', slug: 'yenibirlik-gazetesi-manseti' },
  { name: 'Türkgün', slug: 'turkgun-gazetesi-manseti' },
  { name: 'Yeni Şafak', slug: 'yeni-safak-gazetesi-manseti' },
  { name: 'Yeni Akit', slug: 'yeni-akit-gazetesi-manseti' },
  { name: 'Akşam', slug: 'aksam-gazetesi-manseti' },
  { name: 'Milli Gazete', slug: 'milli-gazete-gazetesi-manseti' },
  { name: 'Milat', slug: 'milat-gazetesi-manseti' },
  { name: 'Aydınlık', slug: 'aydinlik-gazetesi-gazetesi-manseti' },
  { name: 'Daily Sabah', slug: 'daily-sabah-gazetesi-manseti' },
  { name: 'Daily News', slug: 'hurriyet-daily-news-gazetesi-manseti' },
  { name: 'Cumhuriyet', slug: 'cumhuriyet-gazetesi-manseti' },
  { name: 'Dünya', slug: 'dunya-gazetesi-manseti' },
  { name: 'Yeni Asır', slug: 'yeni-asir-gazetesi-manseti' },
  { name: 'NBE Ekonomi', slug: 'nbe-ekonomi-gazetesi-manseti' },
  { name: 'Doğru Haber', slug: 'dogru-haber-gazetesi-manseti' },
  { name: 'Sonsöz', slug: 'sonsoz-gazetesi-manseti' },
  { name: 'Anayurt', slug: 'anayurt-gazetesi-manseti' },
  { name: 'Yeni Yaşam', slug: 'yeni-yasam-gazetesi-manseti' },
]

// Başlangıç / güvenilir yedek kapak haritası (hiçbir kart boş kalmasın diye)
const FALLBACK_MANSETLER = {
  'sozcu-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/08/sozcu-2026-11-08-nkeu.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/08/sozcu-2026-11-08-nkeu.jpg',
    date: '8 Kasım 2026',
  },
  'nefes-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/08/nefes-2026-11-08-kl85.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/08/nefes-2026-11-08-kl85.jpg',
    date: '8 Kasım 2026',
  },
  'karar-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/09/karar-2026-11-09-l7gb.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/09/karar-2026-11-09-l7gb.jpg',
    date: '9 Kasım 2026',
  },
  'tavir-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/08/tavir-gazetesi-2026-11-08-nxj5.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/08/tavir-gazetesi-2026-11-08-nxj5.jpg',
    date: '8 Kasım 2026',
  },
  'korkusuz-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/08/korkusuz-2026-11-08-1m0p.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/08/korkusuz-2026-11-08-1m0p.jpg',
    date: '8 Kasım 2026',
  },
  'birgun-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/09/birgun-2026-11-09-hayf.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/09/birgun-2026-11-09-hayf.jpg',
    date: '9 Kasım 2026',
  },
  'evrensel-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/09/evrensel-2026-11-09-vtjq.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/09/evrensel-2026-11-09-vtjq.jpg',
    date: '9 Kasım 2026',
  },
  'yenicag-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/09/yenicag-2026-11-09-6n5b.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/09/yenicag-2026-11-09-6n5b.jpg',
    date: '9 Kasım 2026',
  },
  'oksijen-gazetesi-gazetesi-manseti': {
    thumb: 'https://i.gazeteoksijen.com/3/340/600/storage/files/images/2026/11/12/sayi-305-13-19-kasim-2026-dvvn.jpg',
    full: 'https://i.gazeteoksijen.com/storage/files/images/2026/11/12/sayi-305-13-19-kasim-2026-dvvn.jpg',
    date: '13 - 19 Kasım 2026',
  },
  'posta-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/09/posta-2026-11-09-to18.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/09/posta-2026-11-09-to18.jpg',
    date: '9 Kasım 2026',
  },
  'hurriyet-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/09/hurriyet-2026-11-09-ejmo.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/09/hurriyet-2026-11-09-ejmo.jpg',
    date: '9 Kasım 2026',
  },
  'milliyet-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/09/milliyet-2026-11-09-kqgf.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/09/milliyet-2026-11-09-kqgf.jpg',
    date: '9 Kasım 2026',
  },
  'sabah-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/09/sabah-2026-11-09-ixdy.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/09/sabah-2026-11-09-ixdy.jpg',
    date: '9 Kasım 2026',
  },
  'takvim-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/09/takvim-2026-11-09-0jpd.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/09/takvim-2026-11-09-0jpd.jpg',
    date: '9 Kasım 2026',
  },
  'turkiye-gazetesi-gazetesi-manseti': {
    thumb: 'https://i.gazeteoku.com/3/230/336/storage/files/images/2026/11/09/turkiye-gazetesi-2026-11-09-im9r.jpg',
    full: 'https://i.gazeteoku.com/storage/files/images/2026/11/09/turkiye-gazetesi-2026-11-09-im9r.jpg',
    date: '9 Kasım 2026',
  },
}

const FALLBACK_AKSAM = {
  id: 'aksam_17284',
  name: 'Akşam',
  title: 'Akşam',
  date: '9 Kasım 2026',
  thumb: 'https://members.esmedya.com.tr/images/products/678b88d4-53fc-463d-ad4a-a035ce675c96.jpg',
  pdf: 'https://members.esmedya.com.tr/pdf/products/1269fb9c-feeb-4919-8669-e931fe641040.pdf',
}

const FALLBACK_AGOS = {
  id: 'agos_404608',
  name: 'Agos',
  title: 'Agos Gazetesi',
  date: '6 Kasım 2026',
  thumb: 'https://static.agos.com.tr/2026/11/agos-sayfa-1-renkli-1574.jpg',
  pdf: '',
  pageCount: 16,
  pages: Array.from({ length: 16 }, (_, i) => {
    const p = String(i + 1).padStart(2, '0')
    return {
      page: i + 1,
      img: `https://wikilalacom.blob.core.windows.net/bookpdf/Files/EXCEL/Agos_1996/2026/11/06_11_2026/${p}.pdf`,
      thumb: 'https://static.agos.com.tr/2026/11/agos-sayfa-1-renkli-1574.jpg',
    }
  }),
}

const FALLBACK_YANKI = {
  id: 'yanki_2026-11-06',
  name: 'Yankı',
  title: 'Yankı',
  date: '6 Kasım 2026',
  thumb: '/api/proxy-image?url=https%3A%2F%2Fcdn.webaksiyon.com%2Fuploads%2F13620%2F2026%2F11%2F06%2Fwhatsapp-image-2026-11-05-at-175102-093612.jpeg',
  pdf: '',
  pageCount: 4,
  pages: [
    { page: 1, img: '/api/proxy-image?url=https%3A%2F%2Fcdn.webaksiyon.com%2Fuploads%2F13620%2F2026%2F11%2F06%2Fwhatsapp-image-2026-11-05-at-175102-093612.jpeg', thumb: '/api/proxy-image?url=https%3A%2F%2Fcdn.webaksiyon.com%2Fuploads%2F13620%2F2026%2F11%2F06%2Fwhatsapp-image-2026-11-05-at-175102-093612.jpeg' },
    { page: 2, img: '/api/proxy-image?url=https%3A%2F%2Fcdn.webaksiyon.com%2Fuploads%2F13620%2F2026%2F11%2F06%2Fwhatsapp-image-2026-11-05-at-174234-093613.jpeg', thumb: '/api/proxy-image?url=https%3A%2F%2Fcdn.webaksiyon.com%2Fuploads%2F13620%2F2026%2F11%2F06%2Fwhatsapp-image-2026-11-05-at-174234-093613.jpeg' },
    { page: 3, img: '/api/proxy-image?url=https%3A%2F%2Fcdn.webaksiyon.com%2Fuploads%2F13620%2F2026%2F11%2F06%2Fwhatsapp-image-2026-11-05-at-174234-1-093615.jpeg', thumb: '/api/proxy-image?url=https%3A%2F%2Fcdn.webaksiyon.com%2Fuploads%2F13620%2F2026%2F11%2F06%2Fwhatsapp-image-2026-11-05-at-174234-1-093615.jpeg' },
    { page: 4, img: '/api/proxy-image?url=https%3A%2F%2Fcdn.webaksiyon.com%2Fuploads%2F13620%2F2026%2F11%2F06%2Fwhatsapp-image-2026-11-05-at-174234-2-093617.jpeg', thumb: '/api/proxy-image?url=https%3A%2F%2Fcdn.webaksiyon.com%2Fuploads%2F13620%2F2026%2F11%2F06%2Fwhatsapp-image-2026-11-05-at-174234-2-093617.jpeg' },
  ],
}

const FALLBACK_HURSES = {
  id: 'hurses_533128',
  name: 'Hürses',
  title: 'Hürses Gazetesi',
  date: '7 Kasım 2026',
  thumb: '/api/proxy-image?url=https%3A%2F%2Fimages.haberantalya.com%2Farsivgaleri%2F2026%2F11%2Fhurses-1-7-6aedfec315f8d.webp',
  pdf: '',
  pageCount: 4,
  pages: [
    { page: 1, img: '/api/proxy-image?url=https%3A%2F%2Fimages.haberantalya.com%2Farsivgaleri%2F2026%2F11%2Fhurses-1-7-6aedfec315f8d.webp', thumb: '/api/proxy-image?url=https%3A%2F%2Fimages.haberantalya.com%2Farsivgaleri%2F2026%2F11%2Fhurses-1-7-6aedfec315f8d.webp' },
    { page: 2, img: '/api/proxy-image?url=https%3A%2F%2Fimages.haberantalya.com%2Farsivgaleri%2F2026%2F11%2Fhurses-2-7-6aedfec466950.webp', thumb: '/api/proxy-image?url=https%3A%2F%2Fimages.haberantalya.com%2Farsivgaleri%2F2026%2F11%2Fhurses-2-7-6aedfec466950.webp' },
    { page: 3, img: '/api/proxy-image?url=https%3A%2F%2Fimages.haberantalya.com%2Farsivgaleri%2F2026%2F11%2Fhurses-3-7-6aedfec587484.webp', thumb: '/api/proxy-image?url=https%3A%2F%2Fimages.haberantalya.com%2Farsivgaleri%2F2026%2F11%2Fhurses-3-7-6aedfec587484.webp' },
    { page: 4, img: '/api/proxy-image?url=https%3A%2F%2Fimages.haberantalya.com%2Farsivgaleri%2F2026%2F11%2Fhurses-4-7-6aedfec67cf3f.webp', thumb: '/api/proxy-image?url=https%3A%2F%2Fimages.haberantalya.com%2Farsivgaleri%2F2026%2F11%2Fhurses-4-7-6aedfec67cf3f.webp' },
  ],
}

const FALLBACK_CORUMHABER = {
  id: 'corumhaber_2026-11-10',
  name: 'Çorum Haber',
  title: 'Çorum Haber',
  date: '10 Kasım 2026',
  thumb: 'https://corumhabernet.teimg.com/resize/600x900/corumhaber-net/uploads/2026/11/egazete/9b8e4f1f-4fb2-4b8a-977f-82631528de59.jpg',
  pdf: 'https://corumhabernet.teimg.com/corumhaber-net/uploads/2026/11/egazete/10-kasim-2026-sali.pdf',
}

const FALLBACK_YBKY = {
  id: 'ybky_104',
  name: 'Bilimkurgu Yükseliyor',
  title: 'Bilimkurgu Yükseliyor - Sayı 104',
  date: 'Ekim 2026 · 104. Sayı',
  thumb: 'https://yerlibilimkurguyukseliyor.com/wp-content/uploads/2026/10/ekim_kapak_2026_104_site-768x998.jpg',
  pdf: 'https://yerlibilimkurguyukseliyor.com/wp-content/uploads/2026/11/YBKY_ekim_sy_104_2.pdf',
}

// Türkçe aylar

const TR_MONTHS = [

  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',

  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',

]

const TR_MONTHS_MAP = {
  ocak: '01', subat: '02', 'şubat': '02', mart: '03', nisan: '04', mayis: '05', 'mayıs': '05',
  haziran: '06', temmuz: '07', agustos: '08', 'ağustos': '08', eylul: '09', 'eylül': '09',
  ekim: '10', kasim: '11', 'kasım': '11', aralik: '12', 'aralık': '12',
}

const EN_TO_TR_MONTHS = {
  january: 'Ocak', february: 'Şubat', march: 'Mart', april: 'Nisan', may: 'Mayıs', june: 'Haziran',
  july: 'Temmuz', august: 'Ağustos', september: 'Eylül', october: 'Ekim', november: 'Kasım', december: 'Aralık',
}

function formatTurkishDate(dateStr) {
  if (!dateStr) return 'Bugün'
  let s = String(dateStr).trim()
  // İngilizce ay adlarını Türkçeye çevir (örn. "08 November 2026" -> "8 Kasım 2026")
  for (const [en, tr] of Object.entries(EN_TO_TR_MONTHS)) {
    const re = new RegExp(`\\b${en}\\b`, 'i')
    if (re.test(s)) {
      s = s.replace(re, tr)
      const dm = s.match(/^0?(\d{1,2})\s+([^\s\d]+)\s+(\d{4})/)
      if (dm) return `${parseInt(dm[1], 10)} ${dm[2]} ${dm[3]}`
    }
  }
  // Eğer zaten Türkçe veya tarih aralığı ("6 - 12 Kasım 2026" gibi) içeriyorsa doğrudan döndür
  if (/[a-zA-ZçğıöşüÇĞİÖŞÜ]/.test(s)) {
    const m = s.match(/^0?(\d{1,2})\s+([^\s\d]+)\s+(\d{4})(\s*·\s*.*)?$/)
    if (m) {
      return `${parseInt(m[1], 10)} ${m[2]} ${m[3]}${m[4] || ''}`
    }
    return s
  }
  const dotMatch = s.match(/^0?(\d{1,2})\.0?(\d{1,2})\.(\d{4})/)
  if (dotMatch) {
    const day = parseInt(dotMatch[1], 10)
    const month = parseInt(dotMatch[2], 10)
    const year = dotMatch[3]
    const monthName = TR_MONTHS[month - 1] || month
    return `${day} ${monthName} ${year}`
  }
  const isoMatch = s.match(/^(\d{4})-0?(\d{1,2})-0?(\d{1,2})/)
  if (isoMatch) {
    const year = isoMatch[1]
    const month = parseInt(isoMatch[2], 10)
    const day = parseInt(isoMatch[3], 10)
    const monthName = TR_MONTHS[month - 1] || month
    return `${day} ${monthName} ${year}`
  }
  return s
}

function ddmmYYYYToISO(s) {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(String(s || ''))
  if (!m) return null
  return `${m[3]}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`
}

function getTurkeyDate(offsetDays = 0) {

  const now = new Date()

  const trNow = new Date(now.getTime() + 3 * 3600 * 1000 + offsetDays * 86400 * 1000)

  const y = trNow.getUTCFullYear()

  const m = String(trNow.getUTCMonth() + 1).padStart(2, '0')

  const d = String(trNow.getUTCDate()).padStart(2, '0')

  const yy = String(y).slice(-2)

  return { y, m, d, yy, yymmdd: `${yy}${m}${d}`, iso: `${y}-${m}-${d}`, display: `${d}.${m}.${y}` }

}

function extractIsoFromUrlOrText(raw) {
  if (!raw) return ''
  const s = String(raw).toLowerCase()
  const trM = s.match(/(\d{1,2})[-_](ocak|subat|şubat|mart|nisan|mayis|mayıs|haziran|temmuz|agustos|ağustos|eylul|eylül|ekim|kasim|kasım|aralik|aralık)[-_](20\d{2})/)
  if (trM && TR_MONTHS_MAP[trM[2]]) {
    return `${trM[3]}-${TR_MONTHS_MAP[trM[2]]}-${String(trM[1]).padStart(2, '0')}`
  }
  const slashM = s.match(/\/(20\d{2})\/(\d{2})\/(\d{2})\//)
  if (slashM) return `${slashM[1]}-${slashM[2]}-${slashM[3]}`
  const isoM = s.match(/(20\d{2})[-_](\d{2})[-_](\d{2})/)
  if (isoM) return `${isoM[1]}-${isoM[2]}-${isoM[3]}`
  return ''
}

function parseItemIso(dateStr, idStr = '') {
  const s = String(dateStr || '').trim()
  const iso = s.match(/(20\d{2})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  const dmy = s.match(/(\d{1,2})\.(\d{1,2})\.(20\d{2})/)
  if (dmy) return `${dmy[3]}-${String(dmy[2]).padStart(2, '0')}-${String(dmy[1]).padStart(2, '0')}`
  const tr = s.toLowerCase().match(/(\d{1,2})\s+([a-zçğıöşü]+)\s+(20\d{2})/)
  if (tr && TR_MONTHS_MAP[tr[2]]) {
    return `${tr[3]}-${TR_MONTHS_MAP[tr[2]]}-${String(tr[1]).padStart(2, '0')}`
  }
  const idIso = String(idStr || '').match(/(20\d{2})-?(\d{2})-?(\d{2})/)
  if (idIso) return `${idIso[1]}-${idIso[2]}-${idIso[3]}`
  return ''
}

function sanitizeTamSayiItem(item) {
  if (!item || typeof item !== 'object') return item
  const todayIso = getTurkeyDate(0).iso
  const maxAllowedIso = getTurkeyDate(1).iso
  const parsedIso = parseItemIso(item.date, item.id)
  if (!parsedIso || parsedIso <= maxAllowedIso) return item

  const fromPdf = extractIsoFromUrlOrText(item.pdf)
  const fromThumb = extractIsoFromUrlOrText(item.thumb)
  const safeIso =
    (fromPdf && fromPdf <= maxAllowedIso && fromPdf) ||
    (fromThumb && fromThumb <= maxAllowedIso && fromThumb) ||
    todayIso

  const fixedId = String(item.id || '').includes(parsedIso)
    ? String(item.id).replace(parsedIso, safeIso)
    : item.id

  return {
    ...item,
    id: fixedId,
    date: formatTurkishDate(safeIso),
  }
}

async function probeUrl(url, timeoutMs = 4000) {

  try {

    const controller = new AbortController()

    const timer = setTimeout(() => controller.abort(), timeoutMs)

    const res = await fetch(url, {

      method: 'HEAD',

      headers: { 'User-Agent': UA },

      signal: controller.signal,

    })

    clearTimeout(timer)

    return res.ok ? url : null

  } catch {

    return null

  }

}

/** Akşam gazetesinin en güncel sayısını esmedya üzerinden bulur. */

async function fetchAksam() {
  // 7 Kasım 2026 tarihinde ID 17282 idi. Gün farkına göre dinamik tahmin edilir.
  const trToday = getTurkeyDate(0)
  const diffDays = Math.round((new Date(trToday.iso).getTime() - new Date('2026-11-07').getTime()) / 86400000)
  const baseId = 17282 + diffDays

  // Erken yüklenen yarınki sayıları ve ID kaymalarını da yakalamak için +4..-5 aralığını tara
  for (let id = baseId + 4; id >= baseId - 5; id--) {
    try {
      const res = await fetch(`https://members.esmedya.com.tr/products?productId=${id}&memberId=0`, {
        headers: { 'User-Agent': UA },
      })
      if (res.ok) {
        const json = await res.json()
        const item = json?.ResultTable?.[0]
        if (item && item.pdf) {
          const dateMatch = (item.relDate || '').match(/\d+\s+\S+\s+\d{4}/)
          return {
            id: `aksam_${id}`,
            name: 'Akşam',
            title: 'Akşam',
            date: formatTurkishDate(dateMatch ? dateMatch[0] : (item.relDate || 'Bugün')),
            thumb: item.thumb ? `https://members.esmedya.com.tr/${item.thumb}` : '',
            pdf: item.pdf ? `https://members.esmedya.com.tr/${item.pdf}` : '',
          }
        }
      }
    } catch {}
  }
  return null
}

/** Cumhuriyet gazetesinin en güncel sayısını e-Arşiv API'sinden çeker. */

async function fetchCumhuriyet() {
  // Türkiye saatine göre yarın (+1 erken baskı), bugün (0) ve son 3 günü sırayla tara
  for (const offset of [1, 0, -1, -2, -3]) {
    const tr = getTurkeyDate(offset)
    try {
      const res = await fetch('https://egazete.cumhuriyet.com.tr/Monitor/GetAllWithSearch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': UA,
          Referer: 'https://egazete.cumhuriyet.com.tr/',
        },
        body: JSON.stringify({
          Year: Number(tr.y),
          Month: Number(tr.m),
          Day: Number(tr.d),
        }),
      })
      if (res.ok) {
        const list = await res.json()
        if (Array.isArray(list) && list.length > 0) {
          const first = list[0]
          const cover = first.NewspaperCover || ''
          const pdf = cover
            ? cover.replace(/_1_thumbnail\.jpe?g$/i, '.pdf').replace(/_thumbnail\.jpe?g$/i, '.pdf')
            : ''
          return {
            id: `cumhuriyet_${first.IdNewspaperPage || tr.iso}`,
            name: 'Cumhuriyet',
            title: 'Cumhuriyet',
            date: formatTurkishDate(first.NewspaperDate || `${tr.d}.${tr.m}.${tr.y}`),
            thumb: cover ? `https://egazete.cumhuriyet.com.tr${cover}` : '',
            pdf: pdf ? `https://egazete.cumhuriyet.com.tr${pdf}` : '',
          }
        }
      }
    } catch {}
  }
  return null
}

/** Posta gazetesinin en güncel tam sayısını Voltran e-Gazete API'sinden çeker. */

/** Voltran API üzerinden gazete çeker (Posta / Fanatik) */
async function isImageUrlReachable(url) {
  if (!url) return false
  const headers = { 'User-Agent': 'okhttp/5.0.0-alpha.14' }
  try {
    const headRes = await fetch(url, { method: 'HEAD', headers })
    const ct = (headRes.headers.get('content-type') || '').toLowerCase()
    if (headRes.ok && (ct.startsWith('image/') || ct === 'application/octet-stream')) {
      return true
    }
    if (headRes.status === 405 || headRes.status === 501) {
      const getRes = await fetch(url, {
        headers: { ...headers, Range: 'bytes=0-32' },
      })
      const gct = (getRes.headers.get('content-type') || '').toLowerCase()
      return getRes.ok && (gct.startsWith('image/') || gct === 'application/octet-stream')
    }
    return false
  } catch {
    return false
  }
}

async function isValidVoltranResult(built) {
  if (!built || !built.pages || built.pages.length === 0) return false
  const primary = built.pages[0]?.img || built.thumb
  const thumb = built.thumb && built.thumb !== primary ? built.thumb : ''
  const [okPrimary, okThumb] = await Promise.all([
    isImageUrlReachable(primary),
    thumb ? isImageUrlReachable(thumb) : Promise.resolve(true),
  ])
  return okPrimary && okThumb
}

function extractIsoFromVoltranUrl(url) {
  const m = /\/(20\d{2})\/(\d{2})\/(\d{2})\//.exec(String(url || ''))
  if (!m) return null
  return `${m[1]}-${m[2]}-${m[3]}`
}

async function fetchVoltranGazete(app, displayName) {
  const deviceId = `${app}_web_` + Date.now().toString(36)
  const tried = new Set()
  const dates = [0, -1, -2, -3].map((off) => getTurkeyDate(off).iso)

  for (const date of dates) {
    if (tried.has(date)) continue
    tried.add(date)

    const url = `https://voltran-egazeteapi.hurriyet.com.tr/api/v1/content/issue/?appcode=${app}&deviceid=${deviceId}&machine=Samsung&model=SM-S918B&platform=android&userid=null&ssoid=null&issue=${date}`
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'okhttp/5.0.0-alpha.14', Accept: 'application/json' },
      })
      if (!res.ok) continue
      const issueData = await res.json()

      const parts = (issueData?.parts || []).filter((p) => (p.pages || []).length)
      if (parts.length > 0) {
        const mainPart = parts.find((p) => p.name && p.name.trim().toLowerCase() === app.toLowerCase())
          || [...parts].sort((a, b) => (b.pages?.length || 0) - (a.pages?.length || 0))[0]
        const resolvedDate =
          extractIsoFromVoltranUrl(mainPart?.pages?.[0]?.fullNameUrl) ||
          (issueData?.smartDate ? ddmmYYYYToISO(issueData.smartDate) : null) ||
          (issueData?.date ? ddmmYYYYToISO(issueData.date) : null) ||
          date
        const built = buildVoltranGazeteResult(app, displayName, parts, resolvedDate)
        if (await isValidVoltranResult(built)) {
          return built
        }
      }

      const smart = issueData?.smartDate ? ddmmYYYYToISO(issueData.smartDate) : null
      if (smart && !tried.has(smart)) {
        tried.add(smart)
        const url2 = `https://voltran-egazeteapi.hurriyet.com.tr/api/v1/content/issue/?appcode=${app}&deviceid=${deviceId}&machine=Samsung&model=SM-S918B&platform=android&userid=null&ssoid=null&issue=${smart}`
        const res2 = await fetch(url2, {
          headers: { 'User-Agent': 'okhttp/5.0.0-alpha.14', Accept: 'application/json' },
        })
        if (res2.ok) {
          const issueData2 = await res2.json()
          const parts2 = (issueData2?.parts || []).filter((p) => (p.pages || []).length)
          if (parts2.length > 0) {
            const mainPart2 = parts2.find((p) => p.name && p.name.trim().toLowerCase() === app.toLowerCase())
              || [...parts2].sort((a, b) => (b.pages?.length || 0) - (a.pages?.length || 0))[0]
            const resolvedDate2 =
              extractIsoFromVoltranUrl(mainPart2?.pages?.[0]?.fullNameUrl) ||
              (issueData2?.smartDate ? ddmmYYYYToISO(issueData2.smartDate) : null) ||
              (issueData2?.date ? ddmmYYYYToISO(issueData2.date) : null) ||
              smart
            const built2 = buildVoltranGazeteResult(app, displayName, parts2, resolvedDate2)
            if (await isValidVoltranResult(built2)) {
              return built2
            }
          }
        }
      }
    } catch {}
  }
  return null
}

function buildVoltranGazeteResult(app, displayName, parts, actualDate) {
  const mainPart = parts.find((p) => p.name && p.name.trim().toLowerCase() === app.toLowerCase())
    || [...parts].sort((a, b) => (b.pages?.length || 0) - (a.pages?.length || 0))[0]

  const rawPages = mainPart?.pages || []
  if (rawPages.length === 0) return null

  const pages = rawPages.map((p, idx) => {
    let highUrl = p.fullNameUrl || ''
    if (!highUrl && p.fullThumbNameUrl) {
      highUrl = p.fullThumbNameUrl.replace('/90/0x300/', '/80/1433x2424/').replace('/0x300/', '/1433x2424/')
    }
    highUrl = highUrl.replace('http://', 'https://')

    // Hurimg dinamik boyutlandırma: fullNameUrl üzerinden 600x1015 veya 400x0 thumb türet (asla 404 vermez)
    const reliableThumb = highUrl
      ? highUrl.replace(/\/80\/\d+x\d+\//, '/75/600x1015/').replace(/\/(\d+x\d+)\//, '/600x1015/')
      : (p.fullThumbNameUrl || '').replace('http://', 'https://')

    return {
      page: p.page || (idx + 1),
      img: highUrl,
      thumb: reliableThumb,
    }
  })

  const formattedDate = formatTurkishDate(actualDate)
  return {
    id: `${app}_${actualDate}`,
    name: displayName,
    title: displayName,
    date: formattedDate,
    thumb: pages[0]?.thumb || pages[0]?.img || '',
    pdf: '',
    pageCount: pages.length,
    pages,
  }
}

/** Posta gazetesinin en güncel tam sayısını çeker. */
async function fetchPosta() {
  return await fetchVoltranGazete('posta', 'Posta')
}

/** Sözcü gazetesinin en güncel tam sayısını web edisyonundan çeker. */
async function fetchSozcu() {
  try {
    const todayIso = getTurkeyDate(0).iso
    const yesterdayIso = getTurkeyDate(-1).iso

    const [resToday, resYesterday] = await Promise.all([
      fetch(`https://www.sozcu.com.tr/e-gazete?date=${todayIso}`, {
        headers: { 'User-Agent': UA, Accept: 'text/html' },
      }),
      fetch(`https://www.sozcu.com.tr/e-gazete?date=${yesterdayIso}`, {
        headers: { 'User-Agent': UA, Accept: 'text/html' },
      }),
    ])

    if (!resToday.ok) return null
    const htmlToday = await resToday.text()
    const htmlYesterday = resYesterday.ok ? await resYesterday.text() : ''

    const getFirstImageId = (html) => {
      const match = html.match(/data-pswp-src=["']https:\/\/sozcu01\.sozcucdn\.com\/sozcu\/production\/uploads\/enewspaper\/[^\/]+\/[^\/]+\/(\d+)jpg/)
      return match ? match[1] : null
    }

    const idToday = getFirstImageId(htmlToday)
    const idYesterday = getFirstImageId(htmlYesterday)

    // Eğer bugünün ilk görsel id'si dünkü ile aynıysa henüz yeni sayı çıkmamıştır, dünün sayısı yayındadır
    const isTodayPublished = idToday && idYesterday ? idToday !== idYesterday : true
    const actualDateIso = isTodayPublished ? todayIso : yesterdayIso
    const formattedDate = formatTurkishDate(actualDateIso)

    const slideRegex = /<a[^>]+data-pswp-src=["']([^"']+)["'][^>]*>[\s\S]*?<img[^>]+src=["']([^"']+)["']/gi
    const pages = []
    let match
    let pageNum = 1
    while ((match = slideRegex.exec(htmlToday)) !== null) {
      const full = match[1].replace(/&amp;/g, '&')
      const thumb = match[2].replace(/&amp;/g, '&')
      pages.push({
        page: pageNum++,
        img: full,
        thumb: thumb || full,
      })
    }

    if (pages.length === 0) return null

    return {
      id: `sozcu_${actualDateIso}`,
      name: 'Sözcü',
      title: 'Sözcü',
      date: formattedDate,
      thumb: pages[0]?.thumb || pages[0]?.img || '',
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] Sozcu cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** Aydınlık gazetesinin en güncel sayısını (resmi tek parça tam PDF) bulur. */

async function fetchAydinlik() {

  try {

    // 1. Probing stratejisi: Bugün, dün, 2 gün önce kontrol et

    for (let dayOffset = 0; dayOffset <= 3; dayOffset++) {

      const target = getTurkeyDate(-dayOffset)

      // Drupal klasör yükleme tarihi adayı: 1 gün önce, aynı gün, 2 gün önce

      const uploadCandidates = [1, 0, 2].map((upOffset) => {

        const up = getTurkeyDate(-(dayOffset + upOffset))

        return `${up.y}/${up.m}/${up.d}`

      })

      const pdfPromises = uploadCandidates.map(async (folder) => {

        const url = `https://egazete.aydinlik.com.tr/sites/default/files/gazeteler/${folder}/Aydinlik-${target.yymmdd}.pdf`

        const okUrl = await probeUrl(url)

        return okUrl ? { folder, pdfUrl: okUrl } : null

      })

      const results = await Promise.all(pdfPromises)

      const match = results.find(Boolean)

      if (match) {

        const coverCandidate = `https://egazete.aydinlik.com.tr/sites/default/files/gazete-gorselleri/${match.folder}/Aydinlik-${target.yymmdd}1.jpeg`

        const isCoverOk = await probeUrl(coverCandidate)

        const formattedDate = formatTurkishDate(target.iso)

        return {

          id: `aydinlik_${target.iso}`,

          name: 'Aydınlık',

          title: 'Aydınlık',

          date: formattedDate,

          thumb: isCoverOk || coverCandidate,

          pdf: match.pdfUrl,

        }

      }

    }

    // 2. Yedek Strateji: e-gazete HTML sayfasından regex ile çek

    const listingRes = await fetch('https://egazete.aydinlik.com.tr/e-gazete', {

      headers: { 'User-Agent': UA },

    })

    if (listingRes.ok) {

      const html = await listingRes.text()

      const m = html.match(/gazete-gorselleri\/(\d{4})\/(\d{2})\/(\d{2})\/Aydinlik-(\d{2})(\d{2})(\d{2})1\.jpeg/)

      if (m) {

        const [, upY, upM, upD, issYY, issM, issD] = m

        const folder = `${upY}/${upM}/${upD}`

        const yymmdd = `${issYY}${issM}${issD}`

        const fullYear = `20${issYY}`

        const iso = `${fullYear}-${issM}-${issD}`

        const pdfUrl = `https://egazete.aydinlik.com.tr/sites/default/files/gazeteler/${folder}/Aydinlik-${yymmdd}.pdf`

        const coverUrl = `https://egazete.aydinlik.com.tr/sites/default/files/gazete-gorselleri/${folder}/Aydinlik-${yymmdd}1.jpeg`

        return {

          id: `aydinlik_${iso}`,

          name: 'Aydınlık',

          title: 'Aydınlık',

          date: formatTurkishDate(iso),

          thumb: coverUrl,

          pdf: pdfUrl,

        }

      }

    }

  } catch (err) {

    console.warn('[gazeteler] Aydinlik cekilemedi:', String(err?.message ?? err).slice(0, 100))

  }

  return null

}

/** Fanatik spor gazetesinin en güncel tam sayısını Voltran e-Gazete API'sinden çeker. */

/** Fanatik spor gazetesinin en güncel tam sayısını çeker. */
async function fetchFanatik() {
  return await fetchVoltranGazete('fanatik', 'Fanatik')
}

/** Yeniçağ gazetesinin en güncel sayısını (tüm yüksek çözünürlüklü sayfalar) çeker. */

async function fetchYenicag() {

  try {

    const TR_MONTHS_LOWER = ['', 'ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran',

      'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik']

    const TR_WEEKDAYS_LOWER = ['pazartesi', 'sali', 'carsamba', 'persembe', 'cuma', 'cumartesi', 'pazar']

    const dateToYenicagSlug = (dateStr) => {

      const [y, m, d] = dateStr.split('-').map(Number)

      const dt = new Date(Date.UTC(y, m - 1, d))

      const day = d

      const month = TR_MONTHS_LOWER[m]

      const year = y

      const dayOfWeek = (dt.getUTCDay() + 6) % 7

      const weekday = TR_WEEKDAYS_LOWER[dayOfWeek]

      return {

        fullSlug: `${day}-${month}-${year}-${weekday}`,

        simpleSlug: `${day}-${month}-${year}`,

      }

    }

    let htmlContent = null

    let resolvedDate = null

    // 1. Doğrudan güncel slug adaylarını dene (bugün, dün, 2 gün önce)

    for (let offset = 0; offset <= 2; offset++) {

      const dtInfo = getTurkeyDate(-offset)

      const { fullSlug, simpleSlug } = dateToYenicagSlug(dtInfo.iso)

      for (const slug of [fullSlug, simpleSlug]) {

        try {

          const res = await fetch(`https://www.yenicaggazetesi.com/egazete/${slug}`, {

            headers: { 'User-Agent': UA, Accept: 'text/html' },

          })

          if (res.ok) {

            htmlContent = await res.text()

            resolvedDate = dtInfo.iso

            break

          }

        } catch {}

      }

      if (htmlContent) break

    }

    // 2. Bulunamadıysa arşiv listing sayfasından ilk bağlantıyı yakala

    if (!htmlContent) {

      const listRes = await fetch('https://www.yenicaggazetesi.com/egazete', {

        headers: { 'User-Agent': UA, Accept: 'text/html' },

      })

      if (listRes.ok) {

        const listHtml = await listRes.text()

        const m = listHtml.match(/href=["']https?:\/\/www\.yenicaggazetesi\.com\/egazete\/([^"'#?]+)["']/i)

        if (m && m[1]) {

          const slug = m[1]

          const pageRes = await fetch(`https://www.yenicaggazetesi.com/egazete/${slug}`, {

            headers: { 'User-Agent': UA, Accept: 'text/html' },

          })

          if (pageRes.ok) {

            htmlContent = await pageRes.text()

            const sm = slug.match(/^(\d{1,2})-([a-z]+)-(\d{4})/i)

            if (sm) {

              const monthIdx = TR_MONTHS_LOWER.indexOf(sm[2].toLowerCase())

              if (monthIdx > 0) {

                resolvedDate = `${sm[3]}-${String(monthIdx).padStart(2, '0')}-${String(sm[1]).padStart(2, '0')}`

              }

            }

          }

        }

      }

    }

    if (!htmlContent) return null

    // Sayfa görsellerini ayıkla

    const matches = htmlContent.match(/https:\/\/img\.yenicaggazetesi\.com\/(?:rcman\/[^/]+\/)?storage\/([^"'\s]+?\.jpg)/gi) || []

    const uniquePaths = [...new Set(matches.map((m) => m.replace(/https:\/\/img\.yenicaggazetesi\.com\/(?:rcman\/[^/]+\/)?storage\//, '')))]

    if (uniquePaths.length === 0) return null

    const pagesWithNum = uniquePaths.map((p) => {

      const m1 = p.match(/-(\d{1,2})-yc[-.]/i)

      let pNum = 99

      if (m1) {

        pNum = parseInt(m1[1], 10)

      } else {

        const m2 = p.match(/\/(\d{1,2})\.jpg$/i)

        if (m2) pNum = parseInt(m2[1], 10)

      }

      return { path: p, pNum }

    })

    pagesWithNum.sort((a, b) => a.pNum - b.pNum)

    const pages = pagesWithNum.map((item, idx) => ({

      page: idx + 1,

      img: `https://img.yenicaggazetesi.com/rcman/Cw1433h2424q95gc/storage/${item.path}`,

      thumb: `https://img.yenicaggazetesi.com/rcman/Cw356h600q90gc/storage/${item.path}`,

    }))

    const dateToUse = resolvedDate || getTurkeyDate(0).iso

    const formattedDate = formatTurkishDate(dateToUse)

    return {

      id: `yenicag_${dateToUse}`,

      name: 'Yeniçağ',

      title: 'Yeniçağ',

      date: formattedDate,

      thumb: pages[0]?.thumb || pages[0]?.img || '',

      pdf: '',

      pageCount: pages.length,

      pages,

    }

  } catch (err) {

    console.warn('[gazeteler] Yenicag cekilemedi:', String(err?.message ?? err).slice(0, 100))

    return null

  }

}

/** Hakimiyet gazetesinin en güncel sayısını (PDF) çeker. */

async function fetchHakimiyet() {
  try {
    const listRes = await fetch('https://www.corumhakimiyet.net/egazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!listRes.ok) return null
    const html = await listRes.text()

    // Tüm gazete bağlantılarını bul ve tarihe göre azalan sırala: /egazete/corum-hakimiyet-12112026
    const matches = [...html.matchAll(/href=["'](\/egazete\/corum-hakimiyet-(\d{2})(\d{2})(\d{4}))["']/gi)]
    if (!matches.length) return null

    const candidates = []
    for (const m of matches) {
      const [, detailPath, d, mo, yr] = m
      const isoDate = `${yr}-${mo}-${d}`
      if (!candidates.some((c) => c.isoDate === isoDate)) {
        candidates.push({ detailPath, d, mo, yr, isoDate })
      }
    }
    candidates.sort((a, b) => b.isoDate.localeCompare(a.isoDate))
    const newest = candidates[0]
    const { detailPath, d, mo, yr, isoDate } = newest

    // Thumb görselini bağlantının yakınından yakala
    const idx = html.indexOf(detailPath)
    const chunk = html.slice(Math.max(0, idx - 300), Math.min(html.length, idx + 600))
    const imgMatch = chunk.match(/src=["'](https?:\/\/[^"'\s]+\.(?:jpg|jpeg|png|webp))["']/i)
    let thumb = imgMatch ? imgMatch[1] : ''
    if (thumb) {
      thumb = thumb.replace(/\/resize\/\d+x\d+\//, '/resize/600x900/')
    }

    // Detay sayfasından PDF bağlantısını çek
    let pdfUrl = ''
    try {
      const detailRes = await fetch(`https://www.corumhakimiyet.net${detailPath}`, {
        headers: { 'User-Agent': UA, Accept: 'text/html' },
      })
      if (detailRes.ok) {
        const detailHtml = await detailRes.text()
        const pdfMatch = detailHtml.match(/href=["'](https?:\/\/[^"'\s]+\.pdf)["']/i)
        if (pdfMatch) pdfUrl = pdfMatch[1]
      }
    } catch {}

    if (!pdfUrl) {
      pdfUrl = `https://corumhakimiyetnet.teimg.com/corumhakimiyet-net/uploads/${yr}/${mo}/${d}-${mo}-${yr}.pdf`
    }

    return {
      id: `hakimiyet_${isoDate}`,
      name: 'Hakimiyet',
      title: 'Hakimiyet',
      date: formatTurkishDate(isoDate),
      thumb,
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] Hakimiyet cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** Çorum Haber gazetesinin en güncel sayısını (PDF) çeker. */

async function fetchCorumHaber() {
  try {
    const TR_MONTHS_MAP = {
      ocak: '01', subat: '02', 'şubat': '02', mart: '03', nisan: '04', mayis: '05', 'mayıs': '05',
      haziran: '06', temmuz: '07', agustos: '08', 'ağustos': '08', eylul: '09', 'eylül': '09',
      ekim: '10', kasim: '11', 'kasım': '11', aralik: '12', 'aralık': '12',
    }

    const listRes = await fetch('https://corumhaber.net/e-gazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!listRes.ok) return null
    const html = await listRes.text()

    // Tüm gazete bağlantılarını bul ve tarihe göre azalan sırala: /e-gazete/12-kasim-2026
    const matches = [...html.matchAll(/href=["'](\/e-gazete\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4}))["']/gi)]
    if (!matches.length) return null

    const candidates = []
    for (const m of matches) {
      const [, detailPath, dayStr, monthName, year] = m
      const day = String(dayStr).padStart(2, '0')
      const month = TR_MONTHS_MAP[monthName.toLowerCase()] || '01'
      const isoDate = `${year}-${month}-${day}`
      if (!candidates.some((c) => c.isoDate === isoDate)) {
        candidates.push({ detailPath, day, month, year, isoDate })
      }
    }
    candidates.sort((a, b) => b.isoDate.localeCompare(a.isoDate))
    const newest = candidates[0]
    const { detailPath, day, month, year, isoDate } = newest

    // Thumb görselini bağlantının yakınından yakala
    const idx = html.indexOf(detailPath)
    const chunk = html.slice(Math.max(0, idx - 300), Math.min(html.length, idx + 600))
    const imgMatch = chunk.match(/src=["'](https?:\/\/[^"'\s]+\.(?:jpg|jpeg|png|webp))["']/i)
    let thumb = imgMatch ? imgMatch[1] : ''
    if (thumb) {
      thumb = thumb.replace(/\/resize\/\d+x\d+\//, '/resize/600x900/')
    }

    // Detay sayfasından PDF bağlantısını çek
    let pdfUrl = ''
    try {
      const detailRes = await fetch(`https://corumhaber.net${detailPath}`, {
        headers: { 'User-Agent': UA, Accept: 'text/html' },
      })
      if (detailRes.ok) {
        const detailHtml = await detailRes.text()
        const pdfMatch = detailHtml.match(/href=["'](https?:\/\/[^"'\s]+\.pdf)["']/i) || detailHtml.match(/(https?:\/\/[^"'\s<>\\]+\.pdf)/i)
        if (pdfMatch) pdfUrl = pdfMatch[1]
      }
    } catch {}

    if (!pdfUrl) {
      pdfUrl = FALLBACK_CORUMHABER.pdf
    }
    if (!thumb) {
      thumb = FALLBACK_CORUMHABER.thumb
    }

    return {
      id: `corumhaber_${isoDate}`,
      name: 'Çorum Haber',
      title: 'Çorum Haber',
      date: formatTurkishDate(isoDate),
      thumb,
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] Corum Haber cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** Türkgün gazetesinin en güncel sayısını (PDF) çeker. */
async function fetchTurkgun() {
  try {
    const listRes = await fetch('https://www.turkgun.com/e-gazeteler', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!listRes.ok) return null
    const html = await listRes.text()

    const m = html.match(/href=["']([^"']*(?:\/e-gazete\/\d+\/turkgun-gazetesi-(\d{1,2})-([a-zçğıöşü]+)-(\d{4})))["']/i)
    if (!m) return null

    const rawUrl = m[1]
    const detailUrl = rawUrl.startsWith('http') ? rawUrl : `https://www.turkgun.com${rawUrl}`
    const day = String(m[2]).padStart(2, '0')
    const monthName = m[3].toLowerCase()
    const TR_MONTHS_MAP = {
      ocak: '01', subat: '02', 'şubat': '02', mart: '03', nisan: '04', mayis: '05', 'mayıs': '05',
      haziran: '06', temmuz: '07', agustos: '08', 'ağustos': '08', eylul: '09', 'eylül': '09',
      ekim: '10', kasim: '11', 'kasım': '11', aralik: '12', 'aralık': '12',
    }
    const month = TR_MONTHS_MAP[monthName] || '01'
    const year = m[4]
    const isoDate = `${year}-${month}-${day}`

    const detailRes = await fetch(detailUrl, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!detailRes.ok) return null
    const detailHtml = await detailRes.text()

    const pdfMatch = detailHtml.match(/href=["'](https?:\/\/[^"'\s]+\.pdf)["']/i)
    const pdfUrl = pdfMatch ? pdfMatch[1] : ''
    if (!pdfUrl) return null

    const imgMatch = detailHtml.match(/src=["'](https?:\/\/[^"'\s]*\/uploads\/enews\/[^"'\s]+?\.(?:png|jpg|jpeg|webp))["']/i)
    const coverUrl = imgMatch ? imgMatch[1] : `https://www.turkgun.com/cropImages/245x418/uploads/enews/${pdfUrl.split('/').pop().replace('pdf-', 'e-gazete-').replace('.pdf', '.png')}`

    return {
      id: `turkgun_${isoDate}`,
      name: 'Türkgün',
      title: 'Türkgün',
      date: formatTurkishDate(isoDate),
      thumb: coverUrl,
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] Turkgun cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** Sonsöz gazetesinin en güncel sayısını (PDF) çeker. */
async function fetchSonsoz() {
  try {
    const TR_MONTHS_MAP = {
      ocak: '01', subat: '02', 'şubat': '02', mart: '03', nisan: '04', mayis: '05', 'mayıs': '05',
      haziran: '06', temmuz: '07', agustos: '08', 'ağustos': '08', eylul: '09', 'eylül': '09',
      ekim: '10', kasim: '11', 'kasım': '11', aralik: '12', 'aralık': '12',
    }

    const listRes = await fetch(`https://sonsoz.com.tr/egazete?_=${Date.now()}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!listRes.ok) return null
    const html = await listRes.text()

    const linkRe = /href=["'](\/egazete\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4}))["']/gi
    const maxAllowedIso = getTurkeyDate(1).iso
    const todayIso = getTurkeyDate(0).iso
    let best = null
    let lm
    while ((lm = linkRe.exec(html)) !== null) {
      const day = String(lm[2]).padStart(2, '0')
      const monthName = lm[3].toLowerCase()
      const month = TR_MONTHS_MAP[monthName] || '01'
      const year = lm[4]
      let isoDate = `${year}-${month}-${day}`
      if (isoDate > maxAllowedIso) {
        const pos = lm.index
        const cardChunk = html.slice(Math.max(0, pos - 400), Math.min(html.length, pos + 600))
        const recovered = extractIsoFromUrlOrText(cardChunk)
        isoDate = recovered && recovered <= maxAllowedIso ? recovered : todayIso
      }
      if (!best || isoDate > best.isoDate) {
        best = { detailPath: lm[1], isoDate }
      }
    }
    if (!best) return null

    const { detailPath, isoDate } = best

    const idx = html.indexOf(detailPath)
    const chunk = html.slice(Math.max(0, idx - 400), Math.min(html.length, idx + 600))
    const imgMatch = chunk.match(/src=["'](https?:\/\/[^"'\s]+\.(?:jpg|jpeg|png|webp))["']/i)
    let thumb = imgMatch ? imgMatch[1] : ''
    if (thumb) {
      thumb = thumb.replace(/\/resize\/\d+x\d+\//, '/resize/600x900/')
    }

    let pdfUrl = ''
    try {
      const detailRes = await fetch(`https://sonsoz.com.tr${detailPath}`, {
        headers: { 'User-Agent': UA, Accept: 'text/html' },
      })
      if (detailRes.ok) {
        const detailHtml = await detailRes.text()
        const pdfMatch = detailHtml.match(/href=["'](https?:\/\/[^"'\s]+\.pdf)["']/i)
        if (pdfMatch) pdfUrl = pdfMatch[1]
      }
    } catch {}

    if (!pdfUrl) return null

    return {
      id: `sonsoz_${isoDate}`,
      name: 'Sonsöz',
      title: 'Sonsöz',
      date: formatTurkishDate(isoDate),
      thumb,
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] Sonsoz cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** Milli Gazete tam PDF ve kapak manşetini çeker. */
async function fetchMilliGazete() {
  try {
    // 1. Kapak görseli için GZT'yi hızlıca tara
    let gztThumb = ''
    try {
      const gztRes = await fetch('https://gazetemanset.gzt.com/', {
        headers: { 'User-Agent': UA, Accept: 'text/html' }
      })
      if (gztRes.ok) {
        const gztHtml = await gztRes.text()
        const parts = gztHtml.split('<article class="newspaper-headline-card">').slice(1)
        for (const p of parts) {
          if (/milli[\s_-]*gazete/i.test(p) && !/milliyet/i.test(p)) {
            const srcM = p.match(/src=["']([^"']+)["']/)
            if (srcM && srcM[1]) {
              gztThumb = srcM[1]
              break
            }
          }
        }
      }
    } catch {}

    // 2. Güncel PDF'i Milli Gazete API'sinden çek (bugün ve 3 gün gerisi)
    for (let i = 0; i <= 3; i++) {
      const trDate = getTurkeyDate(-i)
      const checkDate = trDate.iso
      const url = `https://api.milligazete.com.tr/api/newspapers/publishDate?value=${checkDate}&cb=${Date.now()}`
      try {
        const res = await fetch(url, {
          headers: {
            'User-Agent': UA,
            Accept: 'application/json',
            Referer: 'https://dijital.milligazete.com.tr/'
          }
        })
        if (!res.ok) continue
        const data = await res.json()
        const pdfPath = data?.newspaperFile?.path
        if (!pdfPath) continue

        const issueDate = (data.publishDate || checkDate).slice(0, 10)
        const formattedDate = formatTurkishDate(issueDate)

        const coverThumb = (gztThumb && !gztThumb.includes('milliyet')) ? gztThumb : `https://statictebilisim.teimg.com/statictebilisim/newspapers/${issueDate}/big_milli-gazete.jpg`

        return {
          id: `milligazete_${issueDate}`,
          name: 'Milli Gazete',
          title: 'Milli Gazete',
          date: formattedDate,
          thumb: coverThumb,
          pdf: pdfPath,
          pageCount: 16,
        }
      } catch {}
    }
  } catch (err) {
    console.warn('[gazeteler] Milli Gazete cekilemedi:', String(err?.message ?? err).slice(0, 100))
  }
  return null
}

/** Gazeteoku ve ilgili kaynaklardan günün manşetlerini derler. */

async function fetchMansetler(prevMap = {}) {
  const map = new Map()
  const todayTr = formatTurkishDate(getTurkeyDate(0).iso)

  const [gazeteokuRes, yeniAsirRes, gztRes, yeniYasamRes] = await Promise.allSettled([
    fetch('https://www.gazeteoku.com/gazeteler', { headers: { 'User-Agent': UA } }),
    fetch('https://egazete.yeniasir.com.tr/', { headers: { 'User-Agent': UA, Accept: 'text/html' } }),
    fetch('https://gazetemanset.gzt.com/', { headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'tr-TR,tr;q=0.9' } }),
    fetch('https://yeniyasamgazetesi10.com/wp-json/wp/v2/media?per_page=5&search=page-0001', { headers: { 'User-Agent': UA, Accept: 'application/json' } }),
  ])

  // 1. Gazeteoku gazeteler sayfası (tek istekte ulusal gazetelerin büyük çoğunluğu)
  try {
    if (gazeteokuRes.status === 'fulfilled' && gazeteokuRes.value.ok) {
      const html = await gazeteokuRes.value.text()
      const cards = html.match(/<a[^>]+href="https:\/\/www\.gazeteoku\.com\/gazeteler\/[^"]+"[\s\S]*?<\/a>/gi) || []
      for (const card of cards) {
        const slugMatch = card.match(/href="https:\/\/www\.gazeteoku\.com\/gazeteler\/([^"]+)"/i)
        const dateMatch = card.match(/<small>([^<]+)<\/small>/i)
        const imgMatch = card.match(/data-src="([^"]+)"/i) || card.match(/src="([^"]+)"/i)
        if (slugMatch && imgMatch) {
          const slug = slugMatch[1]
          const thumb = imgMatch[1]
          const full = thumb.replace(/\/3\/230\/336\//, '/')
          const date = dateMatch ? formatTurkishDate(dateMatch[1].trim()) : todayTr
          map.set(slug, { thumb, full, date })
        }
      }
    }
  } catch (err) {
    console.warn('[gazeteler] gazeteoku toplu okuma hatasi:', String(err?.message ?? err).slice(0, 100))
  }

  // 2. Yeni Asır e-Gazete (lazy data-src + bugunku-yeniasir yedek)
  try {
    let yeniAsirSet = false
    if (yeniAsirRes.status === 'fulfilled' && yeniAsirRes.value.ok) {
      const html = await yeniAsirRes.value.text()
      const srcM =
        html.match(/(?:data-src|src)=["'](\/eGazete\/(?:image|thumbImage)\/www_yeniasir_com_tr\/[^"']+)["']/i) ||
        html.match(/(?:data-src|src)=["'](\/eGazete\/(?:image|thumbImage)\/[^"']+)["']/i)
      if (srcM) {
        const rawPath = srcM[1]
        const fullPath = rawPath.replace('/eGazete/thumbImage/', '/eGazete/image/')
        const fullAbs = `https://egazete.yeniasir.com.tr${fullPath}`
        const thumbAbs = `https://egazete.yeniasir.com.tr${rawPath}`
        const fullProxied = `/api/proxy-image?url=${encodeURIComponent(fullAbs)}`
        const thumbProxied = `/api/proxy-image?url=${encodeURIComponent(thumbAbs)}`
        const dtM = html.match(/<span[^>]+class=["'][^"']*\bdate\b[^"']*["'][^>]*>([^<]+)<\/span>/i)
        let dateStr = dtM ? dtM[1].split(',')[0].trim() : ''
        if (!dateStr) {
          const pm = rawPath.match(/\/(20\d{2})\/(\d{1,2})\/(\d{1,2})\//)
          if (pm) dateStr = `${pm[1]}-${String(pm[2]).padStart(2, '0')}-${String(pm[3]).padStart(2, '0')}`
        }
        map.set('yeni-asir-gazetesi-manseti', {
          thumb: thumbProxied,
          full: fullProxied,
          date: formatTurkishDate(dateStr || todayTr),
        })
        yeniAsirSet = true
      }
    }
    if (!yeniAsirSet) {
      const fbRes = await fetch('https://www.yeniasir.com.tr/bugunku-yeniasir', {
        headers: { 'User-Agent': UA, Accept: 'text/html' },
      }).catch(() => null)
      if (fbRes?.ok) {
        const fbHtml = await fbRes.text()
        const imgM = fbHtml.match(/https?:\/\/i\.tmgrup\.com\.tr\/egazete\/ilk-sayfalar\/(20\d{2})\/(\d{2})\/(\d{2})\/[^"'\s<>]+YSR01\.jpg/i)
        if (imgM) {
          const proxied = `/api/proxy-image?url=${encodeURIComponent(imgM[0])}`
          const iso = `${imgM[1]}-${imgM[2]}-${imgM[3]}`
          map.set('yeni-asir-gazetesi-manseti', {
            thumb: proxied,
            full: proxied,
            date: formatTurkishDate(iso),
          })
        }
      }
    }
  } catch (err) {
    console.warn('[gazeteler] Yeni Asir manset hatasi:', String(err?.message ?? err).slice(0, 100))
  }

  // 3. GZT Manşet (NBE Ekonomi, Doğru Haber, Sonsöz, Anayurt)
  try {
    if (gztRes.status === 'fulfilled' && gztRes.value.ok) {
      const html = await gztRes.value.text()
      const articles = html.split('<article class="newspaper-headline-card">').slice(1)
      for (const art of articles) {
        const content = art.split('</article>')[0]
        const srcM = content.match(/src=["']([^"']+)["']/)
        const nameM = content.match(/<span class="newspaper-headline-card-name-line">([^<]+)<\/span>/)
        const altM = content.match(/alt=["']([^"']*)["']/)
        const rawName = decodeEntities(nameM ? nameM[1] : (altM ? altM[1] : '')).trim()
        const imgSrc = srcM ? srcM[1] : ''
        if (!rawName || !imgSrc.startsWith('http')) continue
        let slug = ''
        if (/nas[ıi]l\s+bir\s+ekonomi/i.test(rawName)) slug = 'nbe-ekonomi-gazetesi-manseti'
        else if (/do[ğg]ru\s+haber/i.test(rawName)) slug = 'dogru-haber-gazetesi-manseti'
        else if (/sons[öo]z/i.test(rawName)) slug = 'sonsoz-gazetesi-manseti'
        else if (/anayurt/i.test(rawName)) slug = 'anayurt-gazetesi-manseti'
        if (slug) {
          const proxied = `/api/proxy-image?url=${encodeURIComponent(imgSrc)}`
          map.set(slug, { thumb: proxied, full: proxied, date: todayTr })
        }
      }
    }
  } catch (err) {
    console.warn('[gazeteler] GZT manset hatasi:', String(err?.message ?? err).slice(0, 100))
  }

  // 4. Yeni Yaşam (WordPress media API)
  try {
    if (yeniYasamRes.status === 'fulfilled' && yeniYasamRes.value.ok) {
      const arr = await yeniYasamRes.value.json().catch(() => null)
      if (Array.isArray(arr)) {
        const valid = arr
          .filter((x) => x?.source_url && /\.(?:jpe?g|png|webp)$/i.test(x.source_url))
          .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
        if (valid[0]) {
          const fullUrl = valid[0].source_url
          const thumbUrl =
            valid[0].media_details?.sizes?.medium_large?.source_url ||
            valid[0].media_details?.sizes?.medium?.source_url ||
            fullUrl
          const iso = String(valid[0].date || '').slice(0, 10)
          map.set('yeni-yasam-gazetesi-manseti', {
            thumb: `/api/proxy-image?url=${encodeURIComponent(thumbUrl)}`,
            full: `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`,
            date: formatTurkishDate(iso || todayTr),
          })
        }
      }
    }
  } catch (err) {
    console.warn('[gazeteler] Yeni Yasam manset hatasi:', String(err?.message ?? err).slice(0, 100))
  }

  // Oksijen haftalık gazetesinin güncel sayısını güvenli CDN görseliyle besle (Gazeteoku'da Oksijen yer almaz)
  map.set('oksijen-gazetesi-gazetesi-manseti', FALLBACK_MANSETLER['oksijen-gazetesi-gazetesi-manseti'])

  // Listeyi orijinal sırayla hazırla: önce taze map, sonra prevMap, en son FALLBACK; boş kart döndürme
  return TARGET_NEWSPAPERS.map((t) => {
    const data = map.get(t.slug) || (prevMap && prevMap[t.slug]) || FALLBACK_MANSETLER[t.slug]
    const thumb = data?.thumb || FALLBACK_MANSETLER[t.slug]?.thumb || ''
    const full = data?.full || FALLBACK_MANSETLER[t.slug]?.full || ''
    if (!thumb && !full) return null
    return {
      name: t.name,
      slug: t.slug,
      thumb,
      full,
      date: formatTurkishDate(data?.date || todayTr),
    }
  }).filter(Boolean)
}

const SLUG_MONTH_MAP = {
  ocak: 'Ocak',
  subat: 'Şubat',
  mart: 'Mart',
  nisan: 'Nisan',
  mayis: 'Mayıs',
  haziran: 'Haziran',
  temmuz: 'Temmuz',
  agustos: 'Ağustos',
  eylul: 'Eylül',
  ekim: 'Ekim',
  kasim: 'Kasım',
  aralik: 'Aralık',
}

function formatDiyanetIssueSlug(slug) {
  if (!slug) return 'Güncel Sayı'
  const parts = slug.split('-')
  if (parts.length >= 2) {
    const mKey = parts[0].toLowerCase()
    const year = parts[1]
    const mName = SLUG_MONTH_MAP[mKey] || (parts[0].charAt(0).toUpperCase() + parts[0].slice(1))
    return `${mName} ${year}`
  }
  return slug
}

/** Somuncu Baba, Somuncu Aile ve Somuncu Çocuk dergilerinin en güncel sayılarını çeker. */
async function fetchSomuncuDergiler() {
  let issueNum = '313'
  let dateText = 'Kasım 2026'
  let mainThumb = 'https://www.somuncubaba.net/wp-content/uploads/2026/11/somuncu-baba-dergisi-313-1.jpg'
  let aileThumb = 'https://www.somuncubaba.net/wp-content/uploads/2026/11/somuncu-baba-dergisi-313-aile-1.jpg'
  let cocukThumb = 'https://www.somuncubaba.net/wp-content/uploads/2026/11/somuncu-baba-dergisi-313-cocuk-1.jpg'

  try {
    const res = await fetch('https://www.somuncubaba.net/busayi', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (res.ok) {
      const html = await res.text()
      const cards = [...html.matchAll(/<a[^>]+class=['"][^'"]*dergi_paper_card[^'"]*['"][\s\S]*?<\/a>/gi)].map((m) => m[0])
      for (const card of cards) {
        const imgM = card.match(/<img[^>]+src=['"]([^'"]+)['"]/i)
        const titleM = card.match(/<h5[^>]*>([^<]+)<\/h5>/i)
        const dateM = card.match(/<span[^>]+class=['"][^'"]*dergi_kapak_tarih[^'"]*['"][^>]*>([^<]+)<\/span>/i)

        const imgUrl = imgM ? imgM[1].trim() : ''
        const titleStr = titleM ? titleM[1].trim() : ''
        const dtStr = dateM ? dateM[1].trim() : ''

        if (dtStr) dateText = dtStr
        const numM = titleStr.match(/(\d{3,4})/) || imgUrl.match(/dergisi-(\d{3,4})/i)
        if (numM) issueNum = numM[1]

        if (/aile/i.test(titleStr) || /aile/i.test(imgUrl)) {
          if (imgUrl) aileThumb = imgUrl
        } else if (/çocuk|cocuk/i.test(titleStr) || /cocuk|çocuk/i.test(imgUrl)) {
          if (imgUrl) cocukThumb = imgUrl
        } else if (imgUrl) {
          mainThumb = imgUrl
        }
      }
    }
  } catch (err) {
    console.warn('[dergiler] Somuncu Baba cekilemedi:', String(err?.message ?? err).slice(0, 100))
  }

  const padded = String(issueNum).padStart(4, '0')
  const displayDate = `${dateText} · ${issueNum}. Sayı`

  return [
    {
      id: `somuncu_baba_${issueNum}`,
      name: 'Somuncu Baba Dergisi',
      title: 'Somuncu Baba Dergisi',
      date: displayDate,
      thumb: mainThumb,
      pdf: `https://somuncubaba.net/pdf/${padded}/somuncu-baba-dergisi-${issueNum}.pdf`,
    },
    {
      id: `somuncu_aile_${issueNum}`,
      name: 'Somuncu Aile Dergisi',
      title: 'Somuncu Aile Dergisi',
      date: displayDate,
      thumb: aileThumb,
      pdf: `https://somuncubaba.net/pdf/${padded}/somuncu-baba-dergisi-${issueNum}-aile-eki.pdf`,
    },
    {
      id: `somuncu_cocuk_${issueNum}`,
      name: 'Somuncu Çocuk Dergisi',
      title: 'Somuncu Çocuk Dergisi',
      date: displayDate,
      thumb: cocukThumb,
      pdf: `https://somuncubaba.net/pdf/${padded}/somuncu-baba-dergisi-${issueNum}-cocuk-eki.pdf`,
    },
  ]
}

/** Diyanet İşleri Başkanlığı aylık ve ilmi dergilerinin en güncel tam sayılarını çeker. */
async function fetchDiyanetDergiler() {
  const targets = [
    { idPrefix: 'diyanet_dergisi', name: 'Diyanet Dergisi', slug: 'aylik-dergi', fallbackId: '10958', fallbackDate: 'Ekim 2026' },
    { idPrefix: 'diyanet_aile', name: 'Aile Dergi', slug: 'aile-dergi', fallbackId: '10959', fallbackDate: 'Ekim 2026' },
    { idPrefix: 'diyanet_gecerken', name: 'Geçerken', slug: 'gecerken', fallbackId: '10960', fallbackDate: 'Ekim 2026' },
    { idPrefix: 'diyanet_ilmi', name: 'İlmi Dergi', slug: 'diyanet-ilmi-dergi', fallbackId: '8367', fallbackDate: 'Eylül 2026' },
  ]

  let html = ''
  try {
    const res = await fetch('https://dijital.diyanet.gov.tr/Dergilik', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (res.ok) {
      html = await res.text()
    }
  } catch (err) {
    console.warn('[dergiler] Diyanet Dergilik cekilemedi:', String(err?.message ?? err).slice(0, 100))
  }

  return targets.map((t) => {
    let id = t.fallbackId
    let dateStr = t.fallbackDate

    if (html) {
      const regex = new RegExp(`/Dergilik/${t.slug}/([^"'?]+)\\?id=(\\d+)`, 'i')
      const m = html.match(regex)
      if (m) {
        dateStr = formatDiyanetIssueSlug(m[1])
        id = m[2]
      }
    }

    let thumbUrl = `https://dijital.diyanet.gov.tr/Image/GetImage?image=${id}_1.jpeg&imageType=1`
    if (html) {
      const imgRegex = new RegExp(`/Image/GetImage\\?image=${id}_1\\.[a-zA-Z0-9]+(?:&amp;|&)imageType=1`, 'i')
      const imgM = html.match(imgRegex)
      if (imgM) {
        thumbUrl = `https://dijital.diyanet.gov.tr${imgM[0].replace(/&amp;/g, '&')}`
      }
    }

    return {
      id: `${t.idPrefix}_${id}`,
      name: t.name,
      title: t.name,
      date: dateStr,
      thumb: thumbUrl,
      pdf: `https://dijital.diyanet.gov.tr/File/Download?path=${id}_1.pdf&id=${id}`,
    }
  })
}

const TUBITAK_MONTH_NAMES = [
  '',
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
]

/**
 * TÜBİTAK popüler bilim dergilerinin (Bilim ve Teknik, Bilim Çocuk, Meraklı Minik)
 * üye girişi gerektirmeyen en güncel açık arşiv tam sayı PDF'lerini dinamik olarak çeker.
 */
async function fetchTubitakDergiler() {
  const targets = [
    {
      idPrefix: 'tubitak_biltek',
      name: 'Bilim ve Teknik',
      dergiKodu: '4',
      slug: 'biltek',
      fallbackYil: '2026',
      fallbackAy: '8',
      fallbackSayiId: '1283',
      fallbackCilt: '59',
    },
    {
      idPrefix: 'tubitak_cocuk',
      name: 'Bilim Çocuk',
      dergiKodu: '8',
      slug: 'cocuk',
      fallbackYil: '2026',
      fallbackAy: '8',
      fallbackSayiId: '1285',
      fallbackCilt: '29',
    },
    {
      idPrefix: 'tubitak_minik',
      name: 'Meraklı Minik',
      dergiKodu: '12',
      slug: 'minik',
      fallbackYil: '2026',
      fallbackAy: '8',
      fallbackSayiId: '1284',
      fallbackCilt: '19',
    },
  ]

  const currentYear = new Date().getFullYear()

  return await Promise.all(
    targets.map(async (t) => {
      let yil = t.fallbackYil
      let ay = t.fallbackAy
      let sayiId = t.fallbackSayiId
      let cilt = t.fallbackCilt
      let pdfUrl = `https://e-dergi.tubitak.gov.tr/edergi/yazi.pdf?dergiKodu=${t.dergiKodu}&cilt=${cilt}&sayiid=${sayiId}&yil=${yil}&ay=${ay}&mod=tum`

      try {
        const res = await fetch('https://e-dergi.tubitak.gov.tr/yillaraGoreArsiv.htm', {
          method: 'POST',
          headers: {
            'User-Agent': UA,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: `yil=${currentYear}&dergiKodu=${t.dergiKodu}`,
        })
        if (res.ok) {
          const html = await res.text()
          const matches = [
            ...html.matchAll(/dergiKodu=(\d+)&amp;sayiId=(\d+)&amp;yil=(\d+)&amp;ay=(\d+)/g),
          ].map((m) => ({ sayiId: m[2], yil: m[3], ay: m[4] }))

          // TÜBİTAK son ~4 sayıyı abonelere özel (/abonedergi/) tutar; önceki sayıları açık arşive (/edergi/) açar.
          // En yeni açık arşivi otomatik bulmak için sondan 4-6. sayıları sırayla kontrol ederiz.
          const candidates = matches.slice(Math.max(0, matches.length - 6), Math.max(0, matches.length - 3)).reverse()
          for (const cand of candidates) {
            const sRes = await fetch(
              `https://e-dergi.tubitak.gov.tr/sayi.htm?dergiKodu=${t.dergiKodu}&sayiId=${cand.sayiId}&yil=${cand.yil}&ay=${cand.ay}`,
              { headers: { 'User-Agent': UA } },
            )
            if (!sRes.ok) continue
            const sHtml = await sRes.text()
            const openMatch = sHtml.match(/\/edergi\/yazi\.pdf[^"'\s]*mod=tum/i)
            if (openMatch) {
              const cleanPath = openMatch[0].replace(/;jsessionid=[^?]+/, '').replace(/&amp;/g, '&')
              pdfUrl = `https://e-dergi.tubitak.gov.tr${cleanPath}`
              yil = cand.yil
              ay = cand.ay
              sayiId = cand.sayiId
              break
            }
          }
        }
      } catch (err) {
        console.warn(`[dergiler] TUBITAK ${t.name} cekilemedi:`, String(err?.message ?? err).slice(0, 100))
      }

      const rawCoverUrl = `https://e-dergi.tubitak.gov.tr/edergi/coverImage.htm?dergi=${t.slug}&yil=${yil}&ay=${ay}`
      const thumbUrl = `https://egitim-haberleri-api.omerzen.workers.dev/api/proxy-image?url=${encodeURIComponent(rawCoverUrl)}`
      const monthName = TUBITAK_MONTH_NAMES[Number(ay)] || ay

      return {
        id: `${t.idPrefix}_${sayiId}`,
        name: t.name,
        title: `${t.name} (TÜBİTAK Açık Arşiv)`,
        date: `${monthName} ${yil} · Açık Arşiv`,
        thumb: thumbUrl,
        pdf: pdfUrl,
      }
    }),
  )
}

/** Bilimkurgu Yükseliyor dergisinin en güncel sayısını çeker. */
async function fetchBilimkurguDergisi() {
  try {
    const res = await fetch('https://yerlibilimkurguyukseliyor.com/wp-json/wp/v2/posts?per_page=6&_embed=1', {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    })
    if (!res.ok) return []
    const posts = await res.json()
    if (!Array.isArray(posts)) return []

    const sayiPost = posts.find(
      (p) => /Sayı\s*\d+/i.test(p.title?.rendered || '') || /ybky-sayi-\d+/i.test(p.slug || ''),
    )
    if (!sayiPost) return []

    const titleClean = (sayiPost.title?.rendered || 'Bilimkurgu Yükseliyor')
      .replace(/&#8211;/g, '-')
      .replace(/&amp;/g, '&')
    const matchNum = titleClean.match(/Sayı\s*(\d+)/i) || sayiPost.slug.match(/sayi-(\d+)/i)
    const issueNum = matchNum ? matchNum[1] : '104'

    const coverMedia = sayiPost._embedded?.['wp:featuredmedia']?.[0]
    const thumbUrl =
      coverMedia?.media_details?.sizes?.medium_large?.source_url ||
      coverMedia?.source_url ||
      'https://yerlibilimkurguyukseliyor.com/wp-content/uploads/2026/10/ekim_kapak_2026_104_site-768x998.jpg'

    let pdfUrl = ''
    try {
      const postPageRes = await fetch(sayiPost.link, {
        headers: { 'User-Agent': UA, Accept: 'text/html' },
      })
      if (postPageRes.ok) {
        const postHtml = await postPageRes.text()
        const m = postHtml.match(/"pdfUrl"\s*:\s*"([^"]+\.pdf)"/i) || postHtml.match(/(https?:\/\/[^"'\s<>\\]+\.pdf)/i)
        if (m) pdfUrl = m[1].replace(/\\\//g, '/')
      }
    } catch {}

    if (!pdfUrl) {
      pdfUrl = 'https://yerlibilimkurguyukseliyor.com/wp-content/uploads/2026/11/YBKY_ekim_sy_104_2.pdf'
    }

    const postDate = new Date(sayiPost.date || Date.now())
    const trMonths = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
    const dateStr = `${trMonths[postDate.getMonth()]} ${postDate.getFullYear()} · ${issueNum}. Sayı`

    return [
      {
        id: `ybky_${issueNum}`,
        name: 'Bilimkurgu Yükseliyor',
        title: `Bilimkurgu Yükseliyor - Sayı ${issueNum}`,
        date: dateStr,
        thumb: thumbUrl,
        pdf: pdfUrl,
      },
    ]
  } catch (err) {
    console.warn('[dergiler] Bilimkurgu cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return []
  }
}

/** 1. Analiz gazetesinin en güncel sayısını (çoklu sayfa) çeker. */
async function fetchAnaliz() {
  try {
    const listRes = await fetch('https://www.analizgazetesi.com.tr/gazete/', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!listRes.ok) return null
    const html = await listRes.text()

    const m = html.match(/href=["'](https?:\/\/www\.analizgazetesi\.com\.tr)?\/gazete\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})-(\d+)\/?["']/i)
    if (!m) return null

    const rawPath = m[0].match(/href=["']([^"']+)["']/i)[1]
    const detailUrl = rawPath.startsWith('http') ? rawPath : `https://www.analizgazetesi.com.tr${rawPath}`
    const day = String(m[2]).padStart(2, '0')
    const month = TR_MONTHS_MAP[m[3].toLowerCase()] || '01'
    const year = m[4]
    let isoDate = `${year}-${month}-${day}`
    let displayDate = formatTurkishDate(isoDate)

    const rawIdx = html.indexOf(rawPath)
    if (rawIdx !== -1) {
      const chunk = html.slice(Math.max(0, rawIdx - 100), Math.min(html.length, rawIdx + 300))
      const titleDate = chunk.match(/title=["'](\d{1,2}\s+[a-zA-ZçğıöşüÇĞİÖŞÜ]+\s+\d{4})["']/i) ||
                        chunk.match(/class=["']overflow["']>(\d{1,2}\s+[a-zA-ZçğıöşüÇĞİÖŞÜ]+\s+\d{4})</i)
      if (titleDate) {
        displayDate = titleDate[1].trim()
      }
    }

    const detRes = await fetch(detailUrl, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!detRes.ok) return null
    const detHtml = await detRes.text()

    const fancyMatches = [...detHtml.matchAll(/href=["'](https?:\/\/[^"']+\/modules\/gazete\/galleries\/[^"']+\.jpg)["']/gi)].map((x) => x[1])
    const uniqueImgs = [...new Set(fancyMatches)]
    if (uniqueImgs.length === 0) return null

    // Analiz gazetesinin ilk sayfasından kendi thumbmaker servisiyle thumbnail oluştur (proxy korumalı)
    const thumbRaw = `https://www.analizgazetesi.com.tr/thumbmaker.php?src=${encodeURIComponent(uniqueImgs[0])}&w=250&h=400&s=1&a=t&q=90`
    const coverThumb = `/api/proxy-image?url=${encodeURIComponent(thumbRaw)}`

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
      date: displayDate,
      thumb: coverThumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] Analiz cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 2. Anayurt gazetesinin en güncel sayısını (çoklu sayfa WebP) çeker. */
async function fetchAnayurt() {
  try {
    const targetDate = getTurkeyDate(0)
    const url = `https://anayurtgazetesi.com/arsiv/${targetDate.iso}`
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const matches = [...html.matchAll(/(https:\/\/static\.daktilo\.com\/sites\/1165\/uploads\/[^\s"']+page-(\d{4})\.webp)/gi)]
    if (matches.length === 0) return null

    const uniqueMap = new Map()
    for (const m of matches) {
      const imgUrl = m[1]
      const pageNum = parseInt(m[2], 10)
      if (!uniqueMap.has(pageNum) || !imgUrl.includes('/large/')) {
        uniqueMap.set(pageNum, imgUrl)
      }
    }

    const sortedPages = [...uniqueMap.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([pNum, imgUrl]) => {
        const highRes = imgUrl.replace('/large/', '/')
        const lastSlash = highRes.lastIndexOf('/')
        const thumbUrl = highRes.slice(0, lastSlash) + '/large' + highRes.slice(lastSlash)
        return {
          page: pNum,
          img: `/api/proxy-image?url=${encodeURIComponent(highRes)}`,
          thumb: `/api/proxy-image?url=${encodeURIComponent(thumbUrl)}`,
        }
      })

    if (sortedPages.length === 0) return null

    let issueIso = targetDate.iso
    const firstImg = matches[0]?.[1] || ''
    const dateFromPath = firstImg.match(/uploads\/(\d{4})\/(\d{2})\/(\d{2})\//)
    if (dateFromPath) {
      issueIso = `${dateFromPath[1]}-${dateFromPath[2]}-${dateFromPath[3]}`
    } else {
      const dmMatch = firstImg.match(/(\d{1,2})(\d{2})(\d{4})-/)
      if (dmMatch) {
        issueIso = `${dmMatch[3]}-${dmMatch[2]}-${String(dmMatch[1]).padStart(2, '0')}`
      }
    }

    return {
      id: `anayurt_${issueIso}`,
      name: 'Anayurt',
      title: 'Anayurt',
      date: formatTurkishDate(issueIso),
      thumb: sortedPages[0]?.thumb || sortedPages[0]?.img || '',
      pdf: '',
      pageCount: sortedPages.length,
      pages: sortedPages,
    }
  } catch (err) {
    console.warn('[gazeteler] Anayurt cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 3. Batman Sonsöz gazetesinin en güncel sayısını (çoklu sayfa WebP) çeker. */
async function fetchBatmanSonsoz() {
  try {
    const listRes = await fetch('https://www.batmansonsoz.net/galeriler/e-gazete/', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!listRes.ok) return null
    const html = await listRes.text()

    const m = html.match(/href=["'](https?:\/\/www\.batmansonsoz\.net)?(\/galeri\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})-(\d+)\.html)["']/i)
    if (!m) return null

    const detailPath = m[2]
    const detailUrl = `https://www.batmansonsoz.net${detailPath}`
    const day = String(m[3]).padStart(2, '0')
    const month = TR_MONTHS_MAP[m[4].toLowerCase()] || '01'
    const year = m[5]
    const galleryId = m[6]
    const isoDate = `${year}-${month}-${day}`

    const detRes = await fetch(detailUrl, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!detRes.ok) return null
    const detHtml = await detRes.text()

    const regex = new RegExp(`https?://[^"'\\s]*default/${galleryId}-[^"'\\s]+\\.webp`, 'gi')
    const matchedImgs = [...detHtml.matchAll(regex)].map((x) => x[0])
    const uniqueImgs = [...new Set(matchedImgs)]
    if (uniqueImgs.length === 0) return null

    const pages = uniqueImgs.map((imgUrl, idx) => ({
      page: idx + 1,
      img: imgUrl,
      thumb: imgUrl,
    }))

    return {
      id: `batmansonsoz_${isoDate}`,
      name: 'Batman Sonsöz',
      title: 'Batman Sonsöz',
      date: formatTurkishDate(isoDate),
      thumb: pages[0]?.thumb || pages[0]?.img || '',
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] Batman Sonsoz cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 4. Başkent gazetesinin en güncel sayısını (PDF) çeker. */
async function fetchBaskent() {
  try {
    const listRes = await fetch('https://www.baskentgazete.com.tr/egazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!listRes.ok) return null
    const html = await listRes.text()

    const m = html.match(/href=["'](\/egazete\/baskent-gazetesi-(\d+))["']/i)
    if (!m) return null

    const detailPath = m[1]
    const detailUrl = `https://www.baskentgazete.com.tr${detailPath}`

    const idx = html.indexOf(detailPath)
    const chunk = html.slice(Math.max(0, idx - 100), Math.min(html.length, idx + 500))
    const imgM = chunk.match(/src=["'](https?:\/\/[^"'\s]+\.(?:jpg|jpeg|png|webp))["']/i)
    let thumb = imgM ? imgM[1] : ''
    if (thumb) {
      thumb = thumb.replace(/\/resize\/\d+x\d+\//, '/resize/600x900/')
    }

    const detRes = await fetch(detailUrl, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!detRes.ok) return null
    const detHtml = await detRes.text()

    const pdfM = detHtml.match(/href=["'](https?:\/\/[^"'\s]+\.pdf)["']/i)
    const pdfUrl = pdfM ? pdfM[1] : ''
    if (!pdfUrl) return null

    let isoDate = getTurkeyDate(0).iso
    const dateM = pdfUrl.match(/uploads\/(\d{4})\/(\d{2})\/(\d{1,2})-([a-zçğıöşü]+)/i)
    if (dateM) {
      const year = dateM[1]
      const month = dateM[2]
      const day = String(dateM[3]).padStart(2, '0')
      isoDate = `${year}-${month}-${day}`
    }

    return {
      id: `baskent_${isoDate}`,
      name: 'Başkent',
      title: 'Başkent',
      date: formatTurkishDate(isoDate),
      thumb,
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] Baskent cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 5. Giresun Gündem gazetesinin en güncel sayısını (PDF) çeker. */
async function fetchGundem() {
  try {
    const res = await fetch('https://giresungundem.com/e-gazete/', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const m = html.match(/<a[^>]+href=["'](https?:\/\/giresungundem\.com\/wp-content\/uploads\/(\d{4})\/(\d{2})\/(\d{1,2})_([a-zçğıöşü]+)_(\d{4})[^"']*\.pdf)["'][^>]*>([^<]*)<\/a>/i)
    if (!m) return null

    const pdfUrl = m[1]
    const year = m[2]
    const month = m[3]
    const day = String(m[4]).padStart(2, '0')
    const isoDate = `${year}-${month}-${day}`
    const coverUrl = pdfUrl.replace(/\.pdf$/i, '-pdf-707x1024.jpg')

    return {
      id: `gundem_${isoDate}`,
      name: 'Gündem',
      title: 'Gündem',
      date: formatTurkishDate(isoDate),
      thumb: coverUrl,
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] Gundem cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 6. Gazete Kadıköy haftalık gazetesinin en güncel sayısını (PDF) çeker. */
async function fetchKadikoy() {
  try {
    const res = await fetch('https://www.gazetekadikoy.com.tr/e-gazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const itemM = html.match(/<div class="e_gazete_list_item">([\s\S]*?)<\/div>/i)
    if (!itemM) return null
    const itemContent = itemM[1]

    const pdfM = itemContent.match(/href=["']([^"']+\.pdf)["']/i)
    const imgM = itemContent.match(/src=["']([^"']+\.(?:jpg|jpeg|png|webp))["']/i)
    const titleM = itemContent.match(/title=["']([^"']+)["']/i) || itemContent.match(/<label>([^<]+)<\/label>/i)
    const dateM = itemContent.match(/<div class="info">[\s\S]*?<i[^>]*><\/i>\s*([^<]+)/i)

    if (!pdfM || !imgM) return null

    const cleanPdf = pdfM[1].replace(/\\/g, '/').replace(/^\/+/, '')
    const cleanImg = imgM[1].replace(/\\/g, '/').replace(/^\/+/, '')

    const pdfUrl = cleanPdf.startsWith('http') ? cleanPdf : `https://www.gazetekadikoy.com.tr/${cleanPdf}`
    const thumbUrl = cleanImg.startsWith('http') ? cleanImg : `https://www.gazetekadikoy.com.tr/${cleanImg}`

    const dateText = (dateM ? dateM[1].trim() : 'Güncel Sayı')
      .replace(/&#x131;/gi, 'ı')
      .replace(/&#305;/g, 'ı')
      .replace(/&#x130;/gi, 'İ')
      .replace(/&#304;/g, 'İ')
      .replace(/&nbsp;/g, ' ')
    const rawTitle = titleM ? titleM[1].trim() : 'Kadıköy'
    const issueTitle = rawTitle
      .replace(/&#x131;/gi, 'ı')
      .replace(/&#305;/g, 'ı')
      .replace(/&#x130;/gi, 'İ')
      .replace(/&#304;/g, 'İ')
    const displayDate = `${formatTurkishDate(dateText)} · ${issueTitle}`

    const idMatch = cleanPdf.match(/(\d+)\.pdf/i)
    const idSuffix = idMatch ? idMatch[1] : Date.now()

    return {
      id: `kadikoy_${idSuffix}`,
      name: 'Kadıköy',
      title: 'Gazete Kadıköy',
      date: displayDate,
      thumb: thumbUrl,
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] Kadikoy cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 7. Gazete Oksijen haftalık gazetesinin en güncel sayısını (PDF) çeker. */
async function fetchOksijen(env) {
  try {
    const listRes = await fetch('https://gazeteoksijen.com/api/newspapers?page=1', {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    })
    if (!listRes.ok) return null
    const listData = await listRes.json()
    const candidates = (listData?.data || [])
      .filter((x) => x.type === 'oksijen' && x.id)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    if (!candidates.length && listData?.data?.[0]?.id) candidates.push(listData.data[0])
    if (!candidates.length) return null

    const token =
      env?.OKSIJEN_TOKEN ||
      '0WvlG6dKFkiZqORAyJtrjLoqfkefuAudPjam1NgZBBNvA7nF3Q4N2XkWdUWKue2KBDLeeM9c0BoiyIIMghjOoYdzJ8RgYL47tEeU83y1XzYZXM41HUv7DuRM61kmphtCoWA8e299HYKGj64CtOKRZuQbLOgJEH2I0h4qUE8yVBL8mcvZAcIguca21JBiHfR36jEA8WNDtrQctimvJSJ8dKvpRcC2WIpfrFINSurkzyktMbnFBxlg54EN3sAs9MF'

    // Yayıncı bazen önce 1 sayfalık kapak/önizleme PDF'i yükleyip sonra tam sayıyla değiştiriyor.
    // Tam sayı ~40 MB; bu eşiğin altındaki dosya "eksik yükleme" sayılır ve bir önceki tam sayıya düşülür.
    const MIN_FULL_BYTES = 8 * 1024 * 1024
    let latest = candidates[0]
    let pdfUrl = ''
    let fallbackUrl = ''
    let fallbackItem = null
    if (token) {
      for (const cand of candidates.slice(0, 3)) {
        const detRes = await fetch(`https://gazeteoksijen.com/api/newspapers/${cand.id}`, {
          headers: {
            'User-Agent': UA,
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
            Referer: 'https://gazeteoksijen.com/e-gazete',
          },
        })
        if (!detRes.ok) continue
        const detData = await detRes.json()
        const url = detData?.data?.file || detData?.data?.optimized_file || ''
        if (!url) continue
        if (!fallbackUrl) {
          fallbackUrl = url
          fallbackItem = cand
        }
        let size = 0
        try {
          const head = await fetch(url, { method: 'HEAD', headers: { 'User-Agent': UA, Referer: 'https://gazeteoksijen.com/' } })
          size = Number(head.headers.get('content-length') || 0)
        } catch {}
        if (!size || size >= MIN_FULL_BYTES) {
          pdfUrl = url
          latest = cand
          break
        }
      }
      if (!pdfUrl && fallbackUrl) {
        pdfUrl = fallbackUrl
        latest = fallbackItem
      }
    }

    const dateMatch = latest.title?.match(/\(([^)]+)\)/)
    const dateText = dateMatch ? dateMatch[1].trim() : formatTurkishDate(latest.date)

    return {
      id: `oksijen_${latest.id}`,
      name: 'Oksijen',
      title: latest.title || 'Gazete Oksijen',
      date: dateText,
      thumb: latest.image,
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchOksijen hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 7b. BirGün gazetesinin en güncel tam sayısını (orijinal vektörel PDF) çeker. */
async function fetchBirgun() {
  try {
    const trNow = Date.now() + 3 * 3600 * 1000
    const makeCand = (off) => {
      const d = new Date(trNow + off * 86400000)
      const y = d.getUTCFullYear()
      const m = String(d.getUTCMonth() + 1).padStart(2, '0')
      const day = String(d.getUTCDate()).padStart(2, '0')
      return { ymd: `${y}${m}${day}`, isoDate: `${y}-${m}-${day}`, pdfUrl: `https://abone.birgun.net/storage/gazete/${y}${m}${day}.pdf` }
    }
    const probe = async (c) => {
      try {
        const r = await fetch(c.pdfUrl, { method: 'HEAD', headers: { 'User-Agent': UA } })
        const ct = (r.headers.get('content-type') || '').toLowerCase()
        if (r.ok && (ct.includes('pdf') || ct.includes('octet-stream'))) return c
      } catch {}
      return null
    }

    const firstPass = await Promise.all([probe(makeCand(1)), probe(makeCand(0))])
    let hit = firstPass.find(Boolean)
    if (!hit) {
      const secondPass = await Promise.all([probe(makeCand(-1)), probe(makeCand(-2))])
      hit = secondPass.find(Boolean)
    }
    if (!hit) return null

    const rawThumb = `https://static.birgun.net/resim/gazete/${hit.ymd}.jpg`
    let thumbUrl = rawThumb
    try {
      const tr = await fetch(rawThumb, { method: 'HEAD', headers: { 'User-Agent': UA } })
      if (!tr.ok) thumbUrl = ''
    } catch {}

    return {
      id: `birgun_${hit.isoDate}`,
      name: 'BirGün',
      title: 'BirGün',
      date: formatTurkishDate(hit.isoDate),
      thumb: thumbUrl,
      pdf: hit.pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchBirgun hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 8. Evrensel gazetesinin en güncel tam sayısını (orijinal şifresiz vektörel PDF) çeker. */
async function fetchEvrensel() {
  try {
    const trToday = getTurkeyDate(0)
    const todayYmd = `${trToday.y}${trToday.m}${trToday.d}`
    const todayFile = `EVR${todayYmd}.pdf`
    const [todayHead, res] = await Promise.all([
      fetch(`https://www.evrensel.net/abone/egazete/pdf/${todayFile}`, {
        method: 'HEAD',
        headers: { 'User-Agent': UA },
      }).catch(() => null),
      fetch(`https://app.evrensel.net/api_get_issues.php?_=${Date.now()}`, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
      }).catch(() => null),
    ])

    let latestFile = ''
    if (todayHead && todayHead.ok) {
      latestFile = todayFile
    } else if (res && res.ok) {
      const data = await res.json()
      const files = (Array.isArray(data) ? data : data?.issues || [])
        .map((x) => (typeof x === 'string' ? x : x.file || x.name || ''))
        .filter((x) => /EVR\d{8}\.pdf/i.test(x))
      if (files.length) {
        files.sort().reverse()
        latestFile = files[0]
      }
    }
    if (!latestFile) return null
    const m = latestFile.match(/EVR(\d{4})(\d{2})(\d{2})\.pdf/i)
    if (!m) return null
    const [, y, mo, d] = m
    const isoDate = `${y}-${mo}-${d}`
    const formattedDate = formatTurkishDate(isoDate)

    const pdfUrl = `https://www.evrensel.net/abone/egazete/pdf/${latestFile}`
    // Evrensel resmî CDN yüksek çözünürlüklü kapak görseli
    const thumbUrl = `https://www.evrensel.net/abone/egazete/pdf/${latestFile.replace(/\.pdf$/i, '')}.jpg`

    return {
      id: `evrensel_${isoDate}`,
      name: 'Evrensel',
      title: 'Evrensel',
      date: formattedDate,
      thumb: thumbUrl,
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchEvrensel hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 9. Olay gazetesinin en güncel sayısını (çoklu sayfa) çeker. */
async function fetchOlay() {
  try {
    const res = await fetch('https://e-gazete.olay.com.tr/olay-gazetesi', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const thumbs = [...html.matchAll(/uploads\/thumb\/4\/(\d{4})\/(\d{2})\/(\d{2})\/(\d+)_thumb\.jpg/gi)]
    if (thumbs.length === 0) return null

    const y = thumbs[0][1]
    const m = thumbs[0][2]
    const d = thumbs[0][3]
    const isoDate = `${y}-${m}-${d}`

    const largeMatch = html.match(/publish\/image\/([a-zA-Z0-9+/=_-]+)/i)
    const largeCover = largeMatch ? `https://e-gazete.olay.com.tr/publish/image/${largeMatch[1]}` : ''

    const pageNums = [...new Set(thumbs.map((t) => parseInt(t[4], 10)))].sort((a, b) => a - b)
    const pages = pageNums.map((pNum) => {
      const thumbUrl = `https://e-gazete.olay.com.tr/uploads/thumb/4/${y}/${m}/${d}/${pNum}_thumb.jpg`
      const pageImg = (pNum === 1 && largeCover) ? largeCover : thumbUrl
      return {
        page: pNum,
        img: pageImg,
        thumb: thumbUrl,
      }
    })

    return {
      id: `olay_${isoDate}`,
      name: 'Olay',
      title: 'Olay',
      date: formatTurkishDate(isoDate),
      thumb: largeCover || pages[0]?.thumb || '',
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchOlay hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 10. Dokuz Eylül gazetesinin en güncel sayısını (PDF) çeker. */
async function fetchDokuzEylul() {
  try {
    const listRes = await fetch('https://dokuzeylul.com/edergi', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!listRes.ok) return null
    const html = await listRes.text()

    // En güncel gazete bağlantısını bul: /edergi/7112026-gazete-9-eylul-manset
    const m = html.match(/href=["'](\/edergi\/(\d{1,2})(\d{2})(\d{4})-gazete-9-eylul[^"']*)["']/i)
    if (!m) return null

    const detailPath = m[1]
    const d = String(m[2]).padStart(2, '0')
    const mo = String(m[3]).padStart(2, '0')
    const yr = m[4]
    const isoDate = `${yr}-${mo}-${d}`
    const formattedDate = formatTurkishDate(isoDate)

    const detailRes = await fetch(`https://dokuzeylul.com${detailPath}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!detailRes.ok) return null
    const detailHtml = await detailRes.text()

    const pdfMatch = detailHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfMatch) return null

    const coverMatch =
      detailHtml.match(/https:\/\/dokuzeylulcom\.teimg\.com\/resize\/[^\s"']+\.jpg/i) ||
      detailHtml.match(/https?:\/\/[^"'\s<>]+\/uploads\/\d{4}\/\d{2}\/[^\s"']+-page-0001\.jpg/i)

    const thumbUrl = coverMatch
      ? coverMatch[0]
      : `https://dokuzeylulcom.teimg.com/resize/300x450/dokuzeylul-com/uploads/${yr}/${mo}/${d}${mo}${yr}-page-0001.jpg`

    return {
      id: `dokuzeylul_${isoDate}`,
      name: '9 Eylül',
      title: '9 Eylül',
      date: formattedDate,
      thumb: thumbUrl,
      pdf: pdfMatch[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchDokuzEylul hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 11. Tünaydın gazetesinin en güncel sayısını (çoklu sayfa) çeker. */
async function fetchTunaydin() {
  try {
    const listRes = await fetch('https://www.tunaydingazetesi.com/e-gazete/', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!listRes.ok) return null
    const html = await listRes.text()

    const matches = [...html.matchAll(/href=["'](\/gazete-sayfalari\/(\d+)\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})\/?)["']/gi)]
    if (!matches.length) return null

    // Tüm aday sayıları topla ve tarihe göre azalan sırala
    const candidates = []
    for (const m of matches) {
      const day = String(m[3]).padStart(2, '0')
      const month = TR_MONTHS_MAP[m[4].toLowerCase()] || '01'
      const year = m[5]
      const isoDate = `${year}-${month}-${day}`
      if (!candidates.some((c) => c.isoDate === isoDate)) {
        candidates.push({ day, month, year, isoDate, path: m[1] })
      }
    }
    candidates.sort((a, b) => b.isoDate.localeCompare(a.isoDate))

    // Kapağı (1-1.jpg) sunucuda gerçekten var olan (HTTP 200) en güncel sayıyı seç
    for (const cand of candidates.slice(0, 5)) {
      const testCover = `https://www.tunaydingazetesi.com/dosyalar/gorsel/${cand.year}/${cand.month}/${cand.day}/1-1.jpg`
      try {
        const headRes = await fetch(testCover, { method: 'HEAD', headers: { 'User-Agent': UA } })
        if (headRes.ok) {
          const pages = []
          for (let p = 1; p <= 12; p++) {
            const pageUrl = `https://www.tunaydingazetesi.com/dosyalar/gorsel/${cand.year}/${cand.month}/${cand.day}/${p}-1.jpg`
            pages.push({
              page: p,
              img: `/api/proxy-image?url=${encodeURIComponent(pageUrl)}`,
              thumb: `/api/proxy-image?url=${encodeURIComponent(pageUrl)}`,
            })
          }
          return {
            id: `tunaydin_${cand.isoDate}`,
            name: 'Tünaydın',
            title: 'Tünaydın',
            date: formatTurkishDate(cand.isoDate),
            thumb: pages[0]?.thumb || '',
            pdf: '',
            pageCount: pages.length,
            pages,
          }
        }
      } catch {}
    }
    return null
  } catch (err) {
    console.warn('[gazeteler] fetchTunaydin hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 12. Agos haftalık gazetesinin en güncel sayısını (gelecek tarihli/yarınki sayı dahil, dinamik çoklu sayfa PDF) çeker. */
export async function fetchAgos() {
  try {
    let detectedThumb = ''
    let detectedIssueNo = 0
    let viewerIsoDate = ''

    // 1. Agos e-gazete sayfasından güncel kapak ve viewer tarihini tara
    try {
      const res = await fetch('https://www.agos.com.tr/tr/e-gazete', {
        headers: { 'User-Agent': UA },
      })
      if (res.ok) {
        const html = await res.text()
        const allThumbs = [...html.matchAll(/https?:\/\/static\.agos\.com\.tr\/[^\s"'<>]+\/agos-sayfa-1-renkli[^\s"'<>]*\.jpg/gi)].map((m) => m[0])
        if (allThumbs.length) {
          detectedThumb = allThumbs[0]
          const numM = detectedThumb.match(/(\d{4})\.jpg/i)
          if (numM) detectedIssueNo = parseInt(numM[1], 10)
        }
        const vm = html.match(/viewer\.agos\.com\.tr\/agos-gazetesi-(\d{2})-(\d{2})-(\d{4})-(\d+)/i)
        if (vm) {
          viewerIsoDate = `${vm[3]}-${vm[2]}-${vm[1]}`
        }
      }
    } catch (scrapeErr) {
      console.warn('[gazeteler] Agos e-gazete scrape uyarisi:', scrapeErr?.message)
    }

    // 2. Bugün +3 gün ileriye kadar (Perşembe akşamı çıkan yarınki Cuma sayısı dahil)
    //    ve son 4 haftanın Cuma tarihlerini dinamik üretip en yeni hazır PDF klasörünü bul.
    const trNow = Date.now() + 3 * 3600 * 1000
    const candMap = new Map()
    const addDate = (ms) => {
      const d = new Date(ms)
      const y = String(d.getUTCFullYear())
      const m = String(d.getUTCMonth() + 1).padStart(2, '0')
      const day = String(d.getUTCDate()).padStart(2, '0')
      const iso = `${y}-${m}-${day}`
      if (!candMap.has(iso)) candMap.set(iso, { iso, y, m, d: day, folder: `${day}_${m}_${y}` })
    }

    // Önümüzdeki 3 gün içinde veya son 28 günde denk gelen tüm Cuma günleri (+ bugün/yarın güvenlik amaçlı)
    for (let off = 3; off >= -28; off--) {
      const ms = trNow + off * 86400000
      const dow = new Date(ms).getUTCDay() // 5 = Cuma
      if (dow === 5 || off === 1 || off === 0) {
        addDate(ms)
      }
    }
    if (viewerIsoDate) {
      const [vy, vm, vd] = viewerIsoDate.split('-')
      if (!candMap.has(viewerIsoDate)) {
        candMap.set(viewerIsoDate, { iso: viewerIsoDate, y: vy, m: vm, d: vd, folder: `${vd}_${vm}_${vy}` })
      }
    }

    const candidates = [...candMap.values()].sort((a, b) => b.iso.localeCompare(a.iso)).slice(0, 7)

    const checks = await Promise.all(
      candidates.map(async (c) => {
        const testUrl = `https://wikilalacom.blob.core.windows.net/bookpdf/Files/EXCEL/Agos_1996/${c.y}/${c.m}/${c.folder}/01.pdf`
        try {
          const r = await fetch(testUrl, { method: 'HEAD', headers: { 'User-Agent': UA } })
          if (r.ok) return c
        } catch {}
        return null
      }),
    )

    const hit = checks.find(Boolean)
    if (!hit) return FALLBACK_AGOS

    // Bilinen referans: 13 Kasım 2026 = 1575. Sayı (her Cuma +1)
    const anchorMs = Date.UTC(2026, 10, 13)
    const hitMs = Date.UTC(Number(hit.y), Number(hit.m) - 1, Number(hit.d))
    const calcIssueNo = 1575 + Math.round((hitMs - anchorMs) / (7 * 86400000))
    const activeIssueNo =
      detectedIssueNo && Math.abs(detectedIssueNo - calcIssueNo) <= 1 ? detectedIssueNo : calcIssueNo

    // Kapak görselini bul (önce siteden yakalanan sayı uyuyorsa, yoksa doğrudan tahmin URL'i)
    let activeThumb = detectedThumb
    if (!activeThumb || !activeThumb.includes(String(activeIssueNo))) {
      const guessed = `https://static.agos.com.tr/${hit.y}/${hit.m}/agos-sayfa-1-renkli-${activeIssueNo}.jpg`
      const ok = await fetch(guessed, { method: 'HEAD', headers: { 'User-Agent': UA } })
        .then((r) => r.ok)
        .catch(() => false)
      if (ok) activeThumb = guessed
    }
    if (!activeThumb) activeThumb = FALLBACK_AGOS.thumb

    const pages = Array.from({ length: 16 }, (_, i) => {
      const p = String(i + 1).padStart(2, '0')
      return {
        page: i + 1,
        img: `https://wikilalacom.blob.core.windows.net/bookpdf/Files/EXCEL/Agos_1996/${hit.y}/${hit.m}/${hit.folder}/${p}.pdf`,
        thumb: activeThumb,
      }
    })

    return {
      id: `agos_${activeIssueNo}`,
      name: 'Agos',
      title: `Agos Gazetesi · Sayı ${activeIssueNo}`,
      date: `${formatTurkishDate(hit.iso)} · ${activeIssueNo}. Sayı`,
      thumb: activeThumb,
      pdf: '',
      pageCount: 16,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchAgos hatasi:', String(err?.message ?? err).slice(0, 100))
    return FALLBACK_AGOS
  }
}

/** Yeni Alanya gazetesinin en güncel tam sayısını (öncelik /m/ flipbook, yedek /arsiv) çeker. */
export async function fetchYeniAlanya() {
  try {
    let mResult = null
    try {
      const mRes = await fetch('https://egazete.yenialanya.com/m/', {
        headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml' },
      })
      if (mRes.ok) {
        const mHtml = await mRes.text()
        const titleM = mHtml.match(/data-title=["'](\d{2})-(\d{2})-(\d{4})["']/i)
        const optM = mHtml.match(/window\.df_option_\d+\s*=\s*(\{"source":\[[^\]]+\][^}]*\})/i)
        if (optM) {
          const parsed = JSON.parse(optM[1])
          const sources = Array.isArray(parsed?.source) ? parsed.source.filter((s) => typeof s === 'string' && s.startsWith('http')) : []
          if (sources.length >= 2) {
            const isoDate = titleM
              ? `${titleM[3]}-${titleM[2]}-${titleM[1]}`
              : getTurkeyDate(0).iso
            const compactDate = isoDate.replace(/-/g, '')
            const pages = sources.map((rawUrl, i) => {
              const sep = rawUrl.includes('?') ? '&' : '?'
              const versioned = `${rawUrl}${sep}v=${compactDate}`
              return {
                page: i + 1,
                img: `/api/proxy-image?url=${encodeURIComponent(versioned)}`,
                thumb: `/api/proxy-image?url=${encodeURIComponent(versioned)}`,
              }
            })
            mResult = {
              isoDate,
              item: {
                id: `yenialanya_${compactDate}`,
                name: 'Yeni Alanya',
                title: 'Yeni Alanya Gazetesi',
                date: formatTurkishDate(isoDate),
                thumb: pages[0]?.thumb || '',
                pdf: '',
                pageCount: pages.length,
                pages,
              },
            }
          }
        }
      }
    } catch {
      // /m/ başarısız olursa /arsiv denenir
    }

    // /arsiv üzerinde daha yeni bir tarih varsa onu tercih et; yoksa /m/ sonucunu döndür
    for (let back = 0; back < 3; back++) {
      const dInfo = getTurkeyDate(-back)
      if (mResult && dInfo.iso <= mResult.isoDate) break

      const url = `https://egazete.yenialanya.com/arsiv?date=${dInfo.iso}`
      const res = await fetch(url, { headers: { 'User-Agent': UA } })
      if (!res.ok) continue
      const html = await res.text()
      if (!html || html.includes('henüz yüklenmemiş')) continue

      const matches = [...html.matchAll(/\/arsiv\/_gazete\/pages\/\d{8}\/jpg\/page\d+\.jpg/gi)].map((x) => x[0])
      const unique = [...new Set(matches)]
      if (unique.length < 2) continue

      unique.sort((a, b) => {
        const na = parseInt((a.match(/page(\d+)\.jpg/i) || [0, 0])[1], 10)
        const nb = parseInt((b.match(/page(\d+)\.jpg/i) || [0, 0])[1], 10)
        return na - nb
      })

      const pages = unique.map((relPath, i) => {
        const fullUrl = `https://egazete.yenialanya.com${relPath}`
        return {
          page: i + 1,
          img: `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`,
          thumb: `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`,
        }
      })

      const compactDate = dInfo.iso.replace(/-/g, '')
      return {
        id: `yenialanya_${compactDate}`,
        name: 'Yeni Alanya',
        title: 'Yeni Alanya Gazetesi',
        date: formatTurkishDate(dInfo.iso),
        thumb: pages[0]?.thumb || '',
        pdf: '',
        pageCount: pages.length,
        pages,
      }
    }

    if (mResult) return mResult.item
    return null
  } catch (err) {
    console.warn('[gazeteler] fetchYeniAlanya hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 13. Yankı gazetesinin en güncel sayısını (çoklu sayfa) çeker. */
export async function fetchYanki() {
  try {
    // yankigazetesi.com WAF'ı Chrome/126 User-Agent'a 403 döndüğü için sade Mozilla/5.0 kullanılır
    const yankiHeaders = { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html,application/xhtml+xml' }
    const res = await fetch('https://www.yankigazetesi.com/gazete-arsiv', {
      headers: yankiHeaders,
    })
    if (!res.ok) {
      console.warn('[gazeteler] fetchYanki list status:', res.status)
      return null
    }
    const html = await res.text()

    const allMatches = [...html.matchAll(/href=["'](https?:\/\/www\.yankigazetesi\.com)?(\/gazete-arsiv\/(\d{1,2})(\d{2})(\d{4})\/(\d+))["']/gi)]
    if (allMatches.length === 0) return null

    let best = null
    for (const m of allMatches) {
      const d = String(m[3]).padStart(2, '0')
      const mo = String(m[4]).padStart(2, '0')
      const yr = m[5]
      const isoDate = `${yr}-${mo}-${d}`
      const idNum = parseInt(m[6], 10) || 0
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && idNum > best.idNum)) {
        best = { detailPath: m[2], isoDate, idNum }
      }
    }
    if (!best) return null

    const { detailPath, isoDate } = best
    const detailUrl = `https://www.yankigazetesi.com${detailPath}`
    const dRes = await fetch(detailUrl, { headers: yankiHeaders })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pageNums = [...dHtml.matchAll(/sayfa=(\d+)/gi)].map((x) => parseInt(x[1], 10))
    const maxPage = pageNums.length > 0 ? Math.max(...pageNums) : 1

    function extractImg(pageHtml) {
      const match =
        pageHtml.match(/id=["']gazeteResim["'][^>]*src=["']([^"']+)["']/i) ||
        pageHtml.match(/src=["']([^"']+)["'][^>]*id=["']gazeteResim["']/i)
      return match ? match[1] : null
    }

    const rawPages = []
    const p1Img = extractImg(dHtml)
    if (p1Img) rawPages.push({ page: 1, img: p1Img })

    if (maxPage > 1) {
      const restPromises = []
      for (let p = 2; p <= maxPage; p++) {
        restPromises.push(
          fetch(`${detailUrl}?sayfa=${p}`, { headers: yankiHeaders })
            .then(async (pRes) => {
              if (!pRes.ok) return null
              const pHtml = await pRes.text()
              const img = extractImg(pHtml)
              return img ? { page: p, img } : null
            })
            .catch((err) => {
              console.warn(`[gazeteler] Yanki sayfa ${p} alinamadi:`, err?.message)
              return null
            }),
        )
      }
      const rest = await Promise.all(restPromises)
      for (const r of rest) {
        if (r) rawPages.push(r)
      }
      rawPages.sort((a, b) => a.page - b.page)
    }

    const pages = rawPages.map((p) => ({
      page: p.page,
      img: `/api/proxy-image?url=${encodeURIComponent(p.img)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(p.img)}`,
    }))

    return {
      id: `yanki_${isoDate}`,
      name: 'Yankı',
      title: 'Yankı',
      date: formatTurkishDate(isoDate),
      thumb: pages[0]?.thumb || '',
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchYanki hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 14. Ankara Ulus gazetesinin en güncel sayısını çeker. */
export async function fetchAnkaraUlus() {
  try {
    const res = await fetch('https://ankaraulusgazetesi.com.tr/egazete', {
      headers: { 'User-Agent': UA },
    })
    if (!res.ok) return null
    const html = await res.text()
    const m = html.match(/href=["'](?:https?:\/\/ankaraulusgazetesi\.com\.tr)?\/egazete\/ankara-ulus-gazetesi\/(\d{2})(\d{2})(\d{4})-(\d+)\.htm["']/i)
    if (!m) return null
    const [, d, mo, y, issueId] = m
    const isoDate = `${y}-${mo}-${d}`

    // Ankara Ulus daima 8 sayfadır
    const pages = Array.from({ length: 8 }, (_, i) => {
      const p = i + 1
      const imgUrl = `https://cdn.ankaraulusgazetesi.com.tr/gazette/${issueId}/${p}.jpg`
      return {
        page: p,
        img: `/api/proxy-image?url=${encodeURIComponent(imgUrl)}`,
        thumb: `/api/proxy-image?url=${encodeURIComponent(imgUrl)}`,
      }
    })

    return {
      id: `ankara_ulus_${issueId}`,
      name: 'Ankara Ulus',
      title: 'Ankara Ulus Gazetesi',
      date: formatTurkishDate(isoDate),
      thumb: pages[0]?.thumb || '',
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchAnkaraUlus hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 15. İstanbul gazetesinin en güncel sayısını çeker. */
export async function fetchIstanbulGazetesi() {
  try {
    const res = await fetch('https://istanbulegazete.com/', { headers: { 'User-Agent': UA } })
    if (!res.ok) return null
    const html = await res.text()
    const issueMatch = html.match(/href=["'](https?:\/\/istanbulegazete\.com\/e-gazete\/[a-z0-9\-]+)[\/"']/i)
    if (!issueMatch) return null
    const issueUrl = issueMatch[1].endsWith('/') ? issueMatch[1] : issueMatch[1] + '/'

    const dRes = await fetch(issueUrl, { headers: { 'User-Agent': UA } })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const dateMatch = issueUrl.match(/(\d{2})-(\d{2})-(\d{4})/)
    const isoDate = dateMatch ? `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}` : ''

    const pdfMatch = dHtml.match(/href=["'](https?:\/\/istanbulegazete\.com\/\?egazete_pdf_proxy=\d+)["']/i) ||
                     dHtml.match(/href=["'](\/\?egazete_pdf_proxy=\d+)["']/i)
    const pdfUrl = pdfMatch ? (pdfMatch[1].startsWith('http') ? pdfMatch[1] : `https://istanbulegazete.com${pdfMatch[1]}`) : ''

    let pages = []
    const m = dHtml.match(/data-pdf-items='([^']+)'/i) || dHtml.match(/data-pdf-items="([^"]+)"/i)
    if (m) {
      try {
        const decoded = m[1].replace(/&quot;/g, '"')
        const items = JSON.parse(decoded)
        if (Array.isArray(items)) {
          pages = items.map((it, idx) => {
            const highImg = it.img || it.url || it.original_url || ''
            return {
              page: idx + 1,
              img: `/api/proxy-image?url=${encodeURIComponent(highImg)}`,
              thumb: `/api/proxy-image?url=${encodeURIComponent(highImg)}`,
            }
          }).filter((p) => p.img)
        }
      } catch (e) {
        console.warn('[gazeteler] istanbul json parse hatasi:', e.message)
      }
    }

    if (pages.length === 0) {
      const imgMatches = [...dHtml.matchAll(/https?:\/\/istanbulegazete\.com\/wp-content\/uploads\/[^\s"']+(?:SAYFA|\d+)[^\s"']*\.jpg/gi)].map((x) => x[0])
      const unique = [...new Set(imgMatches)]
      pages = unique.map((u, i) => ({
        page: i + 1,
        img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
        thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      }))
    }

    if (pages.length === 0 && !pdfUrl) return null

    return {
      id: `istanbul_gazetesi_${isoDate || Date.now()}`,
      name: 'İstanbul',
      title: 'İstanbul Gazetesi',
      date: formatTurkishDate(isoDate),
      thumb: pages[0]?.thumb || '',
      pdf: pdfUrl,
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchIstanbulGazetesi hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 16. Güney gazetesinin en güncel sayısını çeker. */
export async function fetchGuney() {
  try {
    const res = await fetch('https://www.guneygazetesi.com/guneygazete.asp', { headers: { 'User-Agent': UA } })
    if (!res.ok) return null
    const html = await res.text()
    const optMatch = html.match(/<select[^>]+name=["']gazetesec["'][^>]*>[\s\S]*?<option[^>]+value=["'](\d+)["'][^>]*>([\s\S]*?)<\/option>/i)
    if (!optMatch) return null
    const issueId = optMatch[1]
    const rawDateText = optMatch[2].trim()

    let dateStr = formatTurkishDate(rawDateText)
    const today = getTurkeyDate(0)
    const issueDateParts = rawDateText.match(/(\d{4})-(\d{1,2})-(\d{1,2})/)
    if (issueDateParts) {
      const issueIso = `${issueDateParts[1]}-${String(issueDateParts[2]).padStart(2, '0')}-${String(issueDateParts[3]).padStart(2, '0')}`
      if (today.iso > issueIso && (new Date(today.iso) - new Date(issueIso)) <= 86400000) {
        dateStr = formatTurkishDate(today.iso)
      }
    }

    // Güney gazetesinin 8 sayfasını on-demand proxy üzerinden sun
    const pages = Array.from({ length: 8 }, (_, i) => {
      const p = i + 1
      const proxyUrl = `/api/guney-page?issueId=${issueId}&page=${p}`
      return {
        page: p,
        img: proxyUrl,
        thumb: proxyUrl,
      }
    })

    return {
      id: `guney_${issueId}`,
      name: 'Güney',
      title: 'Güney Gazetesi',
      date: dateStr,
      thumb: pages[0]?.thumb || '',
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchGuney hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 17. Hürses gazetesinin en güncel sayısını çeker. */
export async function fetchHurses() {
  try {
    const hursesHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'tr-TR,tr;q=0.9,en;q=0.8',
      Referer: 'https://www.haberantalya.com/',
    }
    const res = await fetch('https://www.haberantalya.com/gazete-arsivi', { headers: hursesHeaders })
    if (!res.ok) return null
    const html = await res.text()
    const issueMatches = [...html.matchAll(/href=["'](https?:\/\/www\.haberantalya\.com)?(\/gazete-arsiv\/[^"']+)["']/gi)]
    if (issueMatches.length === 0) return null

    let best = null
    for (const m of issueMatches) {
      const path = m[2]
      const dm = path.match(/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})/i)
      const idNum = parseInt(path.split('/').pop() || '0', 10) || 0
      let isoDate = '0000-00-00'
      if (dm) {
        const day = String(dm[1]).padStart(2, '0')
        const mo = TR_MONTHS_MAP[dm[2].toLowerCase()] || '01'
        isoDate = `${dm[3]}-${mo}-${day}`
      }
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && idNum > best.idNum)) {
        best = { path, isoDate, idNum }
      }
    }
    if (!best) return null

    const detailUrl = best.path.startsWith('http') ? best.path : `https://www.haberantalya.com${best.path}`
    const dRes = await fetch(detailUrl, { headers: hursesHeaders })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const formattedDate = best.isoDate !== '0000-00-00' ? formatTurkishDate(best.isoDate) : 'Bugün'

    const webpMatches = [...dHtml.matchAll(/https:\/\/images\.haberantalya\.com\/arsivgaleri\/\d{4}\/\d{2}\/hurses-[^\s"']+\.(?:webp|jpe?g|png)/gi)].map((x) => x[0])
    const unique = [...new Set(webpMatches)]
    unique.sort((a, b) => {
      const ma = a.match(/hurses-(\d+)/i)
      const mb = b.match(/hurses-(\d+)/i)
      const na = ma ? parseInt(ma[1], 10) : 0
      const nb = mb ? parseInt(mb[1], 10) : 0
      return na - nb
    })

    const pages = unique.map((u, i) => ({
      page: i + 1,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    }))

    if (pages.length === 0) return null

    return {
      id: `hurses_${detailUrl.split('/').pop()}`,
      name: 'Hürses',
      title: 'Hürses Gazetesi',
      date: formattedDate,
      thumb: pages[0]?.thumb || '',
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchHurses hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 18. Yozgat Çamlık gazetesinin en güncel tam sayısını (orijinal PDF + kapak) çeker. */
export async function fetchYozgatCamlik() {
  try {
    const res = await fetch('https://www.yozgatcamlik.com/egazete/yozgat-camlik-gazetesi-1.htm', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'tr-TR,tr;q=0.9',
      },
    })
    if (!res.ok) {
      console.warn('[gazeteler] fetchYozgatCamlik list status:', res.status)
      return null
    }
    const html = await res.text()

    const matches = [...html.matchAll(/href=["']([^"']*yozgat-camlik-gazetesi-(\d{2})(\d{2})(\d{4})-(\d+)\.htm)["']/gi)]
    if (matches.length === 0) return null

    let best = null
    for (const m of matches) {
      const isoDate = `${m[4]}-${m[3]}-${m[2]}`
      const idNum = parseInt(m[5], 10) || 0
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && idNum > best.idNum)) {
        best = { href: m[1], isoDate, idNum, idStr: m[5] }
      }
    }
    if (!best) return null

    const detailUrl = best.href.startsWith('http') ? best.href : `https://www.yozgatcamlik.com${best.href}`
    const dRes = await fetch(detailUrl, { headers: { 'User-Agent': UA } })
    let pdfUrl = `https://www.yozgatcamlik.com/d/gazette/${best.idStr}/${best.idStr}.pdf`
    let rawThumb = `https://www.yozgatcamlik.com/d/gazette/${best.idStr}/1.jpg`
    if (dRes.ok) {
      const dHtml = await dRes.text()
      const pdfM = dHtml.match(/https?:\/\/www\.yozgatcamlik\.com\/d\/gazette\/\d+\/\d+\.pdf/i)
      const imgM = dHtml.match(/https?:\/\/www\.yozgatcamlik\.com\/d\/gazette\/\d+\/1\.jpg/i)
      if (pdfM) pdfUrl = pdfM[0]
      if (imgM) rawThumb = imgM[0]
    }

    const compactDate = best.isoDate.replace(/-/g, '')
    return {
      id: `yozgatcamlik_${compactDate}`,
      name: 'Yozgat Çamlık',
      title: 'Yozgat Çamlık Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: `/api/proxy-image?url=${encodeURIComponent(rawThumb)}`,
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchYozgatCamlik hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 19. Ege Telgraf gazetesinin en güncel tam sayısını (PDF + kapak) çeker. */
export async function fetchEgeTelgraf() {
  try {
    const res = await fetch('https://egetelgraf.com/edergi/kategori/genel', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const cardRe = /<a[^>]+href=["'](\/edergi\/(\d{2})(\d{2})(\d{4}))["'][^>]*>[\s\S]{0,500}?<img[^>]+src=["']([^"']+)["']/gi
    let best = null
    let m
    while ((m = cardRe.exec(html)) !== null) {
      const isoDate = `${m[4]}-${m[3]}-${m[2]}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], isoDate, thumb: m[5] }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://egetelgraf.com${best.href}`, { headers: { 'User-Agent': UA } })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()
    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    return {
      id: `egetelgraf_${best.isoDate.replace(/-/g, '')}`,
      name: 'Ege Telgraf',
      title: 'Ege Telgraf',
      date: formatTurkishDate(best.isoDate),
      thumb: `/api/proxy-image?url=${encodeURIComponent(best.thumb)}`,
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchEgeTelgraf hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 20. Hudut gazetesinin en güncel sayısını (çoklu yüksek çözünürlüklü sayfa) çeker. */
export async function fetchHudut() {
  try {
    const res = await fetch('https://hudutgazetesi.com/kategori/e-gazete/', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](https:\/\/hudutgazetesi\.com\/e-gazete\/(\d{1,2})-([a-z]+)-(\d{4})-[^"']*\/)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const day = String(parseInt(m[2], 10)).padStart(2, '0')
      const monthWord = m[3].toLowerCase()
      const monthNum = TR_MONTHS_MAP[monthWord]
      if (!monthNum) continue
      const isoDate = `${m[4]}-${monthNum}-${day}`
      if (!best || isoDate > best.isoDate) {
        best = { url: m[1], isoDate, dayNum: parseInt(m[2], 10), monthWord, year: m[4] }
      }
    }
    if (!best) return null

    const dRes = await fetch(best.url, { headers: { 'User-Agent': UA } })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pageRe = new RegExp(
      `https:\\/\\/hudutgazetesi\\.com\\/wp-content\\/uploads\\/[^"'\\s<>]*?\\b0?${best.dayNum}-${best.monthWord}-${best.year}-(\\d+)(?:-(\\d+)x(\\d+))?\\.(jpg|jpeg|png|webp)`,
      'gi',
    )
    const byPage = new Map()
    let pm
    while ((pm = pageRe.exec(dHtml)) !== null) {
      const pNum = parseInt(pm[1], 10)
      const w = pm[2] ? parseInt(pm[2], 10) : 99999 // Boyut eki olmayan orijinal tam çözünürlük en öncelikli
      if (w < 600) continue
      const prev = byPage.get(pNum)
      if (!prev || w > prev.w) {
        byPage.set(pNum, { page: pNum, w, url: pm[0] })
      }
    }
    if (byPage.size === 0) return null

    const sorted = [...byPage.values()].sort((a, b) => a.page - b.page)
    const pages = sorted.map((p) => ({
      page: p.page,
      img: `/api/proxy-image?url=${encodeURIComponent(p.url)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(p.url)}`,
    }))

    return {
      id: `hudut_${best.isoDate.replace(/-/g, '')}`,
      name: 'Hudut',
      title: 'Hudut Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchHudut hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 21. Edirne Yenigün gazetesinin en güncel tam sayısını (PDF + Edirne Kültür kapak) çeker. */
export async function fetchEdirneYenigun() {
  try {
    const res = await fetch('https://edirneyenigun.com/e-gazete/', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](https:\/\/edirneyenigun\.com\/e-gazete\/(\d{1,2})-([a-z]+)-(\d{4})[^"']*\/)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const day = String(parseInt(m[2], 10)).padStart(2, '0')
      const monthNum = TR_MONTHS_MAP[m[3].toLowerCase()]
      if (!monthNum) continue
      const isoDate = `${m[4]}-${monthNum}-${day}`
      if (!best || isoDate > best.isoDate) {
        best = { url: m[1], isoDate }
      }
    }
    if (!best) return null

    const [dRes, kRes] = await Promise.all([
      fetch(best.url, { headers: { 'User-Agent': UA } }).catch(() => null),
      fetch('https://edirnekultur.com/detay/yenigun-gazetesi-295', { headers: { 'User-Agent': UA } }).catch(() => null),
    ])
    if (!dRes || !dRes.ok) return null
    const dHtml = await dRes.text()
    const pdfM = dHtml.match(/https?:\/\/edirneyenigun\.com\/wp-content\/uploads\/[^"'\s<>]+\.pdf/i)
      || dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    let rawThumb = ''
    if (kRes && kRes.ok) {
      const kHtml = await kRes.text()
      const twM = kHtml.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i)
        || kHtml.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
      if (twM) {
        rawThumb = twM[1].replace(/([^:]\/)\/+/g, '$1')
      } else {
        const dosyaM = kHtml.match(/(?:https?:\/\/edirnekultur\.com\/+)?\/?dosyalar\/+[^"'\s<>]+\.(?:jpe?g|png|webp)/i)
        if (dosyaM) {
          const clean = dosyaM[0].replace(/^https?:\/\/edirnekultur\.com/i, '').replace(/^\/+/, '')
          rawThumb = `https://edirnekultur.com/${clean}`
        }
      }
    }
    if (!rawThumb) {
      const fbImg = dHtml.match(/https?:\/\/edirneyenigun\.com\/wp-content\/uploads\/[^"'\s<>]*egazete-gorseli[^"'\s<>]*\.(?:jpe?g|png|webp)/i)
      if (fbImg) rawThumb = fbImg[0]
    }

    return {
      id: `edirneyenigun_${best.isoDate.replace(/-/g, '')}`,
      name: 'Edirne Yenigün',
      title: 'Edirne Yenigün',
      date: formatTurkishDate(best.isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchEdirneYenigun hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 22. Konya Yenigün gazetesinin en güncel sayısını (PDF + kapak) çeker. */
export async function fetchKonyaYenigun() {
  try {
    const res = await fetch('https://www.konyayenigun.com/egazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const cardRe = /<a[^>]+href=["'](\/egazete\/konya-yenigun-gazetesi-[^"']+)["'][\s\S]{0,500}?<img[^>]+src=["']([^"']+)["'][\s\S]{0,400}?(\d{2})\.(\d{2})\.(\d{4})/gi
    let best = null
    let m
    while ((m = cardRe.exec(html)) !== null) {
      const isoDate = `${m[5]}-${m[4]}-${m[3]}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], thumb: m[2], isoDate }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.konyayenigun.com${best.href}`, { headers: { 'User-Agent': UA } })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()
    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    return {
      id: `konyayenigun_${best.isoDate.replace(/-/g, '')}`,
      name: 'Konya Yenigün',
      title: 'Konya Yenigün',
      date: formatTurkishDate(best.isoDate),
      thumb: `/api/proxy-image?url=${encodeURIComponent(best.thumb)}`,
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchKonyaYenigun hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 23. Şok gazetesinin en güncel tam sayısını (PDF + kapak) çeker. */
export async function fetchSok() {
  try {
    const res = await fetch('https://www.sokgazetesi.com.tr/edergi', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.sokgazetesi\.com\.tr)?(\/edergi\/gazete-sok-(\d{2})(\d{2})(\d{4})[^"']*)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const isoDate = `${m[4]}-${m[3]}-${m[2]}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], isoDate, ddmmyyyy: `${m[2]}${m[3]}${m[4]}` }
      }
    }
    if (!best) return null

    const imgRe = new RegExp(`https?:\\/\\/i\\.sokgazetesi\\.com\\.tr[^"'\\s<>]*gazete-sok-${best.ddmmyyyy}[^"'\\s<>]*\\.(?:jpg|jpeg|png|webp)`, 'i')
    const listImg = html.match(imgRe)?.[0] || ''

    const dRes = await fetch(`https://www.sokgazetesi.com.tr${best.href}`, { headers: { 'User-Agent': UA } })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()
    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    const rawThumb = listImg || dHtml.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || ''
    return {
      id: `sok_${best.isoDate.replace(/-/g, '')}`,
      name: 'Şok',
      title: 'Şok Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchSok hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 24. İstiklal gazetesinin en güncel tam sayısını (PDF + kapak) çeker. */
export async function fetchIstiklal() {
  try {
    const res = await fetch('https://www.istiklal.com.tr/egazete/istiklal-gazetesi-1.htm', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.istiklal\.com\.tr)?(\/egazete\/istiklal-gazetesi\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})-[^"']*-(\d+)\.htm)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const day = String(m[2]).padStart(2, '0')
      const month = TR_MONTHS_MAP[m[3].toLowerCase()]
      if (!month) continue
      const isoDate = `${m[4]}-${month}-${day}`
      const idNum = parseInt(m[5], 10) || 0
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && idNum > best.idNum)) {
        best = { href: m[1], isoDate, idStr: m[5], idNum }
      }
    }
    if (!best) return null

    let pdfUrl = `https://cdn.istiklal.com.tr/gazette/${best.idStr}/${best.idStr}.pdf`
    let rawThumb = `https://cdn.istiklal.com.tr/gazette/${best.idStr}/1.jpg`
    const dRes = await fetch(`https://www.istiklal.com.tr${best.href}`, { headers: { 'User-Agent': UA } }).catch(() => null)
    if (dRes && dRes.ok) {
      const dHtml = await dRes.text()
      const pdfM = dHtml.match(/https?:\/\/cdn\.istiklal\.com\.tr\/gazette\/\d+\/\d+\.pdf/i)
      const imgM = dHtml.match(/https?:\/\/cdn\.istiklal\.com\.tr\/gazette\/\d+\/1\.jpg/i)
      if (pdfM) pdfUrl = pdfM[0]
      if (imgM) rawThumb = imgM[0]
    }

    return {
      id: `istiklal_${best.idStr}`,
      name: 'İstiklal',
      title: 'İstiklal Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: `/api/proxy-image?url=${encodeURIComponent(rawThumb)}`,
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchIstiklal hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 25. Damga gazetesinin en güncel tam sayısını (PDF + kapak) çeker. */
export async function fetchDamga() {
  try {
    const res = await fetch('https://www.damgagazetesi.com/e-gazeteler', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](https?:\/\/www\.damgagazetesi\.com\/e-gazete\/(\d+)\/([^"']+))["'][\s\S]{0,600}?<img[^>]+src=["']([^"']+\/uploads\/enews\/[^"']+)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const idNum = parseInt(m[2], 10) || 0
      if (!best || idNum > best.idNum) {
        best = { url: m[1], idNum, slug: m[3], thumb: m[4] }
      }
    }
    if (!best) return null

    const dRes = await fetch(best.url, { headers: { 'User-Agent': UA } })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()
    const pdfM = dHtml.match(/https?:\/\/www\.damgagazetesi\.com\/uploads\/[^"'\s<>]+\.pdf/i)
      || dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    const trDate = getTurkeyDate(0)
    let isoDate = trDate.iso
    const dm = best.slug.match(/(\d{1,2})-([a-zçğıöşü]+)/i)
    if (dm && TR_MONTHS_MAP[dm[2].toLowerCase()]) {
      const mo = TR_MONTHS_MAP[dm[2].toLowerCase()]
      const dy = String(dm[1]).padStart(2, '0')
      const yr = Number(mo) > Number(trDate.m) + 1 ? trDate.y - 1 : trDate.y
      isoDate = `${yr}-${mo}-${dy}`
    }

    return {
      id: `damga_${best.idNum}`,
      name: 'Damga',
      title: 'Damga Gazetesi',
      date: formatTurkishDate(isoDate),
      thumb: `/api/proxy-image?url=${encodeURIComponent(best.thumb)}`,
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchDamga hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 26. 5 Ocak (Adana) gazetesinin en güncel tam sayısını (PDF + kapak) çeker. */
export async function fetch5Ocak() {
  try {
    const res = await fetch('https://www.5ocakgazetesi.com/edergi', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.5ocakgazetesi\.com)?(\/edergi\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})[^"']*)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const day = String(parseInt(m[2], 10)).padStart(2, '0')
      const month = TR_MONTHS_MAP[m[3].toLowerCase()]
      if (!month) continue
      const isoDate = `${m[4]}-${month}-${day}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], isoDate }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.5ocakgazetesi.com${best.href}`, { headers: { 'User-Agent': UA } })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()
    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    const imgMatch =
      dHtml.match(/https?:\/\/5ocakgazetesicom\.teimg\.com\/(?:resize\/\d+x\d+\/)?5ocakgazetesi-com\/uploads\/[^"'\s<>]*egazete[^"'\s<>]*\.(?:jpg|jpeg|png|webp)/i) ||
      html.match(/https?:\/\/5ocakgazetesicom\.teimg\.com\/(?:resize\/\d+x\d+\/)?5ocakgazetesi-com\/uploads\/[^"'\s<>]*egazete[^"'\s<>]*\.(?:jpg|jpeg|png|webp)/i)
    const rawThumb = imgMatch ? imgMatch[0].replace(/\/resize\/\d+x\d+\//, '/') : ''

    return {
      id: `5ocak_${best.isoDate.replace(/-/g, '')}`,
      name: '5 Ocak',
      title: '5 Ocak Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetch5Ocak hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 27. Antalya Ekspres gazetesinin en güncel tam sayısını (PDF + kapak) çeker. */
export async function fetchAntalyaEkspres() {
  try {
    const res = await fetch('https://www.antalyaekspres.com.tr/egazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.antalyaekspres\.com\.tr)?(\/egazete\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})[^"']*)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const day = String(parseInt(m[2], 10)).padStart(2, '0')
      const month = TR_MONTHS_MAP[m[3].toLowerCase()]
      if (!month) continue
      const isoDate = `${m[4]}-${month}-${day}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], isoDate }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.antalyaekspres.com.tr${best.href}`, { headers: { 'User-Agent': UA } })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()
    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    const issueYear = best.isoDate.slice(0, 4)
    const cardEscaped = best.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const cardImg = html.match(new RegExp(`href=["'](?:https?:\\/\\/www\\.antalyaekspres\\.com\\.tr)?${cardEscaped}["'][\\s\\S]{0,600}?<img[^>]+src=["']([^"']+\\/uploads\\/${issueYear}\\/[^"']+)["']`, 'i'))?.[1] || ''
    const detailImg = dHtml.match(new RegExp(`https?:\\/\\/antalyaeksprescomtr\\.teimg\\.com\\/(?:resize\\/\\d+x\\d+\\/)?antalyaekspres-com-tr\\/uploads\\/${issueYear}\\/[^"'\\s<>]+\\.(?:jpg|jpeg|png|webp)`, 'i'))?.[0] || ''
    const chosenImg = detailImg || cardImg
    const rawThumb = chosenImg ? chosenImg.replace(/\/resize\/\d+x\d+\//, '/') : ''

    return {
      id: `antalyaekspres_${best.isoDate.replace(/-/g, '')}`,
      name: 'Antalya Ekspres',
      title: 'Antalya Ekspres',
      date: formatTurkishDate(best.isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchAntalyaEkspres hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 28. Körfez Star gazetesinin en güncel sayısını (çoklu yüksek çözünürlüklü sayfa) çeker. */
export async function fetchKorfezStar() {
  try {
    const res = await fetch('https://korfezstar.com/altkategori-gazetemiz-5', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/korfezstar\.com\/)?(fotograflar-(\d{2})(\d{2})(\d{4})-tarihli-gazetemiz-(\d+)-0)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const isoDate = `${m[4]}-${m[3]}-${m[2]}`
      const idNum = parseInt(m[5], 10) || 0
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && idNum > best.idNum)) {
        best = { href: m[1], isoDate, idNum }
      }
    }
    if (!best) return null

    const pages = []
    const seen = new Set()
    let curHref = best.href
    for (let p = 1; p <= 16 && curHref && !seen.has(curHref); p++) {
      seen.add(curHref)
      const pRes = await fetch(`https://korfezstar.com/${curHref}`, { headers: { 'User-Agent': UA } })
      if (!pRes.ok) break
      const pHtml = await pRes.text()
      const imgM = pHtml.match(/width=auto&height=auto&cropratio=auto:auto&image=\/\/(uploads\/[^"'&]+)/i)
      if (!imgM) break
      const fullImg = `https://korfezstar.com/${imgM[1]}`
      pages.push({
        page: p,
        img: `/api/proxy-image?url=${encodeURIComponent(fullImg)}`,
        thumb: `/api/proxy-image?url=${encodeURIComponent(fullImg)}`,
      })
      const nextM = pHtml.match(/<a\s+href=["'](fotograf-[^"']+)["']>\s*<img\s+src=["']image\.php/i)
      const nextHref = nextM?.[1] || ''
      if (!nextHref || /-1-0$/.test(nextHref)) break
      curHref = nextHref
    }
    if (pages.length === 0) return null

    return {
      id: `korfezstar_${best.isoDate.replace(/-/g, '')}`,
      name: 'Körfez Star',
      title: 'Körfez Star Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchKorfezStar hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 29. Telgraf (Gaziantep) gazetesinin en güncel sayısını (çoklu sayfa görsel) çeker. */
export async function fetchTelgraf() {
  const parsePages = (html) => {
    const pages = []
    const seen = new Set()
    let isoDate = ''
    const re = /<a[^>]+href=["'](https:\/\/static\.daktilo\.com\/sites\/1168\/uploads\/(\d{4})\/(\d{2})\/(\d{2})\/(?!large\/)[^"']+\.(?:jpe?g|png|webp))["'][^>]*>\s*<img[^>]+src=["']([^"']+)["']/gi
    let m
    while ((m = re.exec(html)) !== null) {
      const fullUrl = m[1]
      if (seen.has(fullUrl)) continue
      seen.add(fullUrl)
      if (!isoDate) isoDate = `${m[2]}-${m[3]}-${m[4]}`
      const thumbUrl = m[5] || fullUrl
      pages.push({
        page: pages.length + 1,
        img: `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`,
        thumb: `/api/proxy-image?url=${encodeURIComponent(thumbUrl)}`,
      })
    }
    return { isoDate, pages }
  }

  try {
    const candidates = ['https://telgraf.net/arsiv']
    for (let d = 0; d >= -2; d--) {
      candidates.push(`https://telgraf.net/arsiv/${getTurkeyDate(d).iso}`)
    }

    let best = null
    for (const url of candidates) {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html' } }).catch(() => null)
      if (!r || !r.ok) continue
      const html = await r.text()
      const parsed = parsePages(html)
      if (parsed.pages.length >= 2 && parsed.isoDate) {
        best = parsed
        break
      }
    }
    if (!best) return null

    return {
      id: `telgraf_${best.isoDate.replace(/-/g, '')}`,
      name: 'Telgraf',
      title: 'Telgraf Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: best.pages[0].thumb,
      pdf: '',
      pageCount: best.pages.length,
      pages: best.pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchTelgraf hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 30. Kesin Karar (Çorum) gazetesinin en güncel tam sayısını (PDF + çerçevesiz kırpılmış kapak) çeker. */
export async function fetchKesinKarar() {
  try {
    const res = await fetch('https://www.kesinkarar.com/e-gazeteler', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.kesinkarar\.com)?(\/e-gazete\/(\d+)\/(\d{2})(\d{2})(\d{4}))["'][\s\S]{0,600}?<img[^>]+src=["']([^"']+\/uploads\/enews\/[^"']+)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const isoDate = `${m[5]}-${m[4]}-${m[3]}`
      const idNum = parseInt(m[2], 10) || 0
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && idNum > best.idNum)) {
        best = { href: m[1], isoDate, idNum, thumb: m[6] }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.kesinkarar.com${best.href}`, { headers: { 'User-Agent': UA } })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()
    const pdfM = dHtml.match(/https?:\/\/(?:www\.)?kesinkarar\.com\/uploads\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    let rawThumb = best.thumb.replace(/\/cropImages\/[^/]+\//, '/')
    if (rawThumb.startsWith('/')) rawThumb = `https://www.kesinkarar.com${rawThumb}`

    return {
      id: `kesinkarar_${best.idNum}`,
      name: 'Kesin Karar',
      title: 'Kesin Karar Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: `/api/proxy-image?url=${encodeURIComponent(rawThumb)}&crop=15.6,20.1,70.7,76.6`,
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchKesinKarar hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** Daktilo.com altyapılı e-Gazete arşivlerinden (Öncü, Yeşil Giresun vb.) en güncel sayıyı ve doğru tarihi çeker. */
async function fetchDaktiloArsiv({ domain, siteId, idPrefix, name, title }) {
  const parsePages = (html) => {
    const pages = []
    const seen = new Set()
    const re = new RegExp(
      `<a[^>]+href=["'](https:\\/\\/static\\.daktilo\\.com\\/sites\\/${siteId}\\/uploads\\/\\d{4}\\/\\d{2}\\/\\d{2}\\/(?!large\\/)[^"']+\\.(?:webp|jpe?g|png))["'][^>]*>[\\s\\S]{0,300}?<img[^>]+src=["']([^"']+)["']`,
      'gi',
    )
    let m
    while ((m = re.exec(html)) !== null) {
      const fullUrl = m[1]
      if (seen.has(fullUrl)) continue
      seen.add(fullUrl)
      const thumbUrl = m[2] || fullUrl
      pages.push({
        page: pages.length + 1,
        rawUrl: fullUrl,
        img: `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`,
        thumb: `/api/proxy-image?url=${encodeURIComponent(thumbUrl)}`,
      })
    }
    let titleIso = ''
    const tm = html.match(/<title>[^<]*?(\d{1,2})\s+([a-zçğıöşü]+)\s+(\d{4})[^<]*<\/title>/i)
    if (tm) {
      const month = TR_MONTHS_MAP[tm[2].toLowerCase()]
      if (month) titleIso = `${tm[3]}-${month}-${String(tm[1]).padStart(2, '0')}`
    }
    return {
      pages,
      firstRawUrl: pages[0]?.rawUrl || '',
      titleIso,
    }
  }

  const fetchDay = async (iso) => {
    const r = await fetch(`https://${domain}/arsiv/${iso}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    }).catch(() => null)
    if (!r || !r.ok) return null
    const parsed = parsePages(await r.text())
    return parsed.pages.length >= 2 ? { isoDate: iso, ...parsed } : null
  }

  try {
    const tomorrow = getTurkeyDate(1).iso
    const today = getTurkeyDate(0).iso
    const yesterday = getTurkeyDate(-1).iso

    const [pTomorrow, pToday] = await Promise.all([fetchDay(tomorrow), fetchDay(today)])

    let chosen = null
    if (pTomorrow && pToday) {
      // Daktilo henüz basılmamış gelecek tarihler için bugünün veya dünün sayısını aynen döndürür
      chosen = pTomorrow.firstRawUrl !== pToday.firstRawUrl ? pTomorrow : pToday
    } else if (pTomorrow && !pToday) {
      // Bugün baskı yoksa (örn. Pazar günü HTTP 410), yarınki URL'nin dünküyle aynı olup olmadığını kontrol et
      const pYesterday = await fetchDay(yesterday)
      if (pYesterday && pTomorrow.firstRawUrl === pYesterday.firstRawUrl) {
        chosen = pYesterday
      } else {
        chosen = pTomorrow
      }
    } else if (pToday) {
      chosen = pToday
    } else {
      for (const off of [-1, -2, -3, -4]) {
        const cand = await fetchDay(getTurkeyDate(off).iso)
        if (cand) {
          chosen = cand
          break
        }
      }
      if (!chosen) {
        const r = await fetch(`https://${domain}/arsiv`, {
          headers: { 'User-Agent': UA, Accept: 'text/html' },
        }).catch(() => null)
        if (r && r.ok) {
          const parsed = parsePages(await r.text())
          if (parsed.pages.length >= 2) {
            chosen = { isoDate: parsed.titleIso || today, ...parsed }
          }
        }
      }
    }

    if (!chosen || chosen.pages.length < 2) return null

    const cleanPages = chosen.pages.map(({ page, img, thumb }) => ({ page, img, thumb }))
    return {
      id: `${idPrefix}_${chosen.isoDate.replace(/-/g, '')}`,
      name,
      title,
      date: formatTurkishDate(chosen.isoDate),
      thumb: cleanPages[0].thumb,
      pdf: '',
      pageCount: cleanPages.length,
      pages: cleanPages,
    }
  } catch (err) {
    console.warn(`[gazeteler] ${name} cekilemedi:`, String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 31. Öncü Gazetesi (Giresun) en güncel sayısını (çoklu WebP sayfa) çeker. */
export async function fetchGiresunOncu() {
  return await fetchDaktiloArsiv({
    domain: 'giresunoncu.com',
    siteId: '1370',
    idPrefix: 'giresunoncu',
    name: 'Öncü',
    title: 'Öncü Gazetesi',
  })
}

/** 32. Yeşil Giresun Gazetesi en güncel sayısını (çoklu WebP sayfa) çeker. */
export async function fetchYesilGiresun() {
  return await fetchDaktiloArsiv({
    domain: 'www.yesilgiresun.com.tr',
    siteId: '622',
    idPrefix: 'yesilgiresun',
    name: 'Yeşil Giresun',
    title: 'Yeşil Giresun Gazetesi',
  })
}

/** 33. Giresun İleri Gazetesi en güncel sayısını (çoklu WebP sayfa) çeker. */
export async function fetchGiresunIleri() {
  try {
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'tr-TR,tr;q=0.9,en;q=0.8',
      Referer: 'https://www.giresunileri.com/',
    }
    const res = await fetch('https://www.giresunileri.com/gazete-arsivi', { headers })
    if (!res.ok) return null
    const html = await res.text()

    const matches = [...html.matchAll(/href=["'](https?:\/\/www\.giresunileri\.com)?(\/gazete-arsiv\/[^"']+)["']/gi)]
    if (matches.length === 0) return null

    let best = null
    for (const m of matches) {
      const path = m[2]
      const dm = path.match(/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})/i)
      if (!dm) continue
      const mo = TR_MONTHS_MAP[dm[2].toLowerCase()]
      if (!mo) continue
      const day = String(dm[1]).padStart(2, '0')
      const isoDate = `${dm[3]}-${mo}-${day}`
      const idNum = parseInt(path.split('/').pop() || '0', 10) || 0
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && idNum > best.idNum)) {
        best = { path, isoDate, idNum }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.giresunileri.com${best.path}`, { headers })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const imgMatches = [...dHtml.matchAll(/https:\/\/images\.giresunileri\.com\/arsivgaleri\/\d{4}\/\d{2}\/[^\s"'<>)]+\.(?:webp|jpe?g|png)/gi)].map((x) => x[0])
    const unique = [...new Set(imgMatches)]
    if (unique.length < 2) return null

    const pages = unique.map((u, i) => ({
      page: i + 1,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    }))

    return {
      id: `giresunileri_${best.idNum}`,
      name: 'Giresun İleri',
      title: 'Giresun İleri Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchGiresunIleri hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 26. Günaydın (Adana) gazetesinin en güncel sayısını (çoklu yüksek çözünürlüklü sayfa) çeker. */
export async function fetchGunaydinAdana() {
  try {
    const hdrs = {
      'User-Agent': UA,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'tr-TR,tr;q=0.9,en;q=0.8',
      Referer: 'https://www.gunaydingazetesi.com.tr/',
    }
    const res = await fetch('https://www.gunaydingazetesi.com.tr/gazete-arsivi', { headers: hdrs })
    if (!res.ok) return null
    const html = await res.text()

    const matches = [...html.matchAll(/href=["'](?:https?:\/\/www\.gunaydingazetesi\.com\.tr)?(\/gazete-arsiv\/[^"']+)["']/gi)]
    if (matches.length === 0) return null

    let best = null
    for (const m of matches) {
      const path = m[1]
      const dm = path.match(/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})/i)
      const idNum = parseInt(path.split('/').pop() || '0', 10) || 0
      let isoDate = '0000-00-00'
      if (dm) {
        const day = String(dm[1]).padStart(2, '0')
        const mo = TR_MONTHS_MAP[dm[2].toLowerCase()] || '01'
        isoDate = `${dm[3]}-${mo}-${day}`
      }
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && idNum > best.idNum)) {
        best = { path, isoDate, idNum }
      }
    }
    if (!best) return null

    const detailUrl = `https://www.gunaydingazetesi.com.tr${best.path}`
    const dRes = await fetch(detailUrl, { headers: hdrs })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const imgMatches = [...dHtml.matchAll(/https:\/\/images\.gunaydingazetesi\.com\.tr\/arsivgaleri\/\d{4}\/\d{2}\/[^\s"')]+\.(?:webp|jpe?g|png)/gi)].map((x) => x[0])
    const unique = [...new Set(imgMatches)]
    if (unique.length === 0) return null

    const allNumbered = unique.every((u) => /\/\d{2}\/\d+-/.test(u))
    if (allNumbered) {
      unique.sort((a, b) => {
        const na = parseInt(a.match(/\/\d{2}\/(\d+)-/)?.[1] || '0', 10)
        const nb = parseInt(b.match(/\/\d{2}\/(\d+)-/)?.[1] || '0', 10)
        return na - nb
      })
    }

    const pages = unique.map((u, i) => ({
      page: i + 1,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    }))

    const formattedDate = best.isoDate !== '0000-00-00' ? formatTurkishDate(best.isoDate) : 'Bugün'
    const detailId = best.path.split('/').pop() || best.isoDate.replace(/-/g, '')

    return {
      id: `gunaydin_${detailId}`,
      name: 'Günaydın',
      title: 'Günaydın Gazetesi',
      date: formattedDate,
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchGunaydinAdana hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 27. Alanya Postası gazetesinin en güncel sayısını (PDF + kapak) çeker. */
export async function fetchAlanyaPostasi() {
  try {
    const res = await fetch('https://www.alanyapostasi.com.tr/edergi/kategori/e-gazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.alanyapostasi\.com\.tr)?(\/edergi\/(\d{2})(\d{2})(\d{4}))["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const isoDate = `${m[4]}-${m[3]}-${m[2]}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], isoDate }
      }
    }
    if (!best) return null

    const cardRe = new RegExp(`href=["'](?:https?:\\/\\/www\\.alanyapostasi\\.com\\.tr)?${best.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][\\s\\S]{0,600}?<img[^>]+src=["']([^"']+)["']`, 'i')
    const archCover = html.match(cardRe)?.[1] || ''

    const dRes = await fetch(`https://www.alanyapostasi.com.tr${best.href}`, { headers: { 'User-Agent': UA } })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null
    const coverM = dHtml.match(/https?:\/\/alanyapostasicomtr\.teimg\.com\/resize\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i)
    const cover = coverM?.[0] || archCover

    return {
      id: `alanyapostasi_${best.isoDate.replace(/-/g, '')}`,
      name: 'Alanya Postası',
      title: 'Alanya Postası',
      date: formatTurkishDate(best.isoDate),
      thumb: cover ? `/api/proxy-image?url=${encodeURIComponent(cover)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchAlanyaPostasi hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 28. Alanya Türk gazetesinin en güncel sayısını (PDF + kapak) çeker. */
export async function fetchAlanyaTurk() {
  try {
    const res = await fetch('https://www.alanyaturk.com/egazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.alanyaturk\.com)?(\/egazete\/(?!kategori\/)[^"']+)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const href = m[1]
      let isoDate = ''
      const dm = href.match(/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})/i)
      if (dm && TR_MONTHS_MAP[dm[2].toLowerCase()]) {
        isoDate = `${dm[3]}-${TR_MONTHS_MAP[dm[2].toLowerCase()]}-${String(dm[1]).padStart(2, '0')}`
      } else {
        const ddm = href.match(/(\d{2})(\d{2})(\d{4})/)
        if (ddm) isoDate = `${ddm[3]}-${ddm[2]}-${ddm[1]}`
      }
      if (!isoDate) continue
      if (!best || isoDate > best.isoDate) {
        best = { href, isoDate }
      }
    }
    if (!best) return null

    const cardRe = new RegExp(`href=["'](?:https?:\\/\\/www\\.alanyaturk\\.com)?${best.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][\\s\\S]{0,600}?<img[^>]+src=["']([^"']+)["']`, 'i')
    const archCover = html.match(cardRe)?.[1] || ''

    const dRes = await fetch(`https://www.alanyaturk.com${best.href}`, { headers: { 'User-Agent': UA } })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null
    const coverM = dHtml.match(/https?:\/\/alanyaturkcom\.teimg\.com\/resize\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i)
    const cover = coverM?.[0] || archCover

    return {
      id: `alanyaturk_${best.isoDate.replace(/-/g, '')}`,
      name: 'Alanya Türk',
      title: 'Alanya Türk',
      date: formatTurkishDate(best.isoDate),
      thumb: cover ? `/api/proxy-image?url=${encodeURIComponent(cover)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchAlanyaTurk hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 29. Toros Gazetesi'nin en güncel sayısını (PDF + kapak) çeker. */
export async function fetchTorosGazetesi() {
  try {
    const res = await fetch('https://torosgazetesi.com/egazete/index.jsp', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const cardRe = /href=["']([^"']*egazete-detay\.jsp\?id=(\d+))["'][\s\S]{0,700}?(?:src=["']([^"']*dosyalar\/egazete\/[^"']+\.(?:jpe?g|png|webp))["'][\s\S]{0,400}?)?(\d{2})\.(\d{2})\.(\d{4})/gi
    let best = null
    let m
    while ((m = cardRe.exec(html)) !== null) {
      const idNum = parseInt(m[2], 10) || 0
      const isoDate = `${m[6]}-${m[5]}-${m[4]}`
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && idNum > best.idNum)) {
        best = { id: m[2], idNum, isoDate, archCover: m[3] || '' }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://torosgazetesi.com/egazete/egazete-detay.jsp?id=${best.id}`, {
      headers: { 'User-Agent': UA },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/(?:https?:\/\/torosgazetesi\.com\/)?dosyalar\/egazete\/[^"'\s<>#]+\.pdf/i)
    if (!pdfM) return null
    const pdfUrl = pdfM[0].startsWith('http') ? pdfM[0] : `https://torosgazetesi.com/${pdfM[0].replace(/^\/+/, '')}`

    const coverM = dHtml.match(/(?:https?:\/\/torosgazetesi\.com\/)?dosyalar\/egazete\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i)
    let cover = coverM?.[0] || best.archCover
    if (cover && !cover.startsWith('http')) {
      cover = `https://torosgazetesi.com/${cover.replace(/^\/+/, '')}`
    }

    return {
      id: `toros_${best.isoDate.replace(/-/g, '')}`,
      name: 'Toros',
      title: 'Toros Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: cover ? `/api/proxy-image?url=${encodeURIComponent(cover)}` : '',
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchTorosGazetesi hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** Teori Dergisi WordPress medya ve ürün API'sinden en güncel sayının PDF ve kapak görselini çeker. */
export async function fetchTeoriDergisi() {
  const toAsciiTr = (s = '') =>
    String(s)
      .toLowerCase()
      .replace(/[çğıöşüâîû]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c] || c)

  const monthNamesMap = {
    ocak: 1, subat: 2, mart: 3, nisan: 4, mayis: 5, haziran: 6,
    temmuz: 7, agustos: 8, eylul: 9, ekim: 10, kasim: 11, aralik: 12,
  }

  const parseIssueMeta = (text = '', fallbackDate = '') => {
    const t = toAsciiTr(text)
    const ym = t.match(/(19|20)\d{2}/)
    let year = ym ? parseInt(ym[0], 10) : 0
    let month = 0
    for (const [k, v] of Object.entries(monthNamesMap)) {
      if (new RegExp(`(?:^|[^a-z])${k}(?:[^a-z]|$)`).test(t)) {
        month = v
        break
      }
    }
    if (!year && fallbackDate.length >= 7) year = parseInt(fallbackDate.slice(0, 4), 10) || 0
    if (!month && fallbackDate.length >= 7) month = parseInt(fallbackDate.slice(5, 7), 10) || 0

    const nm = t.match(/(?:^|[^0-9])(\d{3})(?:[^0-9]|$)/)
    let no = nm ? parseInt(nm[1], 10) : 0
    if (!no && year && month) {
      // Referans sayı: 442 = Kasım 2026
      no = 442 + (year - 2026) * 12 + (month - 11)
    }
    return { no, year, month }
  }

  try {
    const res = await fetch(
      'https://teoridergisi.com/wp-json/wp/v2/media?per_page=30&mime_type=application/pdf&_fields=id,source_url,title,date,post,media_details&page=1',
      { headers: { 'User-Agent': UA, Accept: 'application/json' } },
    )
    if (!res.ok) return []
    const list = await res.json()
    if (!Array.isArray(list) || list.length === 0) return []

    const groups = new Map()
    for (const x of list) {
      const url = x?.source_url || ''
      if (!/\.pdf$/i.test(url)) continue
      const fn = url.split('/').pop() || ''
      const base = fn.replace(/\.pdf$/i, '')
      const titleText = String(x?.title?.rendered || '').replace(/&#8211;/g, '-').replace(/&#8217;/g, "'").replace(/&amp;/g, '&')

      let meta = parseIssueMeta(base, x?.date || '')
      if (!meta.no && titleText) meta = parseIssueMeta(titleText, x?.date || '')
      if (!meta.no || meta.no < 100) continue

      const key = `${meta.no}|${meta.year}|${meta.month}`
      const entry = {
        no: meta.no,
        year: meta.year,
        month: meta.month,
        size: Number(x?.media_details?.filesize || 0),
        url,
        post: Number(x?.post || 0),
        isKapak: /(^|[/_-])kapak/i.test(url),
      }
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(entry)
    }

    if (groups.size === 0) return []

    const bestPerGroup = []
    for (const arr of groups.values()) {
      const nonKapak = arr.filter((it) => !it.isKapak)
      const pool = nonKapak.length ? nonKapak : arr
      pool.sort((a, b) => b.size - a.size)
      bestPerGroup.push(pool[0])
    }

    bestPerGroup.sort((a, b) => (b.no - a.no) || ((b.year * 12 + b.month) - (a.year * 12 + a.month)) || (b.size - a.size))
    const best = bestPerGroup[0]
    if (!best?.url) return []

    let rawCover = ''
    if (best.post) {
      try {
        const pRes = await fetch(`https://teoridergisi.com/wp-json/wp/v2/product/${best.post}?_embed=1`, {
          headers: { 'User-Agent': UA, Accept: 'application/json' },
        })
        if (pRes.ok) {
          const prod = await pRes.json()
          const fm = prod?._embedded?.['wp:featuredmedia']?.[0]
          rawCover =
            fm?.media_details?.sizes?.large?.source_url ||
            fm?.media_details?.sizes?.medium_large?.source_url ||
            fm?.source_url ||
            ''
        }
      } catch {}
    }

    if (!rawCover) {
      try {
        const listRes = await fetch('https://teoridergisi.com/wp-json/wp/v2/product?per_page=8&_embed=1', {
          headers: { 'User-Agent': UA, Accept: 'application/json' },
        })
        if (listRes.ok) {
          const prods = await listRes.json()
          const ymPrefix = best.year && best.month ? `${best.year}-${String(best.month).padStart(2, '0')}` : ''
          const matchProd = (Array.isArray(prods) ? prods : []).find((pr) => {
            if (ymPrefix && !String(pr?.date || '').startsWith(ymPrefix)) return false
            const fm = pr?._embedded?.['wp:featuredmedia']?.[0]
            const w = fm?.media_details?.width || 0
            const h = fm?.media_details?.height || 0
            return fm?.source_url && h > w
          })
          const fm = matchProd?._embedded?.['wp:featuredmedia']?.[0]
          rawCover =
            fm?.media_details?.sizes?.large?.source_url ||
            fm?.media_details?.sizes?.medium_large?.source_url ||
            fm?.source_url ||
            ''
        }
      } catch {}
    }

    if (!rawCover) return []

    const monthName = best.month >= 1 && best.month <= 12 ? TR_MONTHS[best.month - 1] : ''
    const dateLabel = monthName && best.year
      ? `${monthName} ${best.year} · ${best.no}. Sayı`
      : `${best.no}. Sayı`

    return [
      {
        id: `teori_${best.no}`,
        name: 'Teori Dergisi',
        title: `Teori Dergisi - Sayı ${best.no}`,
        date: dateLabel,
        thumb: `/api/proxy-image?url=${encodeURIComponent(rawCover)}`,
        pdf: best.url,
      },
    ]
  } catch (err) {
    console.warn('[dergiler] fetchTeoriDergisi hatasi:', String(err?.message ?? err).slice(0, 100))
    return []
  }
}

/** egitim.store/gazeteler/ arşivindeki manuel yüklenen dergilerin en güncel sayılarını otomatik tarar. */
export async function fetchEgitimStoreDergiler() {
  try {
    const res = await fetch(`https://egitim.store/gazeteler/?t=${Date.now()}`, {
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html' },
    })
    if (!res.ok) return []
    const html = await res.text()

    const MONTH_NAMES_TR = [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
    ]
    const KNOWN_META = {
      altincocuk: { name: 'Altın Çocuk Dergisi', baseYear: 2026, baseMonth: 11, baseIssue: 297 },
      altinoluk: { name: 'Altınoluk Dergisi', baseYear: 2026, baseMonth: 11, baseIssue: 489 },
      bizimbahce: { name: 'Bizim Bahçe Dergisi', baseYear: 2026, baseMonth: 11, baseIssue: 255 },
      genc: { name: 'Genç Dergi', baseYear: 2026, baseMonth: 11, baseIssue: 242 },
      okur: { name: 'Okur Dergisi', baseYear: 2026, baseMonth: 11, baseIssue: 52 },
      allabouthistory: { name: 'All About History' },
      fotograf: { name: 'Fotoğraf' },
      howitworks: { name: 'How It Works' },
    }

    const hrefs = [...html.matchAll(/href=["']([^"']+\.(?:pdf|png|jpe?g|webp))["']/gi)].map((m) => m[1])
    const uniqueUrls = [...new Set(hrefs.map((h) => (h.startsWith('http') ? h : `https://egitim.store/gazeteler/${h.replace(/^\/+/, '')}`)))]

    const groups = new Map()
    for (const fullUrl of uniqueUrls) {
      const fileName = fullUrl.split('/').pop()?.split('?')[0] || ''
      const m = fileName.match(/^([A-Za-z0-9-]+?)[_-](\d{1,2})[._-](\d{4})\.(pdf|png|jpe?g|webp)$/i)
      if (!m) continue
      const rawSlug = m[1]
      const slugKey = rawSlug.toLowerCase().replace(/[^a-z0-9]/g, '')
      const month = parseInt(m[2], 10)
      const year = parseInt(m[3], 10)
      const ext = m[4].toLowerCase()
      if (month < 1 || month > 12) continue

      const entry = groups.get(slugKey) || { rawSlug, pdfs: [], covers: [] }
      const item = { url: fullUrl, year, month, score: year * 100 + month, ext }
      if (ext === 'pdf') entry.pdfs.push(item)
      else entry.covers.push(item)
      groups.set(slugKey, entry)
    }

    const candidates = []
    for (const [slugKey, entry] of groups.entries()) {
      if (entry.pdfs.length === 0) continue
      entry.pdfs.sort((a, b) => b.score - a.score)
      entry.covers.sort((a, b) => b.score - a.score)

      const latestPdf = entry.pdfs[0]
      const matchingCover = entry.covers.find((c) => c.score === latestPdf.score) || entry.covers[0] || null
      const meta = KNOWN_META[slugKey]
      const displayName = meta?.name || entry.rawSlug.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ').trim()
      const monthLabel = MONTH_NAMES_TR[latestPdf.month - 1] || String(latestPdf.month)
      const isBaseIssue = meta?.baseIssue && latestPdf.year === meta.baseYear && latestPdf.month === meta.baseMonth
      const dateStr = isBaseIssue
        ? `${monthLabel} ${latestPdf.year} · ${meta.baseIssue}. Sayı`
        : `${monthLabel} ${latestPdf.year}`

      candidates.push({
        slugKey,
        id: `es_${slugKey}_${latestPdf.year}${String(latestPdf.month).padStart(2, '0')}`,
        name: displayName,
        title: displayName,
        date: dateStr,
        thumb: matchingCover ? `/api/proxy-image?url=${encodeURIComponent(matchingCover.url)}` : '',
        pdf: latestPdf.url,
      })
    }

    const ORDER = ['altincocuk', 'altinoluk', 'bizimbahce', 'genc', 'okur', 'allabouthistory', 'fotograf', 'howitworks']
    return candidates
      .sort((a, b) => {
        const ia = ORDER.indexOf(a.slugKey)
        const ib = ORDER.indexOf(b.slugKey)
        if (ia !== -1 && ib !== -1) return ia - ib
        if (ia !== -1) return -1
        if (ib !== -1) return 1
        return a.name.localeCompare(b.name, 'tr')
      })
      .map(({ slugKey: _ignore, ...rest }) => rest)
  } catch (err) {
    console.warn('[dergiler] egitim.store/gazeteler cekilemedi:', String(err?.message ?? err).slice(0, 100))
    return []
  }
}


/** 34. Afyon Şehir Gazetesi en güncel sayısını (çoklu yüksek çözünürlüklü JPEG sayfa) çeker. */
export async function fetchAfyonSehir() {
  try {
    const res = await fetch('https://afyonsehir.com/yayinlar/afyon-sehir-gazetesi/', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/afyonsehir\.com)?(\/yayin\/([^"'/?#]+)\/?)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const slug = m[2].toLowerCase()
      if (!slug.includes('afyon')) continue
      const dm = slug.match(/(\d{1,2})-([a-zçğıöşü]+)-(20\d{2})/)
      if (!dm) continue
      const mo = TR_MONTHS_MAP[dm[2]]
      if (!mo) continue
      const isoDate = `${dm[3]}-${mo}-${String(parseInt(dm[1], 10)).padStart(2, '0')}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], isoDate }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://afyonsehir.com${best.href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://afyonsehir.com/' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const imgMatches = [...dHtml.matchAll(/https?:\/\/afyonsehir\.com\/wp-content\/uploads\/\d{4}\/\d{2}\/[^"'\s<>]+\.(?:jpe?g|png|webp)/gi)].map((x) => x[0])
    const unique = [...new Set(imgMatches)].filter((u) => {
      const low = u.toLowerCase()
      if (/-\d+x\d+\.(?:jpe?g|png|webp)$/.test(low)) return false
      if (low.includes('cropped-') || low.includes('logo') || low.includes('favicon') || low.includes('simge')) return false
      return true
    })
    if (unique.length === 0) return null

    unique.sort((a, b) => {
      const pa = parseInt((a.match(/_page-(\d+)/i) || [])[1] || '0', 10)
      const pb = parseInt((b.match(/_page-(\d+)/i) || [])[1] || '0', 10)
      if (pa && pb && pa !== pb) return pa - pb
      return 0
    })

    const pages = unique.map((u, i) => ({
      page: i + 1,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    }))

    return {
      id: `afyonsehir_${best.isoDate.replace(/-/g, '')}`,
      name: 'Afyon Şehir',
      title: 'Afyon Şehir Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchAfyonSehir hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 35. Aksaray Egemen Gazetesi en güncel tam sayısını (PDF) çeker. */
export async function fetchAksarayEgemen() {
  try {
    const res = await fetch('https://www.aksarayegemen.com.tr/e-gazeteler', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.aksarayegemen\.com\.tr)?(\/e-gazete\/(\d+)\/([^"'?#]+))["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const idNum = parseInt(m[2], 10) || 0
      if (!best || idNum > best.idNum) {
        best = { href: m[1], idNum, slug: m[3].toLowerCase() }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.aksarayegemen.com.tr${best.href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.aksarayegemen.com.tr/e-gazeteler' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/https?:\/\/(?:www\.)?aksarayegemen\.com\.tr\/uploads\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    const covM = dHtml.match(/https?:\/\/(?:www\.)?aksarayegemen\.com\.tr\/uploads\/enews\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i)
    const rawThumb = covM ? covM[0].replace(/\/cropImages\/[^/]+\//, '/') : ''

    const trNow = getTurkeyDate(0)
    let year = trNow.y
    const tsM = pdfM[0].match(/\/uploads\/(\d{10})-/)
    if (tsM) {
      const dObj = new Date(parseInt(tsM[1], 10) * 1000)
      if (!Number.isNaN(dObj.getTime()) && dObj.getUTCFullYear() >= 2020) {
        year = dObj.getUTCFullYear()
      }
    }
    let isoDate = trNow.iso
    const dm = best.slug.match(/(\d{1,2})-([a-zçğıöşü]+)/)
    if (dm && TR_MONTHS_MAP[dm[2]]) {
      const mo = TR_MONTHS_MAP[dm[2]]
      if (Number(mo) > Number(trNow.m) + 1 && !tsM) {
        year = year - 1
      }
      isoDate = `${year}-${mo}-${String(parseInt(dm[1], 10)).padStart(2, '0')}`
    }

    return {
      id: `aksarayegemen_${best.idNum}`,
      name: 'Aksaray Egemen',
      title: 'Aksaray Egemen Gazetesi',
      date: formatTurkishDate(isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchAksarayEgemen hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 36. Körfez Gazetesi (Antalya) en güncel tam sayısını (PDF) çeker. */
export async function fetchAntalyaKorfez() {
  try {
    const res = await fetch('https://www.antalyakorfez.com/egazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.antalyakorfez\.com)?(\/egazete\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})[^"']*)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const day = String(parseInt(m[2], 10)).padStart(2, '0')
      const month = TR_MONTHS_MAP[m[3].toLowerCase()]
      if (!month) continue
      const isoDate = `${m[4]}-${month}-${day}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], isoDate }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.antalyakorfez.com${best.href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.antalyakorfez.com/egazete' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    const issueYear = best.isoDate.slice(0, 4)
    const detailImg = dHtml.match(new RegExp(`https?:\\/\\/antalyakorfezcom\\.teimg\\.com\\/(?:resize\\/\\d+x\\d+\\/)?antalyakorfez-com\\/uploads\\/${issueYear}\\/[^"'\\s<>]+\\.(?:jpe?g|png|webp)`, 'i'))?.[0]
      || dHtml.match(/https?:\/\/antalyakorfezcom\.teimg\.com\/(?:resize\/\d+x\d+\/)?antalyakorfez-com\/uploads\/20\d{2}\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i)?.[0]
      || ''
    const rawThumb = detailImg ? detailImg.replace(/\/resize\/\d+x\d+\//, '/') : ''

    return {
      id: `antalyakorfez_${best.isoDate.replace(/-/g, '')}`,
      name: 'Körfez Gazetesi',
      title: 'Körfez Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchAntalyaKorfez hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 37. Lider Gazetesi en güncel sayısını (çoklu yüksek çözünürlüklü sayfa) çeker. */
export async function fetchLiderGazete() {
  try {
    const res = await fetch('https://www.lidergazete.com/egazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.lidergazete\.com)?(\/egazete\/(\d+))["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const idNum = parseInt(m[2], 10) || 0
      if (!best || idNum > best.idNum) {
        best = { href: m[1], idNum }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.lidergazete.com${best.href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.lidergazete.com/egazete' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const arrM = dHtml.match(/const\s+newsImages\s*=\s*(\[[\s\S]*?\])\s*;/)
    if (!arrM) return null
    const newsImages = JSON.parse(arrM[1])
    if (!Array.isArray(newsImages) || newsImages.length === 0) return null

    newsImages.sort((a, b) => (Number(a.sortby || 0) - Number(b.sortby || 0)) || (Number(a.id || 0) - Number(b.id || 0)))

    const pages = newsImages
      .filter((it) => it && it.images)
      .map((it, i) => {
        const cleanFile = String(it.images).replace(/^\/+/, '')
        const u = cleanFile.startsWith('http') ? cleanFile : `https://www.lidergazete.com/uploads/${cleanFile}`
        return {
          page: i + 1,
          img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
          thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
        }
      })
    if (pages.length === 0) return null

    let isoDate = ''
    const firstImg = String(newsImages[0]?.images || '')
    const imgIsoM = firstImg.match(/(20\d{2}-\d{2}-\d{2})/)
    if (imgIsoM) {
      isoDate = imgIsoM[1]
    } else {
      const tm = String(newsImages[0]?.title || '').toLowerCase().match(/(\d{1,2})\s+([a-zçğıöşü]+)\s+(20\d{2})/)
      if (tm && TR_MONTHS_MAP[tm[2]]) {
        isoDate = `${tm[3]}-${TR_MONTHS_MAP[tm[2]]}-${String(parseInt(tm[1], 10)).padStart(2, '0')}`
      }
    }
    if (!isoDate) isoDate = getTurkeyDate(0).iso

    return {
      id: `lidergazete_${best.idNum}`,
      name: 'Lider Gazetesi',
      title: 'Lider Gazetesi',
      date: formatTurkishDate(isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchLiderGazete hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 38. Batman Gazetesi en güncel sayısını (çoklu WebP sayfa) çeker. */
export async function fetchBatmanGazetesi() {
  try {
    const res = await fetch('https://www.batmangazetesi.com.tr/egazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.batmangazetesi\.com\.tr)?(\/(?:egazete|galeri)\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})-[^"']*?-(\d+)\.html)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const day = String(parseInt(m[2], 10)).padStart(2, '0')
      const month = TR_MONTHS_MAP[m[3].toLowerCase()]
      if (!month) continue
      const isoDate = `${m[4]}-${month}-${day}`
      const galleryId = parseInt(m[5], 10) || 0
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && galleryId > best.galleryId)) {
        best = { href: m[1], isoDate, galleryId }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.batmangazetesi.com.tr${best.href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.batmangazetesi.com.tr/egazete' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const re = new RegExp(
      `https://batmangazetesi-com-tr\\.cdn\\.newsdata\\.com\\.tr/files/uploads/gallery/default/${best.galleryId}-[^"'\\s<>]+\\.(?:webp|jpe?g|png)`,
      'gi',
    )
    const unique = [...new Set([...dHtml.matchAll(re)].map((x) => x[0]))]
    if (unique.length === 0) return null

    unique.sort((a, b) => {
      const pa = parseInt((a.match(new RegExp(`/${best.galleryId}-(\\d+)-`)) || [])[1] || '0', 10)
      const pb = parseInt((b.match(new RegExp(`/${best.galleryId}-(\\d+)-`)) || [])[1] || '0', 10)
      if (pa && pb && pa !== pb) return pa - pb
      return 0
    })

    const pages = unique.map((u, i) => ({
      page: i + 1,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    }))

    return {
      id: `batmangazetesi_${best.galleryId}`,
      name: 'Batman Gazetesi',
      title: 'Batman Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchBatmanGazetesi hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 39. Pusula Gazetesi (Batman) en güncel tam sayısını (PDF) çeker. */
export async function fetchBatmanPusula() {
  try {
    const res = await fetch('https://www.batmanpusula.com/e-gazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.batmanpusula\.com)?(\/e-gazete\/(\d{1,2})-([a-zçğıöşü]+)-(\d{4})[^"']*)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const day = String(parseInt(m[2], 10)).padStart(2, '0')
      const month = TR_MONTHS_MAP[m[3].toLowerCase()]
      if (!month) continue
      const isoDate = `${m[4]}-${month}-${day}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], isoDate }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.batmanpusula.com${best.href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.batmanpusula.com/e-gazete' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    const issueYear = best.isoDate.slice(0, 4)
    const detailImg = dHtml.match(new RegExp(`https?:\\/\\/batmanpusulacom\\.teimg\\.com\\/(?:resize\\/\\d+x\\d+\\/)?batmanpusula-com\\/uploads\\/${issueYear}\\/[^"'\\s<>]+\\.(?:jpe?g|png|webp)`, 'i'))?.[0]
      || dHtml.match(/https?:\/\/batmanpusulacom\.teimg\.com\/(?:resize\/\d+x\d+\/)?batmanpusula-com\/uploads\/20\d{2}\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i)?.[0]
      || ''
    const rawThumb = detailImg ? detailImg.replace(/\/resize\/\d+x\d+\//, '/') : ''

    return {
      id: `batmanpusula_${best.isoDate.replace(/-/g, '')}`,
      name: 'Pusula Gazetesi',
      title: 'Pusula Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchBatmanPusula hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** e-Dergi 1: Aynen Dergi (aynendergi.com) en güncel sayısını (kapak + PDF) çeker. */
export async function fetchAynenDergi() {
  try {
    const res = await fetch('https://aynendergi.com/', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const thumbMap = new Map()
    const thumbRe = /<_?div[^>]+class=["'][^"']*_df_thumb[^"']*["'][^>]*\bid=["'](df_\d+)["'][^>]*\bthumb=["']([^"']+)["'][^>]*>([^<]*)</gi
    let tm
    while ((tm = thumbRe.exec(html)) !== null) {
      thumbMap.set(tm[1], { thumb: tm[2], label: tm[3].trim() })
    }

    const optRe = /window\.option_(df_\d+)\s*=\s*(\{[\s\S]*?\});/gi
    let best = null
    let om
    while ((om = optRe.exec(html)) !== null) {
      const dfId = om[1]
      const srcM = om[2].match(/"source"\s*:\s*"([^"]+\.pdf)"/i)
      if (!srcM) continue
      const pdfUrl = srcM[1].replace(/\\\//g, '/')
      const numM = pdfUrl.match(/Sayi-(\d+)/i) || (thumbMap.get(dfId)?.label || '').match(/(\d+)\s*\.?\s*Sayı/i)
      const issueNum = numM ? parseInt(numM[1], 10) : 0
      if (!best || issueNum > best.issueNum) {
        const meta = thumbMap.get(dfId)
        best = {
          dfId,
          issueNum,
          pdfUrl,
          thumb: meta?.thumb || '',
          label: meta?.label || (issueNum ? `${issueNum}. Sayı` : 'Güncel'),
        }
      }
    }
    if (!best) return null

    return {
      id: `aynen_dergi_${best.issueNum || 'latest'}`,
      name: 'Aynen Dergi',
      title: 'Aynen Dergi',
      date: best.issueNum ? `${best.issueNum}. Sayı` : best.label,
      thumb: best.thumb ? `/api/proxy-image?url=${encodeURIComponent(best.thumb)}` : '',
      pdf: best.pdfUrl,
    }
  } catch (err) {
    console.warn('[dergiler] fetchAynenDergi hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** e-Dergi 2: Şehir Kültür Sanat (kayseri.bel.tr) en güncel sayısını çeker. */
export async function fetchSehirKulturSanat() {
  try {
    const res = await fetch('https://www.kayseri.bel.tr/e-dergiler-sehir-kultur-sanat', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const cardRe = /<li[^>]*>[\s\S]*?<img[^>]+src=["']([^"']*uploads\/edergiler\/kapakresimleri\/[^"']+)["'][\s\S]*?<a[^>]+href=["']([^"']*uploads\/edergiler\/pdf\/sehir_kultur_(\d+)_web\.pdf)["']/gi
    let best = null
    let m
    while ((m = cardRe.exec(html)) !== null) {
      const issueNum = parseInt(m[3], 10) || 0
      if (!best || issueNum > best.issueNum) {
        const imgRaw = m[1].startsWith('http') ? m[1] : `https://www.kayseri.bel.tr/${m[1].replace(/^\/+/, '')}`
        const pdfRaw = m[2].startsWith('http') ? m[2] : `https://www.kayseri.bel.tr/${m[2].replace(/^\/+/, '')}`
        best = { issueNum, imgRaw, pdfRaw }
      }
    }
    if (!best) return null

    return {
      id: `sehir_kultur_${best.issueNum}`,
      name: 'Şehir Kültür Sanat',
      title: 'Şehir Kültür Sanat',
      date: `${best.issueNum}. Sayı`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(best.imgRaw)}`,
      pdf: best.pdfRaw,
    }
  } catch (err) {
    console.warn('[dergiler] fetchSehirKulturSanat hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** e-Dergi 3: PTT Dergisi (ptt.gov.tr/yayinlar) en güncel yayını çeker. */
export async function fetchPttDergisi() {
  try {
    const res = await fetch('https://www.ptt.gov.tr/yayinlar', {
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
        Referer: 'https://www.ptt.gov.tr/',
      },
    })
    if (!res.ok) {
      console.warn('[dergiler] fetchPttDergisi HTTP:', res.status)
      return null
    }
    const html = await res.text()

    const nd = html.match(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)
    if (nd) {
      const data = JSON.parse(nd[1])
      const publishes = data?.props?.pageProps?.publishModel?.publishes
      if (Array.isArray(publishes) && publishes.length > 0) {
        const first = publishes.find((p) => p?.document?.uid && p?.document?.name)
        if (first) {
          const docUid = first.document.uid
          const docName = first.document.name
          const pdfUrl = `https://pttwebdosya.ptt.gov.tr/api/file/getFile?FileName=${docUid}*${docName}`
          let thumbUrl = ''
          if (first.image?.uid && first.image?.name) {
            const rawImg = `https://pttwebdosya.ptt.gov.tr/api/file/getFile?FileName=${first.image.uid}*${first.image.name}`
            thumbUrl = `/api/proxy-image?url=${encodeURIComponent(rawImg)}`
          }
          return {
            id: `ptt_${String(docUid).slice(0, 8)}`,
            name: 'PTT Dergisi',
            title: first.title || 'PTT Dergisi',
            date: first.title || 'Güncel',
            thumb: thumbUrl,
            pdf: pdfUrl,
          }
        }
      }
    }

    const pdfM = html.match(/https:\/\/pttwebdosya\.ptt\.gov\.tr\/api\/file\/getFile\?FileName=[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null
    const imgM = html.match(/https:\/\/pttwebdosya\.ptt\.gov\.tr\/api\/file\/getFile\?FileName=[^"'\s<>]+\.(?:jpe?g|png|webp)/i)
    return {
      id: 'ptt_latest',
      name: 'PTT Dergisi',
      title: 'PTT Dergisi',
      date: 'Güncel',
      thumb: imgM ? `/api/proxy-image?url=${encodeURIComponent(imgM[0])}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[dergiler] fetchPttDergisi hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** e-Dergi 4 & 5: Yeşilay Dergisi ve Mavi Kırlangıç Çocuk Dergisi en güncel sayılarını çeker. */
export async function fetchYesilayDergiler() {
  const specs = [
    {
      idPrefix: 'yesilay_dergisi',
      name: 'Yeşilay Dergisi',
      listUrl: 'https://www.yesilay.org.tr/medya/yayinlar/yesilay-dergisi/',
      slugPrefix: 'yesilay-dergisi-',
    },
    {
      idPrefix: 'mavi_kirlangic',
      name: 'Mavi Kırlangıç',
      listUrl: 'https://www.yesilay.org.tr/medya/yayinlar/cocuk-dergileri/',
      slugPrefix: 'mavi-kirlangic-',
    },
  ]

  const results = await Promise.all(specs.map(async (sp) => {
    try {
      const res = await fetch(sp.listUrl, {
        headers: { 'User-Agent': UA, Accept: 'text/html' },
      })
      if (!res.ok) return null
      const html = await res.text()

      const linkRe = new RegExp(`#?(?:https?:\\/\\/www\\.yesilay\\.org\\.tr)?(\\/dergiler\\/(${sp.slugPrefix}[^"'\\/#?]+))\\/?`, 'i')
      const lm = html.match(linkRe)
      if (!lm) return null

      const detailUrl = `https://www.yesilay.org.tr${lm[1]}`
      const slug = lm[2]

      const chunk = html.slice(Math.max(0, (lm.index || 0) - 600), Math.min(html.length, (lm.index || 0) + 1200))
      const imgs = [...chunk.matchAll(/(?:src|data-src)=["']([^"']*\/media\/[^"']+\.(?:jpe?g|png|webp))["']/gi)]
        .map((x) => x[1])
        .filter((u) => !/baskanin-mesaji/i.test(u))
      const fallbackImg = [...html.matchAll(/(?:src|data-src)=["']([^"']*\/media\/[^"']*kapak[^"']*\.(?:jpe?g|png|webp))["']/gi)]
        .map((x) => x[1])
        .filter((u) => !/baskanin-mesaji/i.test(u))[0] || ''
      const chosenImg = imgs[0] || fallbackImg
      const absImg = chosenImg ? (chosenImg.startsWith('http') ? chosenImg : `https://www.yesilay.org.tr${chosenImg}`) : ''

      const dRes = await fetch(detailUrl, {
        headers: { 'User-Agent': UA, Accept: 'text/html', Referer: sp.listUrl },
      })
      if (!dRes.ok) return null
      const dHtml = await dRes.text()
      const pdfM = dHtml.match(/(?:https?:\/\/www\.yesilay\.org\.tr)?\/media\/[^"'\s<>]+\.pdf/i)
      if (!pdfM) return null
      const absPdf = pdfM[0].startsWith('http') ? pdfM[0] : `https://www.yesilay.org.tr${pdfM[0]}`

      let dateLabel = 'Güncel'
      const dm = slug.toLowerCase().match(/(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)-?(20\d{2})/)
      if (dm && TR_MONTHS_MAP[dm[1]]) {
        const moIdx = parseInt(TR_MONTHS_MAP[dm[1]], 10) - 1
        dateLabel = `${TR_MONTHS[moIdx] || dm[1]} ${dm[2]}`
      }

      return {
        id: `${sp.idPrefix}_${slug.replace(/[^a-z0-9]/gi, '_')}`,
        name: sp.name,
        title: sp.name,
        date: dateLabel,
        thumb: absImg ? `/api/proxy-image?url=${encodeURIComponent(absImg)}` : '',
        pdf: absPdf,
      }
    } catch (err) {
      console.warn(`[dergiler] ${sp.name} hatasi:`, String(err?.message ?? err).slice(0, 100))
      return null
    }
  }))

  return results.filter(Boolean)
}

/** e-Dergi 6: Karanfil Dergisi (karanfildergi.com.tr) en güncel sayısını çeker. */
export async function fetchKaranfilDergi() {
  try {
    const res = await fetch('https://karanfildergi.com.tr/', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const pdfMatches = [...html.matchAll(/https?:\/\/karanfildergi\.com\.tr\/wp-content\/uploads\/\d{4}\/\d{2}\/[^"'\s<>]+\.pdf/gi)].map((x) => x[0])
    const uniquePdfs = [...new Set(pdfMatches)]
    if (uniquePdfs.length === 0) return null

    let bestPdf = uniquePdfs[0]
    let bestNum = 0
    for (const u of uniquePdfs) {
      const m = u.match(/(?:sayi|karanfil)[_-](\d+)/i)
      const n = m ? parseInt(m[1], 10) : 0
      if (n > bestNum) {
        bestNum = n
        bestPdf = u
      }
    }

    let thumbUrl = ''
    const linkM = html.match(/href=["'](https?:\/\/karanfildergi\.com\.tr\/dergi\/[^"']+)["']/i)
    const idxPos = linkM ? (linkM.index || 0) : html.indexOf(bestPdf)
    const chunk = html.slice(Math.max(0, idxPos - 800), Math.min(html.length, idxPos + 800))
    const covCandidates = [...chunk.matchAll(/https?:\/\/karanfildergi\.com\.tr\/wp-content\/uploads\/\d{4}\/\d{2}\/[^"'\s<>]+\.(?:jpe?g|png|webp)/gi)]
      .map((x) => x[0])
      .filter((u) => !/logo|cropped-|150x150/i.test(u))
    if (covCandidates[0]) {
      thumbUrl = covCandidates[0]
    } else if (linkM) {
      const dRes = await fetch(linkM[1], { headers: { 'User-Agent': UA, Referer: 'https://karanfildergi.com.tr/' } }).catch(() => null)
      if (dRes?.ok) {
        const dHtml = await dRes.text()
        const dImgs = [...dHtml.matchAll(/https?:\/\/karanfildergi\.com\.tr\/wp-content\/uploads\/\d{4}\/\d{2}\/[^"'\s<>]+\.(?:jpe?g|png|webp)/gi)]
          .map((x) => x[0])
          .filter((u) => !/logo|cropped-|150x150/i.test(u))
        if (dImgs[0]) thumbUrl = dImgs[0]
      }
    }

    return {
      id: `karanfil_${bestNum || 'latest'}`,
      name: 'Karanfil Dergisi',
      title: 'Karanfil Dergisi',
      date: bestNum ? `${bestNum}. Sayı` : 'Güncel',
      thumb: thumbUrl ? `/api/proxy-image?url=${encodeURIComponent(thumbUrl)}` : '',
      pdf: bestPdf,
    }
  } catch (err) {
    console.warn('[dergiler] fetchKaranfilDergi hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 40. Denizli Güneş gazetesinin en güncel tam sayısını (PDF + kapak) çeker. */
export async function fetchDenizliGunes() {
  try {
    const res = await fetch('https://www.denizligunes.com/edergi/', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.denizligunes\.com)?(\/edergi\/(?!kategori\/)[^"']*?-(\d+))["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const idNum = parseInt(m[2], 10) || 0
      if (!best || idNum > best.idNum) {
        best = { href: m[1], idNum }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.denizligunes.com${best.href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.denizligunes.com/edergi/' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    const resizeM = dHtml.match(/https?:\/\/denizligunescom\.teimg\.com\/resize\/\d+x\d+\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i) ||
                    html.match(new RegExp(`href=["'](?:https?:\\/\\/www\\.denizligunes\\.com)?${best.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][\\s\\S]{0,400}?src=["'](https?:\\/\\/denizligunescom\\.teimg\\.com\\/[^"']+\\.(?:jpe?g|png|webp))["']`, 'i'))
    const ogM = dHtml.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
    let rawThumb = resizeM ? (resizeM[1] || resizeM[0]) : (ogM ? ogM[1] : '')
    rawThumb = rawThumb.replace(/\/resize\/\d+x\d+\//i, '/')

    let isoDate = ''
    const dm = dHtml.match(/(\d{2})\.(\d{2})\.(20\d{2})/)
    if (dm) {
      isoDate = `${dm[3]}-${dm[2]}-${dm[1]}`
    } else {
      const pm = pdfM[0].match(/(?<!\d)(\d{2})(\d{2})(20\d{2})(?!\d)/)
      if (pm && Number(pm[2]) >= 1 && Number(pm[2]) <= 12) {
        isoDate = `${pm[3]}-${pm[2]}-${pm[1]}`
      }
    }
    if (!isoDate) isoDate = getTurkeyDate(0).iso

    return {
      id: `denizligunes_${best.idNum}`,
      name: 'Denizli Güneş',
      title: 'Denizli Güneş',
      date: formatTurkishDate(isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchDenizliGunes hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 41. Merhaba Gazetesi en güncel sayısını (çoklu JPEG sayfa) çeker. */
export async function fetchMerhabaGazetesi() {
  try {
    const res = await fetch('https://www.merhabahaber.com/egazete/merhaba-gazetesi-1.htm', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.merhabahaber\.com)?(\/egazete\/merhaba-gazetesi\/(\d{2})-(\d{2})-(20\d{2})-(\d+)\.htm)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const isoDate = `${m[4]}-${m[3]}-${m[2]}`
      const issueId = parseInt(m[5], 10) || 0
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && issueId > best.issueId)) {
        best = { href: m[1], isoDate, issueId, issueStr: m[5] }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.merhabahaber.com${best.href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.merhabahaber.com/egazete/merhaba-gazetesi-1.htm' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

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
    if (pages.length === 0) return null

    return {
      id: `merhaba_${best.issueStr}`,
      name: 'Merhaba Gazetesi',
      title: 'Merhaba Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchMerhabaGazetesi hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 42. Kastamonu İstiklal gazetesinin en güncel tam sayısını (PDF + kapak) çeker. */
export async function fetchKastamonuIstiklal() {
  try {
    const res = await fetch('https://www.kastamonuistiklal.com/e-gazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.kastamonuistiklal\.com)?(\/e-gazete\/(\d{1,2})-([a-zçğıöşü]+)-(20\d{2})[^"']*?)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const month = TR_MONTHS_MAP[m[3].toLowerCase()]
      if (!month) continue
      const day = String(parseInt(m[2], 10)).padStart(2, '0')
      const isoDate = `${m[4]}-${month}-${day}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], isoDate }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.kastamonuistiklal.com${best.href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.kastamonuistiklal.com/e-gazete' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    const resizeM = dHtml.match(/https?:\/\/kastamonuistiklalcom\.teimg\.com\/resize\/\d+x\d+\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i) ||
                    html.match(new RegExp(`href=["'](?:https?:\\/\\/www\\.kastamonuistiklal\\.com)?${best.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][\\s\\S]{0,400}?src=["'](https?:\\/\\/kastamonuistiklalcom\\.teimg\\.com\\/[^"']+\\.(?:jpe?g|png|webp))["']`, 'i'))
    const ogM = dHtml.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
    let rawThumb = resizeM ? (resizeM[1] || resizeM[0]) : (ogM ? ogM[1] : '')
    rawThumb = rawThumb.replace(/\/resize\/\d+x\d+\//i, '/')

    return {
      id: `kastamonuistiklal_${best.isoDate.replace(/-/g, '')}`,
      name: 'Kastamonu İstiklal',
      title: 'Kastamonu İstiklal Gazetesi',
      date: formatTurkishDate(best.isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchKastamonuIstiklal hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 61. Gazete Kayseri en güncel sayısını (çoklu WebP) çeker. */
export async function fetchGazeteKayseri() {
  try {
    const res = await fetch('https://www.gazetekayseri.com.tr/gazete-arsivi', {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.gazetekayseri.com.tr/' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.gazetekayseri\.com\.tr)?(\/gazete-arsiv\/(\d{1,2})-([a-zçğıöşü]+)-(20\d{2})[^"'/?#]*\/(\d+))["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const mo = TR_MONTHS_MAP[m[3].toLowerCase()]
      if (!mo) continue
      const isoDate = `${m[4]}-${mo}-${String(parseInt(m[2], 10)).padStart(2, '0')}`
      if (!best || isoDate > best.isoDate || (isoDate === best.isoDate && Number(m[5]) > Number(best.idNum))) {
        best = { path: m[1], isoDate, idNum: m[5] }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.gazetekayseri.com.tr${best.path}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.gazetekayseri.com.tr/gazete-arsivi' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const rawMatches = [...dHtml.matchAll(/https?:\/\/images\.gazetekayseri\.com\.tr\/arsivgaleri\/\d{4}\/\d{2}\/[^\s"')<>]+\.(?:webp|jpe?g|png)/gi)]
      .map((x) => x[0])
    const byStem = new Map()
    for (const u of rawMatches) {
      const stem = u.replace(/\.(?:webp|jpe?g|png)$/i, '')
      const prev = byStem.get(stem)
      if (!prev || (/\.webp$/i.test(u) && !/\.webp$/i.test(prev))) {
        byStem.set(stem, u)
      }
    }
    const imgs = [...byStem.values()]
    if (!imgs.length) return null
    imgs.sort((a, b) => {
      const pa = parseInt((a.match(/\/(\d+)-[^/]+$/) || [])[1] || '0', 10)
      const pb = parseInt((b.match(/\/(\d+)-[^/]+$/) || [])[1] || '0', 10)
      return pa && pb && pa !== pb ? pa - pb : 0
    })

    const pages = imgs.map((u, idx) => ({
      page: idx + 1,
      img: `/api/proxy-image?url=${encodeURIComponent(u)}`,
      thumb: `/api/proxy-image?url=${encodeURIComponent(u)}`,
    }))

    return {
      id: `gazetekayseri_${best.idNum}`,
      name: 'Gazete Kayseri',
      title: 'Gazete Kayseri',
      date: formatTurkishDate(best.isoDate),
      thumb: pages[0].thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchGazeteKayseri hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 63. Muşkara Haber en güncel sayısını (Tam PDF) çeker. */
export async function fetchMuskaraHaber() {
  try {
    const res = await fetch('https://www.muskarahaber.com/egazete', {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.muskarahaber.com/' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.muskarahaber\.com)?(\/egazete\/(\d{1,2})-([a-zçğıöşü]+)-(20\d{2})[^"'?#]*)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const mo = TR_MONTHS_MAP[m[3].toLowerCase()]
      if (!mo) continue
      const isoDate = `${m[4]}-${mo}-${String(parseInt(m[2], 10)).padStart(2, '0')}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], isoDate }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.muskarahaber.com${best.href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.muskarahaber.com/egazete' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    const resizeM = dHtml.match(/https?:\/\/muskarahabercom\.teimg\.com\/resize\/\d+x\d+\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i) ||
      html.match(new RegExp(`href=["'](?:https?:\\/\\/www\\.muskarahaber\\.com)?${best.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][\\s\\S]{0,400}?src=["'](https?:\\/\\/muskarahabercom\\.teimg\\.com\\/[^"']+\\.(?:jpe?g|png|webp))["']`, 'i'))
    const ogM = dHtml.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
    let rawThumb = resizeM ? (resizeM[1] || resizeM[0]) : (ogM ? ogM[1] : '')
    rawThumb = rawThumb.replace(/\/resize\/\d+x\d+\//i, '/')

    return {
      id: `muskarahaber_${best.isoDate.replace(/-/g, '')}`,
      name: 'Muşkara Haber',
      title: 'Muşkara Haber',
      date: formatTurkishDate(best.isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchMuskaraHaber hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 64. Ürgüp Haber en güncel sayısını (Tam PDF - WordPress REST API) çeker. */
export async function fetchUrgupHaber() {
  try {
    const res = await fetch('https://www.urguphaber.com.tr/wp-json/wp/v2/posts?categories=15&per_page=3&_embed=wp:featuredmedia', {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    })
    if (!res.ok) return null
    const posts = await res.json().catch(() => null)
    if (!Array.isArray(posts) || !posts.length) return null

    for (const p of posts) {
      const content = String(p?.content?.rendered || '')
      const dflipM = content.match(/"source"\s*:\s*"(https?:\\\/\\\/[^"]+\.pdf)"/i)
      const directPdfM = content.match(/https?:\/\/www\.urguphaber\.com\.tr\/wp-content\/uploads\/[^"'\s<>]+\.pdf/i)
      const pdfUrl = dflipM ? dflipM[1].replace(/\\\//g, '/') : (directPdfM ? directPdfM[0] : '')
      if (!pdfUrl) continue

      const postIso = String(p?.date || '').slice(0, 10)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(postIso)) continue
      const [py, pm, pd] = postIso.split('-').map(Number)
      const coverIso = new Date(Date.UTC(py, pm - 1, pd) + 86400000).toISOString().slice(0, 10)
      const rawThumb = p?._embedded?.['wp:featuredmedia']?.[0]?.source_url || ''

      return {
        id: `urguphaber_${p.id}_${coverIso.replace(/-/g, '')}`,
        name: 'Ürgüp Haber',
        title: 'Ürgüp Haber',
        date: formatTurkishDate(coverIso),
        thumb: rawThumb,
        pdf: pdfUrl,
      }
    }
    return null
  } catch (err) {
    console.warn('[gazeteler] fetchUrgupHaber hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 65. Niğde Günaydın en güncel sayısını (Tam PDF) çeker. */
export async function fetchNigdeGunaydin() {
  try {
    const res = await fetch('https://nigdegunaydin.com/e-gazete/', {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://nigdegunaydin.com/' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const cardRe = /href=["']?(\/e-gazete\/2-(\d+))["']?[^>]*>[\s\S]{0,300}?<img[^>]+src=['"]([^'"]+)['"][^>]+alt=['"]([^'"]+)['"]/gi
    let best = null
    let m
    while ((m = cardRe.exec(html)) !== null) {
      const idNum = parseInt(m[2], 10)
      const imgPath = m[3]
      const altTxt = m[4]
        .replace(/&#199;/g, 'Ç').replace(/&#231;/g, 'ç')
        .replace(/&#304;/g, 'İ').replace(/&#305;/g, 'ı')
        .replace(/&#214;/g, 'Ö').replace(/&#246;/g, 'ö')
        .replace(/&#350;/g, 'Ş').replace(/&#351;/g, 'ş')
        .replace(/&#220;/g, 'Ü').replace(/&#252;/g, 'ü')
        .toLowerCase()
      let isoDate = ''
      const dm = altTxt.match(/(\d{1,2})\s+([a-zçğıöşü]+)\s+(20\d{2})/)
      if (dm && TR_MONTHS_MAP[dm[2]]) {
        isoDate = `${dm[3]}-${TR_MONTHS_MAP[dm[2]]}-${String(parseInt(dm[1], 10)).padStart(2, '0')}`
      } else {
        const pm = imgPath.match(/resimler\/(20\d{2})-(\d{1,2})\/(\d{1,2})\//)
        if (pm) isoDate = `${pm[1]}-${String(pm[2]).padStart(2, '0')}-${String(pm[3]).padStart(2, '0')}`
      }
      if (!isoDate) continue
      if (!best || idNum > best.idNum) {
        best = { path: m[1], idNum, imgPath, isoDate }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://nigdegunaydin.com${best.path}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://nigdegunaydin.com/e-gazete/' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/pdf\s*:\s*['"]([^'"]+\.pdf)['"]/i) || dHtml.match(/(?:https?:\/\/nigdegunaydin\.com)?(\/resimler\/[^"'\s<>]+\.pdf)/i)
    if (!pdfM) return null
    const rawPdf = pdfM[1] || pdfM[0]
    const pdfUrl = rawPdf.startsWith('http') ? rawPdf : `https://nigdegunaydin.com${rawPdf.startsWith('/') ? '' : '/'}${rawPdf}`
    const rawThumb = best.imgPath.startsWith('http') ? best.imgPath : `https://nigdegunaydin.com${best.imgPath.startsWith('/') ? '' : '/'}${best.imgPath}`

    return {
      id: `nigdegunaydin_${best.idNum}`,
      name: 'Niğde Günaydın',
      title: 'Niğde Günaydın',
      date: formatTurkishDate(best.isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfUrl,
    }
  } catch (err) {
    console.warn('[gazeteler] fetchNigdeGunaydin hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** 66. Büyükliman Postası en güncel sayısını (Tam PDF) çeker. */
export async function fetchBuyuklimanPostasi() {
  try {
    const res = await fetch('https://www.buyuklimanpostasi.com/edergi', {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.buyuklimanpostasi.com/' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const linkRe = /href=["'](?:https?:\/\/www\.buyuklimanpostasi\.com)?(\/edergi\/(\d{2})(\d{2})(20\d{2})[^"'?#]*)["']/gi
    let best = null
    let m
    while ((m = linkRe.exec(html)) !== null) {
      const dd = Number(m[2])
      const mm = Number(m[3])
      const yy = m[4]
      if (mm < 1 || mm > 12 || dd < 1 || dd > 31) continue
      const isoDate = `${yy}-${m[3]}-${m[2]}`
      if (!best || isoDate > best.isoDate) {
        best = { href: m[1], isoDate }
      }
    }
    if (!best) return null

    const dRes = await fetch(`https://www.buyuklimanpostasi.com${best.href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.buyuklimanpostasi.com/edergi' },
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
    if (!pdfM) return null

    const detailImgM =
      dHtml.match(/https?:\/\/buyuklimanpostasicom\.teimg\.com\/(?:resize\/\d+x\d+\/)?buyuklimanpostasi-com\/uploads\/202[5-9]\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i) ||
      dHtml.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
    let rawThumb = detailImgM?.[1] || detailImgM?.[0] || ''
    if (/\/images\/banner\/|buyukliman-500\.jpg|\/uploads\/2024\/03\/b\.jpg/i.test(rawThumb)) {
      rawThumb = ''
    }
    rawThumb = rawThumb.replace(/\/resize\/\d+x\d+\//i, '/')

    return {
      id: `buyuklimanpostasi_${best.isoDate.replace(/-/g, '')}`,
      name: 'Büyükliman Postası',
      title: 'Büyükliman Postası',
      date: formatTurkishDate(best.isoDate),
      thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
      pdf: pdfM[0],
    }
  } catch (err) {
    console.warn('[gazeteler] fetchBuyuklimanPostasi hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

function resolveStarKibrisIsoFromLm(dayNum, lmMs) {
  if (!lmMs) return getTurkeyDate(0).iso
  for (const offsetHours of [3, 27, -21]) {
    const dt = new Date(lmMs + offsetHours * 3600 * 1000)
    if (dt.getUTCDate() === dayNum) {
      return dt.toISOString().slice(0, 10)
    }
  }
  return new Date(lmMs + 3 * 3600 * 1000).toISOString().slice(0, 10)
}

/** 67. Kıbrıs Star (starkibris.net) güncel sayısını taze sayfa doğrulamasıyla (JPG sayfalar) çeker. */
export async function fetchKibrisStar() {
  try {
    const res = await fetch('https://www.starkibris.net/egazete/egazete.asp', {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.starkibris.net/' },
    })
    if (!res.ok) return null
    const html = await res.text()

    const dayM = html.match(/images\/(\d{1,2})sayfa1\.jpg/i)
    if (!dayM) return null
    const dayNum = Number(dayM[1])

    const checkPageFresh = async (pageNo, refLmMs) => {
      const imgUrl = `https://www.starkibris.net/egazete/images/${dayNum}sayfa${pageNo}.jpg`
      const h = await fetch(imgUrl, {
        method: 'HEAD',
        headers: { 'User-Agent': UA, Referer: 'https://www.starkibris.net/egazete/egazete.asp' },
      }).catch(() => null)
      if (!h?.ok) return { ok: false, lmMs: 0, url: imgUrl }
      const lmStr = h.headers.get('last-modified')
      const lmMs = lmStr ? Date.parse(lmStr) : 0
      if (refLmMs && lmMs && Math.abs(lmMs - refLmMs) > 36 * 3600 * 1000) {
        return { ok: false, lmMs, url: imgUrl }
      }
      return { ok: true, lmMs, url: imgUrl }
    }

    const p1 = await checkPageFresh(1, 0)
    if (!p1.ok || !p1.lmMs) return null
    const p2 = await checkPageFresh(2, p1.lmMs)
    if (!p2.ok) return null

    // Sayı sonundaki eski aylardan kalma bayat sayfaları elemek için ikili arama
    let lo = 2
    let hi = 20
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      const probe = await checkPageFresh(mid, p1.lmMs)
      if (probe.ok) lo = mid
      else hi = mid - 1
    }

    const isoDate = resolveStarKibrisIsoFromLm(dayNum, p1.lmMs)
    const pages = []
    for (let p = 1; p <= lo; p++) {
      const fullUrl = `https://www.starkibris.net/egazete/images/${dayNum}sayfa${p}.jpg`
      pages.push({
        page: p,
        img: `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`,
        thumb: `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`,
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
  } catch (err) {
    console.warn('[gazeteler] fetchKibrisStar hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

const AKDENIZ_MONTH_LOC = {
  '01': 'ocakta', '02': 'subatta', '03': 'martta', '04': 'nisanda',
  '05': 'mayista', '06': 'haziranda', '07': 'temmuzda', '08': 'agustosta',
  '09': 'eylulde', '10': 'ekimde', '11': 'kasimda', '12': 'aralikta',
}

function parseAkdenizHtmlIssue(dHtml, fallbackIso, listHtml = '', href = '') {
  const pdfM = dHtml.match(/https?:\/\/[^"'\s<>]+\.pdf/i)
  if (!pdfM) return null
  const pdfUrl = pdfM[0]
  const pdfDateM = pdfUrl.match(/akdeniz-(\d{2})(\d{2})(20\d{2})\.pdf/i)
  const isoDate = pdfDateM ? `${pdfDateM[3]}-${pdfDateM[2]}-${pdfDateM[1]}` : fallbackIso
  if (!isoDate) return null

  const resizeM = dHtml.match(/https?:\/\/akdenizgazetesicom\.teimg\.com\/resize\/\d+x\d+\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i)
  const escHref = href ? href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : ''
  const listImgM = escHref && listHtml
    ? listHtml.match(new RegExp(`href=["'](?:https?:\\/\\/www\\.akdenizgazetesi\\.com)?${escHref}["'][\\s\\S]{0,400}?src=["'](https?:\\/\\/akdenizgazetesicom\\.teimg\\.com\\/[^"']+\\.(?:jpe?g|png|webp))["']`, 'i'))
    : null
  const uploadImgM = dHtml.match(/https?:\/\/akdenizgazetesicom\.teimg\.com\/(?:resize\/\d+x\d+\/)?akdenizgazetesi-com\/uploads\/20\d{2}\/\d{2}\/[^"'\s<>]+\.(?:jpe?g|png|webp)/i)
  let rawThumb = listImgM?.[1] || resizeM?.[0] || uploadImgM?.[0] || ''
  if (/favicon|akdeniz-gazete\.png/i.test(rawThumb)) rawThumb = resizeM?.[0] || listImgM?.[1] || ''
  rawThumb = rawThumb.replace(/\/resize\/\d+x\d+\//i, '/')

  return {
    id: `akdenizgazetesi_${isoDate.replace(/-/g, '')}`,
    name: 'Akdeniz Gazetesi',
    title: 'Akdeniz Gazetesi',
    date: formatTurkishDate(isoDate),
    thumb: rawThumb ? `/api/proxy-image?url=${encodeURIComponent(rawThumb)}` : '',
    pdf: pdfUrl,
  }
}

/**
 * Tevhid Dergisi (aylık) & Tevhid Çocuk Dergisi (2 aylık) en güncel tam sayılarını (PDF) çeker.
 * 1) Resmi dergi sayfalarından en yüksek sayı numaralı PDF + kapak + tarih/tema bilgisini ayıklar.
 * 2) Yeni sayı PDF sunucusuna önce yüklendiyse (issueNo + 1) HEAD kontrolüyle otomatik öne alır.
 */
async function fetchSingleTevhidDergi({ key, name, pageUrl, pdfDir, pdfSuffix, coverPrefix, baseIssue }) {
  const MONTH_TITLE = {
    OCAK: 'Ocak', SUBAT: 'Şubat', 'ŞUBAT': 'Şubat', MART: 'Mart', NISAN: 'Nisan', 'NİSAN': 'Nisan',
    MAYIS: 'Mayıs', HAZIRAN: 'Haziran', 'HAZİRAN': 'Haziran', TEMMUZ: 'Temmuz',
    AGUSTOS: 'Ağustos', 'AĞUSTOS': 'Ağustos', EYLUL: 'Eylül', 'EYLÜL': 'Eylül',
    EKIM: 'Ekim', 'EKİM': 'Ekim', KASIM: 'Kasım', ARALIK: 'Aralık',
  }
  const formatH5Date = (rawH5, issueNo) => {
    const clean = decodeEntities(String(rawH5 || '')).replace(/\s+/g, ' ').trim()
    const m = clean.match(/(20\d{2})\s+([A-ZÇĞİÖŞÜa-zçğıöşü-]+)\s+(\d+)\.?\s*Say[ıi]/i)
    if (m) {
      const year = m[1]
      const months = m[2]
        .split('-')
        .map((part) => {
          const up = part.toLocaleUpperCase('tr-TR')
          return MONTH_TITLE[up] || (part.charAt(0).toLocaleUpperCase('tr-TR') + part.slice(1).toLocaleLowerCase('tr-TR'))
        })
        .join('-')
      return `${months} ${year} · Sayı ${m[3]}`
    }
    return `Sayı ${issueNo}`
  }

  let bestNo = 0
  let bestPdf = ''
  let bestThumb = ''
  let bestDate = ''
  let bestSubtitle = ''

  try {
    const res = await fetch(pageUrl, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
      signal: AbortSignal.timeout(12000),
    })
    if (res.ok) {
      const html = await res.text()
      const pdfRe = new RegExp(`https:\\/\\/dergiler\\.tevhiddergisi\\.org\\.tr\\/${pdfDir}\\/(\\d+)_${pdfSuffix}\\.pdf`, 'gi')
      let m
      while ((m = pdfRe.exec(html)) !== null) {
        const no = Number(m[1])
        // 9000+ kodları özel dosya sayılarıdır (ör. 9902 Hakimiyet Dosyası); düzenli aylık/2 aylık sayıları seç
        if (no <= 0 || no >= 9000) continue
        if (no > bestNo) {
          bestNo = no
          bestPdf = m[0]
          const ctxStart = Math.max(0, m.index - 700)
          const ctxEnd = Math.min(html.length, m.index + 900)
          const ctx = html.slice(ctxStart, ctxEnd)
          const h5M = ctx.match(/<h5[^>]*>([^<]+)<\/h5>/i)
          const spanM = ctx.match(/<div class=["']mag-info-wrapper["'][^>]*>[\s\S]*?<h5[^>]*>[^<]+<\/h5>\s*<span[^>]*>([^<]+)<\/span>/i)
          bestDate = formatH5Date(h5M?.[1] || '', no)
          bestSubtitle = spanM?.[1] ? decodeEntities(spanM[1]).replace(/\s+/g, ' ').trim() : ''
          const covM = ctx.match(new RegExp(`https:\\/\\/tevhiddergisi\\.org\\.tr\\/wp-content\\/uploads\\/magazines\\/${coverPrefix}_${no}\\.(?:webp|jpe?g|png)`, 'i'))
          bestThumb = covM ? covM[0] : `https://tevhiddergisi.org.tr/wp-content/uploads/magazines/${coverPrefix}_${no}.webp`
        }
      }
    }
  } catch (err) {
    console.warn(`[gazeteler] ${name} sayfa hatasi:`, String(err?.message ?? err).slice(0, 90))
  }

  // Sayfa erişilemezse taban sayıdan başla; erişildiyse bir sonraki sayıyı (bestNo + 1) önceden kontrol et
  let probeNo = bestNo > 0 ? bestNo + 1 : baseIssue
  const maxProbe = probeNo + (bestNo > 0 ? 1 : 3)
  while (probeNo <= maxProbe) {
    const candPdf = `https://dergiler.tevhiddergisi.org.tr/${pdfDir}/${probeNo}_${pdfSuffix}.pdf`
    try {
      const hRes = await fetch(candPdf, {
        method: 'HEAD',
        headers: { 'User-Agent': UA },
        signal: AbortSignal.timeout(5000),
      })
      const ct = (hRes.headers.get('content-type') || '').toLowerCase()
      if (hRes.ok && (ct.includes('pdf') || ct.includes('octet-stream'))) {
        bestNo = probeNo
        bestPdf = candPdf
        bestThumb = `https://tevhiddergisi.org.tr/wp-content/uploads/magazines/${coverPrefix}_${probeNo}.webp`
        bestDate = `Sayı ${probeNo}`
        bestSubtitle = ''
        probeNo += 1
        continue
      }
    } catch {}
    break
  }

  if (!bestPdf || bestNo <= 0) return null
  return {
    id: `${key}_${bestNo}`,
    name,
    title: bestSubtitle ? `${name} — ${bestSubtitle}` : name,
    date: bestDate || `Sayı ${bestNo}`,
    thumb: bestThumb || `https://tevhiddergisi.org.tr/wp-content/uploads/magazines/${coverPrefix}_${bestNo}.webp`,
    pdf: bestPdf,
  }
}

export async function fetchTevhidDergiler() {
  const [td, tcd] = await Promise.all([
    fetchSingleTevhidDergi({
      key: 'tevhid_dergisi',
      name: 'Tevhid Dergisi',
      pageUrl: 'https://tevhiddergisi.org.tr/tevhid-dergisi/',
      pdfDir: 'td',
      pdfSuffix: 'Tevhid',
      coverPrefix: 'issue_td',
      baseIssue: 163,
    }).catch(() => null),
    fetchSingleTevhidDergi({
      key: 'tevhid_cocuk',
      name: 'Tevhid Çocuk Dergisi',
      pageUrl: 'https://tevhiddergisi.org.tr/tevhid-cocuk-dergisi/',
      pdfDir: 'tcd',
      pdfSuffix: 'Tevhid_Cocuk',
      coverPrefix: 'issue_tcd',
      baseIssue: 37,
    }).catch(() => null),
  ])
  return [td, tcd].filter(Boolean)
}

/** 68. Akdeniz Gazetesi en güncel sayısını (Tam PDF) çeker — her zaman gerçek PDF yılını doğrular. */
export async function fetchAkdenizGazetesi() {
  try {
    const trToday = getTurkeyDate(0).iso
    const [ty, tm, td] = trToday.split('-')

    // 1. Öncelik: /egazete/ listesindeki en yeni gerçek 2026+ sayıyı doğrudan çek (aynı günün 2025 slug'ına düşmez!)
    const res = await fetch('https://www.akdenizgazetesi.com/egazete/', {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.akdenizgazetesi.com/' },
    }).catch(() => null)
    if (res?.ok) {
      const html = await res.text()
      const linkRe = /href=["'](?:https?:\/\/www\.akdenizgazetesi\.com)?(\/egazete\/akdeniz-gazetesi-(\d{1,2})-([a-zçğıöşü]+?)(?:ta|te|da|de)-[^"'?#]+)["']/gi
      const candidates = []
      const seenHref = new Set()
      let m
      while ((m = linkRe.exec(html)) !== null) {
        const href = m[1]
        if (seenHref.has(href)) continue
        seenHref.add(href)
        const dd = Number(m[2])
        const rawMon = m[3].toLowerCase().replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
        const normMap = { ocak: '01', subat: '02', mart: '03', nisan: '04', mayis: '05', haziran: '06', temmuz: '07', agustos: '08', eylul: '09', ekim: '10', kasim: '11', aralik: '12' }
        const mo = normMap[rawMon] || TR_MONTHS_MAP[m[3].toLowerCase()]
        if (!mo) continue
        const chunk = html.slice(m.index, m.index + 450)
        const yrM = chunk.match(/uploads\/(20\d{2})\//)
        let yy = yrM ? Number(yrM[1]) : Number(ty)
        if (!yrM && Number(mo) > Number(tm) + 1) yy -= 1
        const isoDate = `${yy}-${mo}-${String(dd).padStart(2, '0')}`
        candidates.push({ href, isoDate })
      }
      candidates.sort((a, b) => b.isoDate.localeCompare(a.isoDate))
      for (const cand of candidates.slice(0, 3)) {
        const dRes = await fetch(`https://www.akdenizgazetesi.com${cand.href}`, {
          headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.akdenizgazetesi.com/egazete/' },
        }).catch(() => null)
        if (!dRes?.ok) continue
        const dHtml = await dRes.text()
        const parsed = parseAkdenizHtmlIssue(dHtml, cand.isoDate, html, cand.href)
        if (parsed) return parsed
      }
    }

    // 2. Yedek: Bugünün slug'larını (-3, -2, -1, '') dene ve PDF içindeki yılın bugünün yılıyla eşleştiğini doğrula
    const loc = AKDENIZ_MONTH_LOC[tm]
    if (loc) {
      const slugBase = `/egazete/akdeniz-gazetesi-${td}-${loc}-hangi-haberlere-yer-verdi`
      for (const suffix of ['-3', '-2', '-1', '']) {
        const path = `${slugBase}${suffix}`
        const dRes = await fetch(`https://www.akdenizgazetesi.com${path}`, {
          headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.akdenizgazetesi.com/egazete/' },
        }).catch(() => null)
        if (dRes?.ok) {
          const dHtml = await dRes.text()
          const parsed = parseAkdenizHtmlIssue(dHtml, trToday, '', path)
          if (parsed && parsed.pdf && (parsed.pdf.includes(`/${ty}/`) || parsed.pdf.includes(`${td}${tm}${ty}`))) {
            return parsed
          }
        }
      }
    }
    return null
  } catch (err) {
    console.warn('[gazeteler] fetchAkdenizGazetesi hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/** Eşzamanlı istek limitini aşmamak için görevleri küçük gruplar halinde çalıştırır */
async function batchAll(tasks, batchSize = 6) {
  const results = []
  for (let i = 0; i < tasks.length; i += batchSize) {
    const batch = tasks.slice(i, i + batchSize)
    const res = await Promise.all(batch.map((fn) => fn()))
    results.push(...res)
  }
  return results
}

/**
 * eGazeteleri ve eDergileri D1 önbelleğinden okur, 50 alt-istek sınırını aşmamak için 3 dalga (wave) halinde günceller.
 */
export async function getGazeteler(env, forceFresh = false, requestedWave = 0) {
  const CACHE_KEY = 'daily_gazeteler_v32_cache'
  const trNowDate = new Date(Date.now() + 3 * 3600 * 1000)
  const trHour = trNowDate.getUTCHours()
  const TTL_MS = trHour >= 6 && trHour <= 14 ? 5 * 60 * 1000 : 15 * 60 * 1000
  let cachedData = null
  const todayTr = formatTurkishDate(getTurkeyDate(0).iso)

  try {
    const row = await env.DB.prepare('SELECT value FROM system_settings WHERE key = ?')
      .bind(CACHE_KEY)
      .first()
    if (row?.value) {
      cachedData = JSON.parse(row.value)
      const age = Date.now() - (cachedData.timestamp || 0)
      const cachedTrIso = cachedData.data?.updated_at
        ? new Date(new Date(cachedData.data.updated_at).getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10)
        : ''
      const isSameDay = cachedTrIso === getTurkeyDate(0).iso
      const cachedNames = new Set((cachedData.data?.tam_sayi || []).map((g) => g.name))
      const cachedDergiNames = new Set((cachedData.data?.dergiler || []).map((d) => d.name))
      const anyNewWaveMissing =
        ['Büyükliman Postası', 'Kıbrıs Star', 'Akdeniz Gazetesi', 'Konya Pusula', 'Yarımada', 'Çökertme'].some((n) => !cachedNames.has(n)) ||
        ['Tevhid Dergisi', 'Tevhid Çocuk Dergisi'].some((n) => !cachedDergiNames.has(n))

      if (
        !forceFresh &&
        !requestedWave &&
        isSameDay &&
        age < TTL_MS &&
        !anyNewWaveMissing &&
        cachedData.data?.tam_sayi?.length >= 20
      ) {
        return cachedData.data
      }
    }
  } catch (err) {
    console.warn('[gazeteler] onbellek okuma hatasi:', String(err?.message ?? err).slice(0, 100))
  }

  const existingNames = new Set((cachedData?.data?.tam_sayi || []).map((g) => g.name))
  const existingDergiNames = new Set((cachedData?.data?.dergiler || []).map((d) => d.name))
  const wave1Missing = (cachedData?.data?.mansetler?.length || 0) < 30
  const wave2Missing = ['Öncü', 'Yeşil Giresun', 'Giresun İleri'].some((n) => !existingNames.has(n))
  const wave3Missing = ['Şok', 'İstiklal', 'Damga', 'Ege Telgraf', 'Hudut', 'Edirne Yenigün', 'Konya Yenigün'].some((n) => !existingNames.has(n))
  const wave4Missing = ['5 Ocak', 'Antalya Ekspres', 'Körfez Star', 'Telgraf', 'Kesin Karar', 'Günaydın', 'Alanya Postası', 'Alanya Türk', 'Toros'].some((n) => !existingNames.has(n)) || !existingDergiNames.has('Teori Dergisi')
  const wave5Missing =
    ['Afyon Şehir', 'Aksaray Egemen', 'Körfez Gazetesi', 'Lider Gazetesi', 'Batman Gazetesi', 'Pusula Gazetesi', 'Denizli Güneş', 'Merhaba Gazetesi', 'Kastamonu İstiklal'].some((n) => !existingNames.has(n)) ||
    ['Aynen Dergi', 'Şehir Kültür Sanat', 'Yeşilay Dergisi', 'Mavi Kırlangıç', 'Karanfil Dergisi', 'Tevhid Dergisi', 'Tevhid Çocuk Dergisi'].some((n) => !existingDergiNames.has(n))
  const wave6Missing = ['Gazete Kayseri', 'Muşkara Haber', 'Ürgüp Haber', 'Niğde Günaydın', 'Büyükliman Postası', 'Kıbrıs Star', 'Akdeniz Gazetesi', 'Çağdaş Burdur', "Burdur'un Gücü", 'Yeni Şafak', 'Konya Pusula', 'Yarımada', 'Çökertme'].some((n) => !existingNames.has(n))
  const waveTimestamps = { ...(cachedData?.waveTimestamps || {}) }
  const oldestWave = [1, 2, 3, 4, 5, 6].reduce((best, w) =>
    Number(waveTimestamps[w] || 0) < Number(waveTimestamps[best] || 0) ? w : best,
  1)
  const activeWave = [1, 2, 3, 4, 5, 6].includes(Number(requestedWave))
    ? Number(requestedWave)
    : !cachedData?.data?.tam_sayi?.length || wave1Missing
      ? 1
      : wave2Missing
        ? 2
        : wave3Missing
          ? 3
          : wave4Missing
            ? 4
            : wave5Missing
              ? 5
              : wave6Missing
                ? 6
                : oldestWave

  const prevMap = {}
  if (cachedData?.data?.mansetler) {
    for (const m of cachedData.data.mansetler) {
      if (m.slug && m.thumb) prevMap[m.slug] = m
    }
  }

  let mansetler = []
  let aksam = null, cumhuriyet = null, birgun = null, evrensel = null, sozcu = null, posta = null
  let aydinlik = null, turkgun = null, milligazete = null, yenicag = null, sonsoz = null, fanatik = null
  let analiz = null, anayurt = null, batmanSonsoz = null, baskent = null, gundem = null, kadikoy = null
  let oksijen = null, tunaydin = null, agos = null, yanki = null, ankaraUlus = null, istanbulGazetesi = null
  let guney = null, hurses = null, yeniAlanya = null, yozgatCamlik = null
  let egeTelgraf = null, hudut = null, edirneYenigun = null, konyaYenigun = null
  let sok = null, istiklal = null, damga = null
  let besOcak = null, antalyaEkspres = null, korfezStar = null, telgraf = null, kesinKarar = null
  let gunaydinAdana = null, alanyaPostasi = null, alanyaTurk = null, torosGazetesi = null
  let afyonSehir = null, aksarayEgemen = null, antalyaKorfez = null, liderGazete = null, batmanGazetesi = null, batmanPusula = null
  let denizliGunes = null, merhabaGazetesi = null, kastamonuIstiklal = null
  let gazeteKayseri = null, muskaraHaber = null, urgupHaber = null, nigdeGunaydin = null
  let buyuklimanPostasi = null, kibrisStar = null, akdenizGazetesi = null
  let cagdasBurdur = null, burdurunGucu = null, yeniSafak = null
  let konyaPusula = null, yarimada = null, cokertme = null
  let giresunOncu = null, yesilGiresun = null, giresunIleri = null
  let hakimiyet = null, corumhaber = null
  let somuncuDergiler = [], diyanetDergiler = [], tubitakDergiler = [], bilimkurguDergi = [], egitimStoreDergiler = [], teoriDergi = []
  let aynenDergi = null, sehirKulturDergi = null, pttDergisi = null, yesilayDergiler = [], karanfilDergi = null, tevhidDergiler = []

  if (activeWave === 1) {
    [
      mansetler,
      aksam,
      cumhuriyet,
      birgun,
      evrensel,
      sozcu,
      posta,
      oksijen,
      tunaydin,
      agos,
    ] = await batchAll([
      () => fetchMansetler(prevMap).catch(() => []),
      () => fetchAksam().catch(() => null),
      () => fetchCumhuriyet().catch(() => null),
      () => fetchBirgun().catch(() => null),
      () => fetchEvrensel().catch(() => null),
      () => fetchSozcu().catch(() => null),
      () => fetchPosta().catch(() => null),
      () => fetchOksijen(env).catch(() => null),
      () => fetchTunaydin().catch(() => null),
      () => fetchAgos().catch(() => null),
    ], 4)
  } else if (activeWave === 2) {
    [
      aydinlik,
      turkgun,
      milligazete,
      yenicag,
      sonsoz,
      fanatik,
      analiz,
      anayurt,
      batmanSonsoz,
      baskent,
      gundem,
      kadikoy,
      giresunOncu,
      yesilGiresun,
      giresunIleri,
    ] = await batchAll([
      () => fetchAydinlik().catch(() => null),
      () => fetchTurkgun().catch(() => null),
      () => fetchMilliGazete().catch(() => null),
      () => fetchYenicag().catch(() => null),
      () => fetchSonsoz().catch(() => null),
      () => fetchFanatik().catch(() => null),
      () => fetchAnaliz().catch(() => null),
      () => fetchAnayurt().catch(() => null),
      () => fetchBatmanSonsoz().catch(() => null),
      () => fetchBaskent().catch(() => null),
      () => fetchGundem().catch(() => null),
      () => fetchKadikoy().catch(() => null),
      () => fetchGiresunOncu().catch(() => null),
      () => fetchYesilGiresun().catch(() => null),
      () => fetchGiresunIleri().catch(() => null),
    ], 4)
  } else if (activeWave === 3) {
    [
      yanki,
      ankaraUlus,
      istanbulGazetesi,
      guney,
      hurses,
      yeniAlanya,
      yozgatCamlik,
      egeTelgraf,
      hudut,
      edirneYenigun,
      konyaYenigun,
      sok,
      istiklal,
      damga,
      hakimiyet,
      corumhaber,
    ] = await batchAll([
      () => fetchYanki().catch(() => null),
      () => fetchAnkaraUlus().catch(() => null),
      () => fetchIstanbulGazetesi().catch(() => null),
      () => fetchGuney().catch(() => null),
      () => fetchHurses().catch(() => null),
      () => fetchYeniAlanya().catch(() => null),
      () => fetchYozgatCamlik().catch(() => null),
      () => fetchEgeTelgraf().catch(() => null),
      () => fetchHudut().catch(() => null),
      () => fetchEdirneYenigun().catch(() => null),
      () => fetchKonyaYenigun().catch(() => null),
      () => fetchSok().catch(() => null),
      () => fetchIstiklal().catch(() => null),
      () => fetchDamga().catch(() => null),
      () => fetchHakimiyet().catch(() => null),
      () => fetchCorumHaber().catch(() => null),
    ], 5)
  } else if (activeWave === 4) {
    [
      besOcak,
      antalyaEkspres,
      korfezStar,
      telgraf,
      kesinKarar,
      gunaydinAdana,
      alanyaPostasi,
      alanyaTurk,
      torosGazetesi,
      egitimStoreDergiler,
      somuncuDergiler,
      diyanetDergiler,
      tubitakDergiler,
      bilimkurguDergi,
      teoriDergi,
    ] = await batchAll([
      () => fetch5Ocak().catch(() => null),
      () => fetchAntalyaEkspres().catch(() => null),
      () => fetchKorfezStar().catch(() => null),
      () => fetchTelgraf().catch(() => null),
      () => fetchKesinKarar().catch(() => null),
      () => fetchGunaydinAdana().catch(() => null),
      () => fetchAlanyaPostasi().catch(() => null),
      () => fetchAlanyaTurk().catch(() => null),
      () => fetchTorosGazetesi().catch(() => null),
      () => fetchEgitimStoreDergiler().catch(() => []),
      () => fetchSomuncuDergiler().catch(() => []),
      () => fetchDiyanetDergiler().catch(() => []),
      () => fetchTubitakDergiler().catch(() => []),
      () => fetchBilimkurguDergisi().catch(() => []),
      () => fetchTeoriDergisi().catch(() => []),
    ], 5)
  } else if (activeWave === 5) {
    [
      afyonSehir,
      aksarayEgemen,
      antalyaKorfez,
      liderGazete,
      batmanGazetesi,
      batmanPusula,
      denizliGunes,
      merhabaGazetesi,
      kastamonuIstiklal,
      aynenDergi,
      sehirKulturDergi,
      pttDergisi,
      yesilayDergiler,
      karanfilDergi,
      tevhidDergiler,
    ] = await batchAll([
      () => fetchAfyonSehir().catch(() => null),
      () => fetchAksarayEgemen().catch(() => null),
      () => fetchAntalyaKorfez().catch(() => null),
      () => fetchLiderGazete().catch(() => null),
      () => fetchBatmanGazetesi().catch(() => null),
      () => fetchBatmanPusula().catch(() => null),
      () => fetchDenizliGunes().catch(() => null),
      () => fetchMerhabaGazetesi().catch(() => null),
      () => fetchKastamonuIstiklal().catch(() => null),
      () => fetchAynenDergi().catch(() => null),
      () => fetchSehirKulturSanat().catch(() => null),
      () => fetchPttDergisi().catch(() => null),
      () => fetchYesilayDergiler().catch(() => []),
      () => fetchKaranfilDergi().catch(() => null),
      () => fetchTevhidDergiler().catch(() => []),
    ], 4)
  } else {
    [
      gazeteKayseri,
      muskaraHaber,
      urgupHaber,
      nigdeGunaydin,
      buyuklimanPostasi,
      kibrisStar,
      akdenizGazetesi,
      cagdasBurdur,
      burdurunGucu,
      kesinKarar,
      yeniSafak,
      konyaPusula,
      yarimada,
      cokertme,
    ] = await batchAll([
      () => fetchGazeteKayseri().catch(() => null),
      () => fetchMuskaraHaber().catch(() => null),
      () => fetchUrgupHaber().catch(() => null),
      () => fetchNigdeGunaydin().catch(() => null),
      () => fetchBuyuklimanPostasi().catch(() => null),
      () => fetchKibrisStar().catch(() => null),
      () => fetchAkdenizGazetesi().catch(() => null),
      () => fetchCagdasBurdur().catch(() => null),
      () => fetchBurdurunGucu().catch(() => null),
      () => fetchKesinKarar().catch(() => null),
      () => fetchYeniSafak().catch(() => null),
      () => fetchKonyaPusula().catch(() => null),
      () => fetchYarimada().catch(() => null),
      () => fetchCokertme().catch(() => null),
    ], 4)
  }

  const tamSayiList = [
    aksam || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Akşam') || FALLBACK_AKSAM,
    cumhuriyet || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Cumhuriyet'),
    birgun || cachedData?.data?.tam_sayi?.find((g) => g.name === 'BirGün'),
    evrensel || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Evrensel'),
    sozcu || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Sözcü'),
    posta || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Posta'),
    aydinlik || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Aydınlık'),
    turkgun || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Türkgün'),
    milligazete || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Milli Gazete'),
    yenicag || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Yeniçağ'),
    sonsoz || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Sonsöz'),
    fanatik || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Fanatik'),
    analiz || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Analiz'),
    anayurt || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Anayurt'),
    batmanSonsoz || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Batman Sonsöz'),
    baskent || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Başkent'),
    gundem || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Gündem'),
    kadikoy || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Kadıköy'),
    oksijen || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Oksijen'),
    tunaydin || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Tünaydın'),
    agos || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Agos') || FALLBACK_AGOS,
    (yanki?.pages?.length >= 2 ? yanki : (cachedData?.data?.tam_sayi?.find((g) => g.name === 'Yankı') || FALLBACK_YANKI)),
    ankaraUlus || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Ankara Ulus'),
    istanbulGazetesi || cachedData?.data?.tam_sayi?.find((g) => g.name === 'İstanbul'),
    guney || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Güney'),
    hurses || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Hürses') || FALLBACK_HURSES,
    yeniAlanya || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Yeni Alanya'),
    yozgatCamlik || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Yozgat Çamlık'),
    egeTelgraf || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Ege Telgraf'),
    hudut || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Hudut'),
    edirneYenigun || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Edirne Yenigün'),
    konyaYenigun || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Konya Yenigün'),
    sok || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Şok'),
    istiklal || cachedData?.data?.tam_sayi?.find((g) => g.name === 'İstiklal'),
    damga || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Damga'),
    besOcak || cachedData?.data?.tam_sayi?.find((g) => g.name === '5 Ocak'),
    antalyaEkspres || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Antalya Ekspres'),
    korfezStar || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Körfez Star'),
    telgraf || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Telgraf'),
    gunaydinAdana || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Günaydın'),
    alanyaPostasi || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Alanya Postası'),
    alanyaTurk || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Alanya Türk'),
    torosGazetesi || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Toros'),
    giresunOncu || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Öncü'),
    yesilGiresun || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Yeşil Giresun'),
    giresunIleri || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Giresun İleri'),
    hakimiyet || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Hakimiyet'),
    (corumhaber?.pdf ? corumhaber : (cachedData?.data?.tam_sayi?.find((g) => g.name === 'Çorum Haber') || FALLBACK_CORUMHABER)),
    kesinKarar || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Kesin Karar'),
    afyonSehir || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Afyon Şehir'),
    aksarayEgemen || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Aksaray Egemen'),
    antalyaKorfez || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Körfez Gazetesi'),
    liderGazete || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Lider Gazetesi'),
    batmanGazetesi || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Batman Gazetesi'),
    batmanPusula || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Pusula Gazetesi'),
    denizliGunes || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Denizli Güneş'),
    merhabaGazetesi || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Merhaba Gazetesi'),
    kastamonuIstiklal || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Kastamonu İstiklal'),
    gazeteKayseri || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Gazete Kayseri'),
    muskaraHaber || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Muşkara Haber'),
    urgupHaber || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Ürgüp Haber'),
    nigdeGunaydin || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Niğde Günaydın'),
    buyuklimanPostasi || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Büyükliman Postası'),
    kibrisStar || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Kıbrıs Star'),
    akdenizGazetesi || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Akdeniz Gazetesi'),
    cagdasBurdur || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Çağdaş Burdur'),
    burdurunGucu || cachedData?.data?.tam_sayi?.find((g) => g.name === "Burdur'un Gücü"),
    yeniSafak || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Yeni Şafak'),
    konyaPusula || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Konya Pusula'),
    yarimada || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Yarımada'),
    cokertme || cachedData?.data?.tam_sayi?.find((g) => g.name === 'Çökertme'),
  ]
    .filter((g) => g && (g.pdf || (Array.isArray(g.pages) && g.pages.length > 0)))
    .map(sanitizeTamSayiItem)

  const prevDergiler = cachedData?.data?.dergiler || []
  const wave4Dergiler = activeWave === 4
    ? [
        ...(somuncuDergiler.length ? somuncuDergiler : prevDergiler.filter((d) => /Somuncu/i.test(d.name))),
        ...(diyanetDergiler.length ? diyanetDergiler : prevDergiler.filter((d) => /Diyanet|Cim|Geçerken/i.test(d.name))),
        ...(tubitakDergiler.length ? tubitakDergiler : prevDergiler.filter((d) => /Bilim|Meraklı/i.test(d.name) && !/Bilimkurgu/i.test(d.name))),
        ...(bilimkurguDergi.length ? bilimkurguDergi : prevDergiler.filter((d) => /Bilimkurgu/i.test(d.name))),
        ...(teoriDergi.length ? teoriDergi : prevDergiler.filter((d) => /Teori/i.test(d.name))),
        ...(egitimStoreDergiler.length ? egitimStoreDergiler : prevDergiler.filter((d) => /egitim\.store/i.test(d.pdf || ''))),
      ]
    : prevDergiler.filter((d) => !['Aynen Dergi', 'Şehir Kültür Sanat', 'PTT Dergisi', 'Yeşilay Dergisi', 'Mavi Kırlangıç', 'Karanfil Dergisi', 'Tevhid Dergisi', 'Tevhid Çocuk Dergisi'].includes(d.name))

  const wave5Dergiler = activeWave === 5
    ? [
        aynenDergi || prevDergiler.find((d) => d.name === 'Aynen Dergi'),
        sehirKulturDergi || prevDergiler.find((d) => d.name === 'Şehir Kültür Sanat'),
        pttDergisi || prevDergiler.find((d) => d.name === 'PTT Dergisi'),
        ...(yesilayDergiler.length
          ? yesilayDergiler
          : prevDergiler.filter((d) => d.name === 'Yeşilay Dergisi' || d.name === 'Mavi Kırlangıç')),
        karanfilDergi || prevDergiler.find((d) => d.name === 'Karanfil Dergisi'),
        ...(tevhidDergiler.length
          ? tevhidDergiler
          : prevDergiler.filter((d) => d.name === 'Tevhid Dergisi' || d.name === 'Tevhid Çocuk Dergisi')),
      ]
    : prevDergiler.filter((d) => ['Aynen Dergi', 'Şehir Kültür Sanat', 'PTT Dergisi', 'Yeşilay Dergisi', 'Mavi Kırlangıç', 'Karanfil Dergisi', 'Tevhid Dergisi', 'Tevhid Çocuk Dergisi'].includes(d.name))

  const dergilerList = [...wave4Dergiler, ...wave5Dergiler].filter(Boolean)

  const payload = {
    tam_sayi: tamSayiList,
    mansetler: mansetler.length ? mansetler : (cachedData?.data?.mansetler || Object.values(FALLBACK_MANSETLER)),
    dergiler: dergilerList.length ? dergilerList : [FALLBACK_YBKY],
    updated_at: new Date().toISOString(),
  }

  // D1'e kaydet
  try {
    const nowTs = Date.now()
    waveTimestamps[activeWave] = nowTs
    await env.DB.prepare(
      `INSERT INTO system_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
      .bind(CACHE_KEY, JSON.stringify({ timestamp: nowTs, lastWave: activeWave, waveTimestamps, data: payload }))
      .run()
  } catch (err) {
    console.warn('[gazeteler] onbellek yazma hatasi:', String(err?.message ?? err).slice(0, 100))
  }

  return payload
}

/**

 * GZT (gazetemanset.gzt.com) üzerinden günün tüm ulusal gazete manşetlerini çeker.

 * D1 system_settings tablosunda günlük önbelleğe alınır.

 */

export async function getGztMansetler(env) {

  const now = new Date()

  const y = now.getFullYear()

  const m = String(now.getMonth() + 1).padStart(2, '0')

  const d = String(now.getDate()).padStart(2, '0')

  const dateStr = `${y}-${m}-${d}`

  const formattedDate = formatTurkishDate(dateStr)

  const fileName = `ZEN Gazete Manşetleri - ${formattedDate}.pdf`

  const CACHE_KEY = `gzt_mansetler_${dateStr}`

  // 1. D1 önbellek kontrolü

  try {

    const row = await env.DB.prepare('SELECT value FROM system_settings WHERE key = ?')

      .bind(CACHE_KEY)

      .first()

    if (row?.value) {

      const parsed = JSON.parse(row.value)

      if (Array.isArray(parsed.newspapers) && parsed.newspapers.length > 0) {

        return parsed

      }

    }

  } catch {}

  // 2. GZT sayfasından canlı çekim

  try {

    const res = await fetch('https://gazetemanset.gzt.com/', {

      headers: {

        'User-Agent': UA,

        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',

        'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',

      },

    })

    if (!res.ok) throw new Error(`GZT HTTP ${res.status}`)

    const html = await res.text()

    const articles = html.split('<article class="newspaper-headline-card">').slice(1)

    const items = []

    for (const art of articles) {

      const content = art.split('</article>')[0]

      const srcM = content.match(/src=["']([^"']+)["']/)

      const nameM = content.match(/<span class="newspaper-headline-card-name-line">([^<]+)<\/span>/)

      const altM = content.match(/alt=["']([^"']*)["']/)

      let name = nameM ? nameM[1].trim() : altM ? altM[1].split('Gazetesi')[0].trim() : 'Gazete'

      name = name

        .replace(/&#39;/g, "'")

        .replace(/&quot;/g, '"')

        .replace(/&amp;/g, '&')

        .replace(/&nbsp;/g, ' ')

      const imgSrc = srcM ? srcM[1] : ''

      if (imgSrc && imgSrc.startsWith('http')) {

        items.push({

          id: items.length + 1,

          name,

          imgSrc,

        })

      }

    }

    const result = {

      success: true,

      date: dateStr,

      formattedDate,

      fileName,

      count: items.length,

      newspapers: items,

    }

    if (items.length > 0) {

      try {

        await env.DB.prepare(

          `INSERT INTO system_settings (key, value) VALUES (?, ?)

           ON CONFLICT(key) DO UPDATE SET value = excluded.value`,

        )

          .bind(CACHE_KEY, JSON.stringify(result))

          .run()

      } catch {}

    }

    return result

  } catch (err) {

    console.error('[gzt-mansetler] Canli tarama hatasi:', err)

    return {

      success: false,

      error: String(err?.message ?? err),

      date: dateStr,

      formattedDate,

      fileName,

      count: 0,

      newspapers: [],

    }

  }

}

function parseKadrajCards(chunk) {
  const items = []
  const seen = new Set()
  const cardRe = /<a[^>]+href=["']([^"']+)["'][^>]*data-hp-nph-full=["']([^"']+)["'][^>]*data-hp-nph-name=["']([^"']+)["'][^>]*>[\s\S]*?<img[^>]+src=["']([^"']+)["']/gi
  let m
  while ((m = cardRe.exec(chunk)) !== null) {
    const full = m[2]
    const name = decodeEntities(m[3]).trim()
    const thumb = m[4]
    if (!full || !name || seen.has(full)) continue
    seen.add(full)
    items.push({ name, full, thumb })
  }
  return items
}

function decodeEntities(str) {
  return String(str || '')
    .replace(/&#(\d+);/g, (_, dec) => {
      const n = parseInt(dec, 10)
      return Number.isFinite(n) ? String.fromCharCode(n) : _
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const n = parseInt(hex, 16)
      return Number.isFinite(n) ? String.fromCharCode(n) : _
    })
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

/**
 * Çağdaş Burdur ve Burdur'un Gücü (aynı Next.js platformu: cagdasburdur.com)
 * İki yayın kesin olarak birbirinden ayrı URL kalıpları ve __NEXT_DATA__ sayfa dizisinden çekilir.
 */
async function fetchCagdasBurdurPublication(isBurdurunGucu) {
  try {
    const listUrl = isBurdurunGucu
      ? 'https://www.cagdasburdur.com/gazete?yayin=burdurun-gucu-gazetesi'
      : 'https://www.cagdasburdur.com/gazete'
    const listRes = await fetch(listUrl, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
      signal: AbortSignal.timeout(10000),
    })
    if (!listRes.ok) return null
    const listHtml = await listRes.text()

    const linkRe = isBurdurunGucu
      ? /href=["'](\/gazete\/burdurun-gucu-gazetesi-(\d{4}-\d{2}-\d{2}))["']/gi
      : /href=["'](\/gazete\/(\d{4}-\d{2}-\d{2}))["']/gi

    let bestHref = ''
    let bestIso = ''
    let lm
    while ((lm = linkRe.exec(listHtml)) !== null) {
      const href = lm[1]
      const iso = lm[2]
      if (!bestIso || iso > bestIso) {
        bestIso = iso
        bestHref = href
      }
    }
    if (!bestHref || !bestIso) return null

    const dRes = await fetch(`https://www.cagdasburdur.com${bestHref}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
      signal: AbortSignal.timeout(10000),
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const nextDataM = dHtml.match(/<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)
    if (!nextDataM) return null
    const nextJson = JSON.parse(nextDataM[1])

    // JSON ağacı içinde `order` + `imageId` içeren aktif gazete sayfa dizisini bul
    const findOrderedPages = (node) => {
      if (!node || typeof node !== 'object') return null
      if (Array.isArray(node)) {
        if (
          node.length >= 2 &&
          node.every((el) => el && typeof el === 'object' && typeof el.order === 'number' && el.imageId && typeof el.imageId === 'object')
        ) {
          return node
        }
        for (const el of node) {
          const found = findOrderedPages(el)
          if (found) return found
        }
        return null
      }
      for (const k of Object.keys(node)) {
        const found = findOrderedPages(node[k])
        if (found) return found
      }
      return null
    }

    const rawPages = findOrderedPages(nextJson)
    if (!rawPages || rawPages.length < 2) return null

    const sorted = [...rawPages].sort((a, b) => (a.order || 0) - (b.order || 0))
    const pages = []
    for (let i = 0; i < sorted.length; i++) {
      const imgObj = sorted[i]?.imageId
      if (!imgObj) continue
      const folder = String(imgObj.folder || '/gazete').replace(/\/+$/, '')
      const file = imgObj.meta?.webp || imgObj.name
      if (!file) continue
      const fullUrl = `https://cdn.cagdasburdur.com${folder}/${file}`
      pages.push({ page: i + 1, img: fullUrl, thumb: fullUrl })
    }
    if (pages.length < 2) return null

    const displayDate = formatTurkishDate(bestIso)
    return {
      id: isBurdurunGucu ? `burdurungucu_${bestIso}` : `cagdasburdur_${bestIso}`,
      name: isBurdurunGucu ? "Burdur'un Gücü" : 'Çağdaş Burdur',
      title: isBurdurunGucu ? "Burdur'un Gücü Gazetesi" : 'Çağdaş Burdur Gazetesi',
      date: displayDate,
      thumb: pages[0].thumb,
      pages,
      pageCount: pages.length,
    }
  } catch (err) {
    console.warn(`[gazeteler] ${isBurdurunGucu ? 'Burdurun Gucu' : 'Cagdas Burdur'} hatasi:`, String(err?.message ?? err).slice(0, 100))
    return null
  }
}

export async function fetchCagdasBurdur() {
  return fetchCagdasBurdurPublication(false)
}

export async function fetchBurdurunGucu() {
  return fetchCagdasBurdurPublication(true)
}

/**
 * Yeni Şafak günlük çok sayfalı baskısı (yenisafak.com aylık fotoğraf galerisi sitemap'i).
 * /galeri/gundem/ + 01:00–05:59 (+03:00) baskı aktarımı adaylarından kesin gazete galerisini bulur
 * ve yalnızca tam boyutlu (1858x3000 px) `gallery-modal-figure` görsellerini çıkarır.
 */
export async function fetchYeniSafak() {
  try {
    const today = getTurkeyDate(0)
    const prev = getTurkeyDate(-3)
    const months = [...new Set([today.iso.slice(0, 7), prev.iso.slice(0, 7)])]

    for (const ym of months) {
      const smRes = await fetch(`https://www.yenisafak.com/sitemap/photo-gallery/${ym}`, {
        headers: { 'User-Agent': UA, Accept: 'application/xml,text/xml,*/*' },
        signal: AbortSignal.timeout(9000),
      })
      if (!smRes.ok) continue
      const xml = await smRes.text()
      const urlRe = /<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/gi
      const candidates = []
      let m
      while ((m = urlRe.exec(xml)) !== null) {
        const loc = m[1].trim()
        const lm = m[2].trim()
        if (!loc.includes('/galeri/gundem/')) continue
        if (!/T0[1-5]:/.test(lm)) continue
        candidates.push({ iso: lm.slice(0, 10), lm, loc })
      }
      candidates.sort((a, b) => b.lm.localeCompare(a.lm))

      // En güncel adayları kontrol et (en fazla 6 istek ile hız ve CPU sınırı korunur)
      for (const cand of candidates.slice(0, 6)) {
        const gRes = await fetch(cand.loc, {
          headers: { 'User-Agent': UA, Accept: 'text/html' },
          signal: AbortSignal.timeout(8000),
        }).catch(() => null)
        if (!gRes || !gRes.ok) continue
        const html = await gRes.text()
        if (
          !html.includes('Yeni Şafak Gazetesi') &&
          !html.includes('sayısına hoş geldiniz') &&
          !html.includes('birinci sayfasında')
        ) {
          continue
        }

        const dtM = html.match(/name=["']datePublished["'][^>]+content=["'](\d{4}-\d{2}-\d{2})/i)
        const isoDate = dtM ? dtM[1] : cand.iso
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
        if (pages.length >= 2) {
          return {
            id: `yenisafak_${isoDate}`,
            name: 'Yeni Şafak',
            title: 'Yeni Şafak Gazetesi',
            date: formatTurkishDate(isoDate),
            thumb: pages[0].thumb,
            pages,
            pageCount: pages.length,
          }
        }
      }
    }
    return null
  } catch (err) {
    console.warn('[gazeteler] Yeni Safak hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/**
 * Pusula Gazetesi (Konya — haftalık, pusulahaber.com.tr/egazete)
 * Güncel sayıyı tüm JPG sayfalarıyla (genellikle 12-13 sayfa) çeker.
 */
export async function fetchKonyaPusula() {
  const MONTH_MAP = {
    ocak: '01', subat: '02', mart: '03', nisan: '04', mayis: '05', haziran: '06',
    temmuz: '07', agustos: '08', eylul: '09', ekim: '10', kasim: '11', aralik: '12',
  }
  try {
    const res = await fetch('https://www.pusulahaber.com.tr/egazete/pusula-gazetesi-1.htm', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return null
    const html = await res.text()
    const m = html.match(/href=["'](\/egazete\/pusula-gazetesi\/([^"']+-(\d+))\.htm)["']/i)
    if (!m) return null
    const href = m[1]
    const slugPart = m[2].toLowerCase()
    const issueId = m[3]

    const curYear = Number(getTurkeyDate(0).iso.slice(0, 4))
    let isoDate = getTurkeyDate(0).iso
    const dm = slugPart.match(/(\d{1,2})-(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)(?:-(\d{4}))?/)
    if (dm && MONTH_MAP[dm[2]]) {
      const yr = dm[3] ? Number(dm[3]) : curYear
      isoDate = `${yr}-${MONTH_MAP[dm[2]]}-${String(dm[1]).padStart(2, '0')}`
    }

    const dRes = await fetch(`https://www.pusulahaber.com.tr${href}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: 'https://www.pusulahaber.com.tr/egazete/pusula-gazetesi-1.htm' },
      signal: AbortSignal.timeout(10000),
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()
    const imgMatches = [...dHtml.matchAll(new RegExp(`https:\\/\\/d\\.pusulahaber\\.com\\.tr\\/gazette\\/${issueId}\\/(\\d+)\\.jpg`, 'gi'))]
    const pageNums = [...new Set(imgMatches.map((x) => Number(x[1])).filter((n) => n > 0))].sort((a, b) => a - b)
    if (pageNums.length === 0) return null

    const pages = pageNums.map((p) => ({
      page: p,
      img: `https://d.pusulahaber.com.tr/gazette/${issueId}/${p}.jpg`,
      thumb: `https://d.pusulahaber.com.tr/gazette/${issueId}/${p}_s.jpg`,
    }))
    return {
      id: `konyapusula_${issueId}`,
      name: 'Konya Pusula',
      title: 'Pusula Gazetesi (Konya)',
      date: formatTurkishDate(isoDate),
      thumb: `https://d.pusulahaber.com.tr/gazette/${issueId}/1.jpg`,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn('[gazeteler] Konya Pusula hatasi:', String(err?.message ?? err).slice(0, 100))
    return null
  }
}

/**
 * KurumsalX / wow_book e-Gazete platformu (Yarımada ve Çökertme — Muğla/Bodrum).
 * Sayı sayfasında doğrudan PDF varsa PDF, yoksa `<div id="book">` içindeki tüm sayfa görsellerini döner.
 */
async function fetchKurumsalxGazete({ idPrefix, name, title, baseUrl }) {
  try {
    const res = await fetch(`${baseUrl}/e-gazete/`, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return null
    const html = await res.text()
    const cardRe = /<a[^>]+href=["']?(\/e-gazete\/(\d+-\d+))["']?[^>]*>[\s\S]*?<img[^>]+src=['"]([^'"]+)['"][\s\S]*?<\/a>/i
    const m = html.match(cardRe)
    if (!m) return null
    const issuePath = m[1]
    const issueId = m[2]
    const rawThumb = m[3]
    const thumb = rawThumb.startsWith('http') ? rawThumb : `${baseUrl}${rawThumb}`

    let isoDate = getTurkeyDate(0).iso
    const pathDate = rawThumb.match(/\/resimler\/(\d{4})-(\d{2})\/(\d{2})\//)
    if (pathDate) {
      isoDate = `${pathDate[1]}-${pathDate[2]}-${pathDate[3]}`
    } else {
      const h3Date = m[0].match(/(\d{2})\.(\d{2})\.(\d{4})/)
      if (h3Date) isoDate = `${h3Date[3]}-${h3Date[2]}-${h3Date[1]}`
    }

    const dRes = await fetch(`${baseUrl}${issuePath}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', Referer: `${baseUrl}/e-gazete/` },
      signal: AbortSignal.timeout(10000),
    })
    if (!dRes.ok) return null
    const dHtml = await dRes.text()

    const pdfM = dHtml.match(/pdf\s*:\s*['"]([^'"]+\.pdf)['"]/i)
    if (pdfM) {
      const pdfUrl = pdfM[1].startsWith('http') ? pdfM[1] : `${baseUrl}${pdfM[1]}`
      return {
        id: `${idPrefix}_${issueId}`,
        name,
        title,
        date: formatTurkishDate(isoDate),
        thumb,
        pdf: pdfUrl,
      }
    }

    const bookMatch = dHtml.match(/<div[^>]+id=["']book["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/i)
    const bookChunk = bookMatch ? bookMatch[1] : dHtml
    const imgs = [...bookChunk.matchAll(/<img[^>]+src=["'](\/resimler\/[^"']+\.(?:webp|jpg|jpeg|png))["']/gi)]
      .map((x) => `${baseUrl}${x[1]}`)
    const uniqueImgs = [...new Set(imgs)]
    if (uniqueImgs.length === 0) return null

    const pages = uniqueImgs.map((u, idx) => ({ page: idx + 1, img: u, thumb: u }))
    return {
      id: `${idPrefix}_${issueId}`,
      name,
      title,
      date: formatTurkishDate(isoDate),
      thumb: uniqueImgs[0] || thumb,
      pdf: '',
      pageCount: pages.length,
      pages,
    }
  } catch (err) {
    console.warn(`[gazeteler] ${name} hatasi:`, String(err?.message ?? err).slice(0, 100))
    return null
  }
}

export async function fetchYarimada() {
  return fetchKurumsalxGazete({
    idPrefix: 'yarimada',
    name: 'Yarımada',
    title: 'Yarımada Gazetesi (Bodrum)',
    baseUrl: 'https://yarimadagazetesi.com',
  })
}

export async function fetchCokertme() {
  return fetchKurumsalxGazete({
    idPrefix: 'cokertme',
    name: 'Çökertme',
    title: 'Çökertme Gazetesi (Bodrum)',
    baseUrl: 'https://cokertmegazetesi.com',
  })
}

/**
 * Kadraj Dergisi / HaberPanelim üzerinden tüm ulusal gazete manşetlerini ve 81 il + Kıbrıs listesini döner.
 */
export async function getMansetlerIndex(env, forceFresh = false) {
  const CACHE_KEY = 'kadraj_mansetler_index_v2'
  const TTL_MS = 60 * 60 * 1000
  const trDate = getTurkeyDate(0)
  const todayIso = trDate.iso

  if (!forceFresh && env?.DB) {
    try {
      const row = await env.DB.prepare('SELECT value FROM system_settings WHERE key = ?').bind(CACHE_KEY).first()
      if (row?.value) {
        const parsed = JSON.parse(row.value)
        if (parsed.iso === todayIso && Date.now() - (parsed.ts || 0) < TTL_MS && parsed.data?.national?.length) {
          return parsed.data
        }
      }
    } catch {}
  }

  const res = await fetch('https://www.kadrajdergisi.com/gazeteler/', {
    headers: { 'User-Agent': UA, Accept: 'text/html' },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const html = await res.text()

  const natIdx = html.indexOf('hp-nph-group--national')
  const natChunk = natIdx >= 0 ? html.slice(natIdx) : html
  const national = parseKadrajCards(natChunk)

  const cities = []
  const seenSlugs = new Set()
  const optRe = /<option[^>]+value=["'](\d+)["'][^>]*data-href=["']([^"']+)["'][^>]*>([^<]+)<\/option>/gi
  let om
  while ((om = optRe.exec(html)) !== null) {
    const slug = om[2].split('/').filter(Boolean).pop()
    const name = decodeEntities(om[3]).trim()
    if (!slug || !name || seenSlugs.has(slug)) continue
    seenSlugs.add(slug)
    cities.push({ id: om[1], name, slug })
  }
  if (!seenSlugs.has('kibris-yerel-gazeteleri')) {
    seenSlugs.add('kibris-yerel-gazeteleri')
    cities.push({ id: 'kibris', name: 'Kıbrıs', slug: 'kibris-yerel-gazeteleri' })
  }
  cities.sort((a, b) => a.name.localeCompare(b.name, 'tr'))

  let displayDate = formatTurkishDate(todayIso)
  const dMatch = (national[0]?.full || '').match(/[?&]d=(\d{4})(\d{2})(\d{2})/)
  if (dMatch) {
    displayDate = formatTurkishDate(`${dMatch[1]}-${dMatch[2]}-${dMatch[3]}`)
  }

  const data = {
    date: displayDate,
    national,
    cities,
    updatedAt: new Date().toISOString(),
  }

  if (env?.DB && national.length > 0) {
    try {
      await env.DB.prepare(
        `INSERT INTO system_settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      )
        .bind(CACHE_KEY, JSON.stringify({ ts: Date.now(), iso: todayIso, data }))
        .run()
    } catch {}
  }

  return data
}

const HAMLE_CITY_SLUG_OVERRIDES = {
  afyonkarahisar: 'afyon',
  kahramanmaras: 'kahramanmaras',
  sanliurfa: 'sanliurfa',
}

function normalizeMansetTitleKey(raw) {
  return String(raw || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/\bgazetesi\b|\bgazete\b|\bhaber\b/g, '')
    .replace(/[^a-z0-9]/g, '')
}

function formatHamleDisplayName(raw) {
  const clean = decodeEntities(raw).replace(/\s+/g, ' ').trim()
  if (!clean) return ''
  // Tümü büyük harf olan başlıkları okunaklı Başlık Düzeni'ne çevir
  if (clean === clean.toLocaleUpperCase('tr-TR') && clean.length > 3) {
    return clean
      .toLocaleLowerCase('tr-TR')
      .split(' ')
      .map((w) => (w ? w[0].toLocaleUpperCase('tr-TR') + w.slice(1) : ''))
      .join(' ')
  }
  return clean
}

async function fetchGazeteHamleCityItems(cleanCitySlug, todayIso) {
  const baseCity = cleanCitySlug.replace(/-yerel-gazeteleri$/, '')
  const hamleSlug = HAMLE_CITY_SLUG_OVERRIDES[baseCity] || baseCity
  const compactDate = todayIso.replace(/-/g, '')
  try {
    const res = await fetch(`https://www.gazetehamle.com.tr/gazeteler/${hamleSlug}/`, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
      signal: AbortSignal.timeout(7000),
    })
    if (!res.ok) return []
    const html = await res.text()
    const out = []
    const seenCodes = new Set()
    const cardRe = /<div class="item">[\s\S]*?<a[^>]+href=["']([^"']*gazete\.php\?i=(YYN-\d+))["'][\s\S]*?<div class="title">([^<]+)<\/div>/gi
    let m
    while ((m = cardRe.exec(html)) !== null) {
      const code = m[2].toLowerCase()
      const name = formatHamleDisplayName(m[3])
      if (!name || /gazeteadi|white_thumb/i.test(name) || seenCodes.has(code)) continue
      seenCodes.add(code)
      out.push({
        name,
        full: `https://cdn.newsdata.com.tr/newsAPI/newspapers/${code}.jpg?d=${compactDate}`,
        thumb: `https://cdn.newsdata.com.tr/newsAPI/newspapers/thumb/${code}.jpg?d=${compactDate}`,
      })
    }
    return out
  } catch {
    return []
  }
}

/**
 * Seçilen ilin yerel gazete manşet kapaklarını çeker (Kadraj + Gazete Hamle eksiklerini birleştirir) ve D1'de önbellekler.
 */
export async function getMansetlerCity(env, citySlug, forceFresh = false) {
  const cleanSlug = String(citySlug || '').trim().toLowerCase()
  if (!/^[a-z0-9-]+-yerel-gazeteleri$/.test(cleanSlug)) {
    throw new Error('Geçersiz il kodu')
  }

  // Kıbrıs (KKTC) manşetleri — bugunkibris.com/gazete-mansetleri/ (cdn.bugunkibris.com)
  if (cleanSlug === 'kibris-yerel-gazeteleri') {
    const KIBRIS_CACHE_KEY = 'kibris_mansetler_city_v1'
    const TTL_MS = 60 * 60 * 1000
    const todayIso = getTurkeyDate(0).iso
    if (!forceFresh && env?.DB) {
      try {
        const row = await env.DB.prepare('SELECT value FROM system_settings WHERE key = ?').bind(KIBRIS_CACHE_KEY).first()
        if (row?.value) {
          const parsed = JSON.parse(row.value)
          if (parsed.iso === todayIso && Date.now() - (parsed.ts || 0) < TTL_MS && parsed.data?.items?.length) {
            return parsed.data
          }
        }
      } catch {}
    }

    const res = await fetch('https://bugunkibris.com/gazete-mansetleri/', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) throw new Error(`Bugün Kıbrıs HTTP ${res.status}`)
    const html = await res.text()
    const items = []
    const seen = new Set()
    const cardRe = /data-cover=["'](https:\/\/cdn\.bugunkibris\.com\/[^"']+)["'][^>]*data-title=["']([^"']+)["']/gi
    let km
    while ((km = cardRe.exec(html)) !== null) {
      const cover = km[1].trim()
      let title = decodeEntities(km[2]).trim()
      if (/^bagimsiz$/i.test(title)) title = 'Bağımsız'
      if (!cover || !title || seen.has(cover)) continue
      seen.add(cover)
      items.push({ name: title, full: cover, thumb: cover })
    }

    const data = {
      citySlug: cleanSlug,
      label: 'Kıbrıs Gazete Manşetleri',
      items,
    }
    if (env?.DB && items.length > 0) {
      try {
        await env.DB.prepare(
          `INSERT INTO system_settings (key, value) VALUES (?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        )
          .bind(KIBRIS_CACHE_KEY, JSON.stringify({ ts: Date.now(), iso: todayIso, data }))
          .run()
      } catch {}
    }
    return data
  }

  const CACHE_KEY = `kadraj_hamle_city_${cleanSlug}`
  const TTL_MS = 60 * 60 * 1000
  const todayIso = getTurkeyDate(0).iso

  if (!forceFresh && env?.DB) {
    try {
      const row = await env.DB.prepare('SELECT value FROM system_settings WHERE key = ?').bind(CACHE_KEY).first()
      if (row?.value) {
        const parsed = JSON.parse(row.value)
        if (parsed.iso === todayIso && Date.now() - (parsed.ts || 0) < TTL_MS && parsed.data) {
          return parsed.data
        }
      }
    } catch {}
  }

  const [kadrajRes, hamleItems] = await Promise.all([
    fetch(`https://www.kadrajdergisi.com/gazeteler/${cleanSlug}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
      signal: AbortSignal.timeout(8000),
    }).catch(() => null),
    fetchGazeteHamleCityItems(cleanSlug, todayIso),
  ])

  let kadrajItems = []
  let label = cleanSlug
  if (kadrajRes && kadrajRes.ok) {
    const html = await kadrajRes.text()
    const localIdx = html.indexOf('hp-nph-group--local')
    const natIdx = html.indexOf('hp-nph-group--national')
    const localChunk = localIdx >= 0
      ? html.slice(localIdx, natIdx > localIdx ? natIdx : undefined)
      : ''
    kadrajItems = localChunk ? parseKadrajCards(localChunk) : []
    const labelM = localChunk.match(/<h3 class=["']hp-nph-label["']>([^<]+)<\/h3>/i)
    if (labelM) label = decodeEntities(labelM[1]).trim()
  }

  // Kadraj + Gazete Hamle birleştirme (aynı gazete kodunu ve aynı normalize ismi tekilleştir)
  const items = [...kadrajItems]
  const seenCodes = new Set(
    items.map((x) => (x.full || '').match(/(yyn-\d+)/i)?.[1]?.toLowerCase()).filter(Boolean),
  )
  const seenNames = new Set(items.map((x) => normalizeMansetTitleKey(x.name)).filter(Boolean))

  for (const hi of hamleItems) {
    const code = (hi.full || '').match(/(yyn-\d+)/i)?.[1]?.toLowerCase()
    const nKey = normalizeMansetTitleKey(hi.name)
    if ((code && seenCodes.has(code)) || (nKey && seenNames.has(nKey))) continue
    if (code) seenCodes.add(code)
    if (nKey) seenNames.add(nKey)
    items.push(hi)
  }

  const data = {
    citySlug: cleanSlug,
    label,
    items,
  }

  if (env?.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO system_settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      )
        .bind(CACHE_KEY, JSON.stringify({ ts: Date.now(), iso: todayIso, data }))
        .run()
    } catch {}
  }

  return data
}

