"""
Seslendirme (TTS) metin hazırlığı.

EMA Lightning'in metin ön işleyicisi (normalizer_tr) şunları yapar:
  * virgül, nokta, iki nokta, noktalı virgül, ünlem, soru işareti, tırnak,
    parantez OLDUĞU GİBİ bırakılır — model bunları prozodi (duraklama)
    için kullanır. Bunlar SILINMEZ.
  * tire ("tire"), eğik çizgi ("eğik çizgi") gibi işaretleri SESLİ okur.
    Bunlar sessiz harflerle değiştirilir.
  * sayı, tarih, saat, para, yüzde doğru okunur (dokunulmaz).
  * kısaltmaları (ALES, KPSS...) harf harf okur. Bunlar açılımlarıyla
    değiştirilir.

Aynı kuralların TypeScript karşılığı `src/lib/ttsText.ts` içindedir.
"""

import html
import re

# Kısaltmalar: sesli okunabilir açılımlarıyla değiştirilir.
# (Model "ALES"i "a le e se" diye okuyor.)
ACRONYMS = {
    "MESEM": "Mesleki Eğitim Merkezi",
    "MEB": "Milli Eğitim Bakanlığı",
    "YÖK": "Yükseköğretim Kurulu",
    "ÖSYM": "Öğrenci Seçme ve Yerleştirme Merkezi",
    "ALES": "Akademik Personel ve Lisans Sınavı",
    "KPSS": "Kamu Personeli Seçme Sınavı",
    "YKS": "Yükseköğretim Kurulu Sınavı",
    "TYT": "Temel Yerleştirme Testi",
    "AYT": "Alan Yeterlilik Testi",
    "LGS": "Liseye Geçiş Sınavı",
    "AÖF": "Açıköğretim Fakültesi",
    "TYT/AYT": "Temel ve Alan Yeterlilik Testleri",
    "YKS/ALS": "Yükseköğretim Kurulu ve Alan Yeterlilik Sınavı",
    "T.C.": "Türkiye Cumhuriyeti",
    "SGK": "Sosyal Güvenlik Kurumu",
}

# Yanlış telaffüz düzeltmeleri (küçük harfli eşleşme yapılır).
PRONUNCIATIONS = {
    "karekökü": "kare kökü",
    "karekök": "kare kök",
    "karekökler": "kare kökler",
    "karekok": "kare kök",
    "youtube": "youtub",
    "whatsapp": "vatsap",
    "ekşi sözlük": "ekşi sözlük",
    "tübitak": "Tübitak",
    "bilsem": "Bilsem",
    "vs.": "ve benzeri",
    "vb.": "ve benzeri",
    "örn.": "örneğin",
    "bkz.": "bakınız",
    "dr.": "doktor",
    "doç.": "doçent",
    "prof.": "profesör",
    "drl.": "doktor",
    "sn.": "saniye",
    "dk.": "dakika",
    "sa.": "saat",
    "sf.": "sayfa",
}

# Kısa birim/para kısaltmaları: yalnızca bağımsız kelime olarak geçtiğinde açılır
# (aksi hâlde "mutlu", "notlar", "şartlar" gibi kelimelerin içindeki "tl" bozulur).
UNIT_PRONUNCIATIONS = {
    "gb": "gigabayt",
    "mb": "megabayt",
    "kb": "kilobayt",
    "tb": "terabayt",
    "tl": "lira",
    "usd": "dolar",
    "eur": "euro",
}

# Modelin SESLİ okuduğu işaretler: sessiz karşılıklarıyla değiştirilir.
# (normalizer bunları "tire", "eğik çizgi", "numara" gibi okur.)
READ_ALOUD = {
    "-": " ",      # tire
    "–": " ",      # yarım tire
    "—": " ",      # uzun tire
    "−": " ",      # eksi işareti
    "/": " ",      # eğik çizgi
    "\\": " ",     # ters eğik çizgi
    "|": " ",      # dikey çizgi
    "•": ", ",     # madde işareti
    "·": ", ",     # orta nokta
    "*": " ",      # yıldız
    "#": " ",      # diyez / markdown başlık işareti ("numara" okunmasın)
    "@": " ",      # at işareti
    "_": " ",
    "`": " ",
    "~": " ",
    "^": " ",
    "<": " ",
    ">": " ",
    "[": " ",
    "]": " ",
    "{": " ",
    "}": " ",
    "=": " ",
    "…": "...",    # üç nokta (modelin sözlüğünde var)
    "“": '"',
    "”": '"',
    "„": '"',
    "«": '"',
    "»": '"',
    "‘": "'",
    "’": "'",
}

# Virgül, nokta, iki nokta, noktalı virgül, ünlem ve soru işareti
# KORUNUR: model bunları duraklama için kullanır.
KEEP_PUNCTUATION = ".,;:!?\"'()"


def _strip_markup(text: str) -> str:
    """Markdown başlıkları (## ), bağlantıları, HTML etiketlerini, ham URL'leri ve ses bildirimlerini temizler."""
    text = html.unescape(text)
    # Otomatik oluşturulmuş sesli içerik / geri bildirim bildirimleri asla okunmaz
    text = re.sub(
        r"Bu\s+(?:ses(?:li)?\s+(?:içeriği|içerik|anlatım|okuma)|ses\s+kayd[ıi]|ses\s+dosyas[ıi]|ses\s+kay[ıi]t\s+cihaz[ıi]|ses|seslendirme)\s+otomatik\s+olarak\s+oluşturulmuştur\.?\s*",
        " ",
        text,
        flags=re.I,
    )
    text = re.sub(
        r"(?:Lütfen\s+)?(?:(?:herhangi\s+bir|bir)\s+)?(?:sorun(?:la\s+karşılaşırsanız|\s+yaşarsanız|\s+varsa|\s+fark\s+ederseniz)?|sorunuz|hata(?:\s+durumunda|\s+fark\s+ederseniz)?|geri\s+bildiriminiz|bize\s+iletmek\s+istediğiniz\s+bir\s+konu)(?:\s+(?:varsa|olursa|halinde))?\s*(?:lütfen\s+)?bize\s+bildirin\.?\s*",
        " ",
        text,
        flags=re.I,
    )
    # HTML etiketleri
    text = re.sub(r"<[^>]+>", " ", text)
    # Markdown bağlantıları: [metin](url) -> metin
    text = re.sub(r"\[([^\]]+)\]\((?:https?://|www\.)[^)]+\)", r"\1", text)
    # Ham URL'ler
    text = re.sub(r"https?://\S+|www\.\S+", " ", text)
    # Markdown başlık işaretleri (satır başında veya cümle arasında kalan ##, ### vb.)
    text = re.sub(r"(?:^|\n|\s)#{1,6}\s+", " ", text)
    # Markdown alıntı / madde işaretleri (satır başında >, -, *)
    text = re.sub(r"(?m)^\s*(?:>+|\*+|\-+)\s+", "", text)
    # Kalın / italik / üstü çizili / satır içi kod işaretleri
    text = re.sub(r"\*{1,3}|_{2,3}|~~|`+", "", text)
    # Dekoratif ok/madde/emoji sembolleri (harf, rakam, boşluk ve standart noktalama dışındakiler)
    text = re.sub(r"[★☆▶►▸▪▫■□●○◆◇→←↑↓↔⇒⇐✓✔✕✖✗✘]", " ", text)
    return text


def _apply_read_aloud(text: str) -> str:
    for ch, rep in READ_ALOUD.items():
        text = text.replace(ch, rep)
    return text


def _apply_acronyms(text: str) -> str:
    # Uzun ifadeler önce (TYT/AYT gibi), sonra tek tek.
    for key in sorted(ACRONYMS, key=len, reverse=True):
        if key not in text:
            continue
        name = ACRONYMS[key]
        # "Milli Eğitim Bakanlığı (MEB)" -> "Milli Eğitim Bakanlığı"
        # (parantez içindeki kısaltma zaten biraz önce açıldıysa gereksiz)
        pattern = re.compile(
            r"([\wÇĞİÖŞÜçğıöşü ,.'-]{0,80}?)\s*\(" + re.escape(key) + r"\)"
        )

        def repl(m):
            before = m.group(1)
            head = name.split()[0].lower()
            return before if head and head in before.lower() else m.group(0)

        text = pattern.sub(repl, text)
        text = text.replace(key, name)
    return text


def _tr_lower(text: str) -> str:
    """Türkçe büyük I -> ı ve İ -> i dönüşümünü doğru yapar (U+0307 artık bırakmaz)."""
    return text.replace("I", "ı").replace("İ", "i").lower().replace("\u0307", "")


def _apply_pronunciations(text: str) -> str:
    low = _tr_lower(text)
    for needle, replacement in PRONUNCIATIONS.items():
        if needle in low:
            low = low.replace(needle, replacement)
    for unit, replacement in UNIT_PRONUNCIATIONS.items():
        if unit in low:
            low = re.sub(
                r"(?<![a-zçğıöşü])" + re.escape(unit) + r"(?![a-zçğıöşü])",
                replacement,
                low,
            )
    return low


def _fix_number_dots(text: str) -> str:
    """'1. madde' -> 'bir. madde' okunmasın diye sayı sonrası nokta temizlenir."""
    return re.sub(r"(?<=\d)\.(?=\s|$)", " ", text)


def clean_for_tts(text: str) -> str:
    """
    Metni seslendirme için hazırlar.

    - Markdown/HTML/URL ve gereksiz semboller (##, *, #, @ vb.) seslendirilmeden temizlenir.
    - Noktalama korunur (virgül/nokta/ünlem/soru) → doğal duraklamalar.
    - Modelin sesli okuduğu işaretler (tire, eğik çizgi) sessize çevrilir.
    - Kısaltmalar açılımlarıyla değiştirilir (ALES -> Akademik Personel ...).
    - Yanlış telaffüzler düzeltilir (karekök -> kare kök).
    """
    if not text:
        return ""
    out = _strip_markup(str(text))
    # Sıra önemli: kısaltmalar büyük harfli hâliyle aranır, telaffüz
    # düzeltmeleri ise metni küçük harfe indirir.
    out = _apply_acronyms(out)
    out = _apply_read_aloud(out)
    out = _apply_pronunciations(out)
    out = _fix_number_dots(out)
    # Tekrarlı boşluklar (noktalama korunur, sadece boşluklar düzenlenir)
    out = re.sub(r"[ \t]+", " ", out)
    out = re.sub(r"\n{3,}", "\n\n", out)
    return out.strip()


if __name__ == "__main__":
    import sys

    from normalizer_tr import Normalizer

    sample = sys.argv[1] if len(sys.argv) > 1 else (
        'MESEM, 2026-2027 eğitim yılında ALES/3 başvurularını 12 Şubat\'ta '
        'açıklayacak. "Karekök" konusunda %30 artış beklentisi var. Dr. Ahmet, '
        '"çok önemli" dedi!'
    )
    prepared = clean_for_tts(sample)
    print("HAZIRLANAN :", prepared)
    print("NORMALİZE  :", Normalizer().normalize(prepared, ambiguity_policy="fallback").normalized_text)
