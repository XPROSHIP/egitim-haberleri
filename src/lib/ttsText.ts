/**
 * Seslendirme (TTS) metin hazırlığı — Python tarafının TypeScript karşılığı.
 *
 * EMA Lightning'in metin ön işleyicisi (normalizer_tr) davranışı:
 *  · virgül, nokta, iki nokta, noktalı virgül, ünlem, soru işareti, tırnak,
 *    parantez OLDUĞU GİBİ bırakılır — model bunları prozodi (duraklama)
 *    için kullanır. Bunlar SİLİNMEZ.
 *  · tire ("tire"), eğik çizgi ("eğik çizgi") gibi işaretleri SESLİ okur;
 *    onlar sessiz karşılıklarıyla değiştirilir.
 *  · sayı, tarih, saat, para, yüzde doğru okunur.
 *  · kısaltmaları (ALES, KPSS...) harf harf okur; açılımlarıyla değiştirilir.
 */

/** Kısaltmalar: sesli okunabilir açılımları. */
const ACRONYMS: Record<string, string> = {
  MESEM: 'Mesleki Eğitim Merkezi',
  MEB: 'Milli Eğitim Bakanlığı',
  'YÖK': 'Yükseköğretim Kurulu',
  'ÖSYM': 'Öğrenci Seçme ve Yerleştirme Merkezi',
  ALES: 'Akademik Personel ve Lisans Sınavı',
  KPSS: 'Kamu Personeli Seçme Sınavı',
  YKS: 'Yükseköğretim Kurulu Sınavı',
  TYT: 'Temel Yerleştirme Testi',
  AYT: 'Alan Yeterlilik Testi',
  LGS: 'Liseye Geçiş Sınavı',
  'AÖF': 'Açıköğretim Fakültesi',
  'TYT/AYT': 'Temel ve Alan Yeterlilik Testleri',
  'T.C.': 'Türkiye Cumhuriyeti',
  SGK: 'Sosyal Güvenlik Kurumu',
}

/** Yanlış telaffüz düzeltmeleri. */
const PRONUNCIATIONS: Record<string, string> = {
  karekökü: 'kare kökü',
  karekök: 'kare kök',
  karekökler: 'kare kökler',
  karekok: 'kare kök',
  youtube: 'youtub',
  whatsapp: 'vatsap',
  'vs.': 've benzeri',
  'vb.': 've benzeri',
  'örn.': 'örneğin',
  'bkz.': 'bakınız',
  'dr.': 'doktor',
  'doç.': 'doçent',
  'prof.': 'profesör',
  'drl.': 'doktor',
  'sn.': 'saniye',
  'dk.': 'dakika',
  'sa.': 'saat',
  'sf.': 'sayfa',
}

/** Kısa birim/para kısaltmaları: yalnızca bağımsız kelime olduğunda açılır. */
const UNIT_PRONUNCIATIONS: Record<string, string> = {
  gb: 'gigabayt',
  mb: 'megabayt',
  kb: 'kilobayt',
  tb: 'terabayt',
  tl: 'lira',
  usd: 'dolar',
  eur: 'euro',
}

/** Modelin SESLİ okuduğu işaretler: sessiz karşılıkları. */
const READ_ALOUD: [string, string][] = [
  ['-', ' '],
  ['–', ' '],
  ['—', ' '],
  ['−', ' '],
  ['/', ' '],
  ['\\', ' '],
  ['|', ' '],
  ['•', ', '],
  ['·', ', '],
  ['*', ' '],
  ['#', ' '],
  ['@', ' '],
  ['_', ' '],
  ['`', ' '],
  ['~', ' '],
  ['^', ' '],
  ['<', ' '],
  ['>', ' '],
  ['[', ' '],
  [']', ' '],
  ['{', ' '],
  ['}', ' '],
  ['=', ' '],
  ['…', '...'],
  ['“', '"'],
  ['”', '"'],
  ['„', '"'],
  ['«', '"'],
  ['»', '"'],
  ['‘', "'"],
  ['’', "'"],
]

/** Metni seslendirme için hazırlar. Markdown/HTML temizlenir, noktalama korunur. */
export function cleanForTts(text: string): string {
  if (!text) return ''
  let out = String(text)
    .replace(
      /Bu\s+(?:ses(?:li)?\s+(?:içeriği|içerik|anlatım|okuma)|ses\s+kayd[ıi]|ses\s+dosyas[ıi]|ses\s+kay[ıi]t\s+cihaz[ıi]|ses|seslendirme)\s+otomatik\s+olarak\s+oluşturulmuştur\.?\s*/gi,
      ' ',
    )
    .replace(
      /(?:Lütfen\s+)?(?:(?:herhangi\s+bir|bir)\s+)?(?:sorun(?:la\s+karşılaşırsanız|\s+yaşarsanız|\s+varsa|\s+fark\s+ederseniz)?|sorunuz|hata(?:\s+durumunda|\s+fark\s+ederseniz)?|geri\s+bildiriminiz|bize\s+iletmek\s+istediğiniz\s+bir\s+konu)(?:\s+(?:varsa|olursa|halinde))?\s*(?:lütfen\s+)?bize\s+bildirin\.?\s*/gi,
      ' ',
    )
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]+)\]\((?:https?:\/\/|www\.)[^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+|www\.\S+/g, ' ')
    .replace(/(?:^|\n|\s)#{1,6}\s+/g, ' ')
    .replace(/^\s*(?:>+|\*+|-+)\s+/gm, '')
    .replace(/\*{1,3}|_{2,3}|~~|`+/g, '')
    .replace(/[★☆▶►▸▪▫■□●○◆◇→←↑↓↔⇒⇐✓✔✕✖✗✘]/g, ' ')

  // 1) Kısaltmalar (büyük harfli hâliyle aranır)
  for (const key of Object.keys(ACRONYMS).sort((a, b) => b.length - a.length)) {
    if (!out.includes(key)) continue
    const name = ACRONYMS[key]
    // "Milli Eğitim Bakanlığı (MEB)" -> "Milli Eğitim Bakanlığı"
    const re = new RegExp(
      `([\\wÇĞİÖŞÜçğıöşü ,.'-]{0,80}?)\\s*\\(${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)`,
      'g',
    )
    out = out.replace(re, (m, before: string) => {
      const head = name.split(' ')[0].toLocaleLowerCase('tr')
      return head && before.toLocaleLowerCase('tr').includes(head) ? before : m
    })
    out = out.split(key).join(name)
  }

  // 2) Modelin sesli okuduğu işaretler
  for (const [ch, rep] of READ_ALOUD) out = out.split(ch).join(rep)

  // 3) Telaffüz düzeltmeleri (metni küçük harfe indirir)
  let low = out.toLocaleLowerCase('tr')
  for (const [needle, rep] of Object.entries(PRONUNCIATIONS)) {
    if (low.includes(needle)) low = low.split(needle).join(rep)
  }
  for (const [unit, rep] of Object.entries(UNIT_PRONUNCIATIONS)) {
    if (low.includes(unit)) {
      low = low.replace(new RegExp(`(?<![a-zçğıöşü])${unit}(?![a-zçğıöşü])`, 'g'), rep)
    }
  }
  out = low

  // 4) Sayı sonrası nokta ("1. madde" -> "bir. madde" okunmasın)
  out = out.replace(/(?<=\d)\.(?=\s|$)/g, ' ')

  return out.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
}
