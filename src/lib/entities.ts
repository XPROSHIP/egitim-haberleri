/**
 * HTML entity çözümleme (güvenlik ağı).
 *
 * Toplayıcı artık `he` ile tüm HTML5 entity'lerini çözdüğü için metinler temiz
 * gelmeli. Yine de kaynak bir yandan bozulursa ekranda "&uuml;" gibi ham
 * metin görünmesin diye burada da çözüyoruz. Tarayıcının kendi çözümleyicisini
 * kullanıyoruz: ek bağımlılık yok ve tüm entity'leri bilir.
 */
export function decodeEntities(text: string): string {
  if (!text || !text.includes('&')) return text
  try {
    const doc = new DOMParser().parseFromString(text, 'text/html')
    return doc.documentElement.textContent ?? text
  } catch {
    return text
  }
}

const NON_NEWS_RE = [
  /^Bu\s+(?:ses(?:li)?\s+(?:içeriği|içerik|anlatım|okuma)|ses\s+kayd[ıi]|ses\s+dosyas[ıi]|ses\s+kay[ıi]t\s+cihaz[ıi]|ses|seslendirme)\s+otomatik\s+olarak\s+oluşturulmuştur\.?\s*/gi,
  /(?:Lütfen\s+)?(?:(?:herhangi\s+bir|bir)\s+)?(?:sorun(?:la\s+karşılaşırsanız|\s+yaşarsanız|\s+varsa|\s+fark\s+ederseniz)?|sorunuz|hata(?:\s+durumunda|\s+fark\s+ederseniz)?|geri\s+bildiriminiz|bize\s+iletmek\s+istediğiniz\s+bir\s+konu)(?:\s+(?:varsa|olursa|halinde))?\s*(?:lütfen\s+)?bize\s+bildirin\.?\s*/gi,
  /(?:This\s+audio|Audio\s+version|Voice\s+narration)\s+(?:is|was)\s+auto(?:matically)?[-\s]*generated\.?\s*/gi,
  /Please\s+let\s+us\s+know\s+if\s+you\s+have\s+(?:any\s+)?(?:feedback|questions|issues)\.?\s*/gi,
]

function sanitizeParagraph(text: string): string {
  let out = decodeEntities(text)
  for (const re of NON_NEWS_RE) out = out.replace(re, '')
  out = out.replace(/\s+/g, ' ').trim()
  if (/Google[’']?da\s+tercih\s+edilen\s+kaynak\s+olarak\s+ekleyin/i.test(out)) return ''
  if (/^(?:##\s*)?Haberin\s+Devamı\s*$/i.test(out)) return ''
  return out
}

/** Bir haber kaydındaki tüm metin alanlarını çözümler ve haber dışı ekleri temizler. */
export function decodeItem<T extends { title: string; excerpt: string; body: string[] }>(item: T): T {
  const cleanBody = (Array.isArray(item.body) ? item.body : []).map(sanitizeParagraph).filter(Boolean)
  return {
    ...item,
    title: decodeEntities(item.title),
    excerpt: sanitizeParagraph(item.excerpt) || decodeEntities(item.excerpt),
    // Liste uç noktasından gelen boş body ([]) burada sahte 1 paragrafla doldurulmamalı;
    // aksi halde useArticle() tekil haber tam metnini (/api/news/:slug) çekmeyi atlıyor!
    body: cleanBody,
  }
}
