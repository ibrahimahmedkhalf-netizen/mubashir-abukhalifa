#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""خط الأخبار التلقائي — مباشر من أبوخليفة

- يسحب الأخبار من المصادر المعتمدة (فيدات مباشرة + مجمّعات).
- يفلتر على اسم المكان (الإسماعيلية / القنطرة غرب / أبوخليفة).
- يمنع التكرار والأخبار القديمة.
- يعيد صياغة العنوان بقواعد ثابتة مع حارس يحمي الأرقام والأسماء.
- يوزّع: نشر تلقائي من مصدر معتمد، أو قائمة مراجعة.
- يكتب ملفات JSON فقط. مفيش داتابيز ومفيش مفاتيح.

تشغيل تجريبي (بدون كتابة في المستودع):
    python3 scripts/news_pipeline.py --dry-run --out /tmp/news_dry
"""

import argparse, hashlib, html, json, os, re, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

import queue_store

CAIRO = timezone(timedelta(hours=2))
UA = {"User-Agent": "Mozilla/5.0 (compatible; MubashirNewsBot/1.0; +https://ibrahimahmedkhalf-netizen.github.io/mubashir-abukhalifa/)",
      "Accept": "application/rss+xml, application/xml, text/xml, */*"}

# ------------------------------------------------------------------ الإعداد
# القائمة البيضاء: المصادر اللي الخبر منها بينشر لوحده (بشرط باقي الشروط)
APPROVED = {
    "اليوم السابع", "بوابة الأهرام", "الأهرام", "المصري اليوم", "الشروق", "الشروق اليومي",
    "بوابة أخبار اليوم", "بوابة أخبار اليوم الإلكترونية", "أخبار اليوم", "القاهرة 24",
    "صدى البلد", "فيتو", "مصراوي", "Masrawy", "دار المعارف", "بوابة روز اليوسف",
    "روز اليوسف", "مدى مصر", "المصري اليوم", "الوطن", "الدستور", "جريدة الدستور",
    "الجمهور الإخباري", "اليوم السابع - المحافظات",
    "بوابة الشروق", "الشروق", "بوابة دار الهلال", "دار الهلال", "الوفد", "بوابة الوفد",
    "جريدة النهار المصرية", "النهار", "بوابة الجمهورية", "الجمهورية", "المال", "حريتنا",
}

# موضوعات تفضل محجوزة لمراجعة إبراهيم حتى لو المصدر معتمد
REVIEW_TOPICS = [
    ("وفيات وإصابات", r"وفاة|وفيات|مصرع|مصرع|لقي حتفه|لقيت مصرعها|إصابة|اصابة|مصاب|مصابين|جرحى|جثة|غرق|حادث|تصادم|انقلاب|حريق|حريقا|اختناق"),
    ("اعتقال وقضايا", r"قبض|ضبط|اعتقال|حبس|نيابة|محاكمة|جنائي|تحقيق|بلاغ|اتهام|مشاجرة|جريمة"),
    ("أسماء أشخاص", r"يدعى|المدعو|المتهم|المجني عليه|الشخصية|وفاة المواطن|المواطن \S+ \S+"),
    ("أسعار", r"سعر|أسعار|اسعار|جنيه|تعريفة|زيادة في|رفع سعر|تخفيض|دعم"),
    ("ضبط ومخالفات", r"مجهول المصدر|محاضر|مخالفات|تحرير محضر|تموين|رقابة تموينية"),
    ("قرارات رسمية", r"قرار|قرارات|يوافق|اعتماد|تعيين|نقل وكيل|إحالة|لائحة|محضر|غرامة|إزالة|غلق|تحويل"),
]

# --------------------------------------------------- بوابات النشر (قواعد إبراهيم)
# النشر ممنوع افتراضيًا. مفيش خبر بينشر إلا لو data/news_settings.json
# بيقول publish_enabled = true، والمصدر رسمي، واللينك مطابق للمصدر، ومفيش اسم شخص
# ومفيش محتوى حزبي ومفيش رأي. أي سبب من دول بيحوّل الخبر للمراجعة.
SETTINGS_DEFAULT = {
    "publish_enabled": False,
    "official_sources_only": True,
    "require_source_link": True,
    "block_party_content": True,
    "named_individuals_review": True,
    "allow_commentary": False,
}


# --------------------------------------------------- نطاقات ممنوعة نهائيًا (قاعدة إبراهيم)
# ٢١ ديسمبر ٢٠٢٦: «عرب خبر» (arabkhabar.com) بيعيد نشر أخبار قديمة بتاريخ النهاردة،
# فممنوع يتنشر منه أي خبر حتى لو اتزقّ يدوي. أي نطاق تابع (subdomain) بيتحجب معاه.
# الممنوع بيتسجل في اللوج كـ blocked، ومبيتضافش للطابور ولا للنشر.
BLOCKED_DOMAINS = ("arabkhabar.com",)


def blocked_domain(url_or_host):
    """يرجّع النطاق الممنوع لو اللينك/الهوست تابع له، وإلا None."""
    raw = (url_or_host or "").strip()
    if not raw:
        return None
    host = urllib.parse.urlparse(raw).netloc if "//" in raw else raw
    host = host.split("@")[-1].split(":")[0].strip(".").lower()
    if host.startswith("www."):
        host = host[4:]
    for d in BLOCKED_DOMAINS:
        if host == d or host.endswith("." + d):
            return d
    return None

SOURCE_DOMAINS = {
    "اليوم السابع": "youm7.com", "بوابة الشروق": "shorouknews.com", "الشروق": "shorouknews.com",
    "الوطن": "elwatannews.com", "فيتو": "vetogate.com", "جريدة الدستور": "dostor.org",
    "الدستور": "dostor.org", "بوابة روز اليوسف": "rosaelyoussef.com",
    "روز اليوسف": "rosaelyoussef.com", "المصري اليوم": "almasryalyoum.com",
    "بوابة الأهرام": "gate.ahram.org.eg", "الأهرام": "ahram.org.eg",
    "صدى البلد": "elbalad.news", "القاهرة 24": "cairo24.com", "مصراوي": "masrawy.com",
    "مدى مصر": "madamasr.com", "بوابة أخبار اليوم": "akhbaralyoum.net",
    "بوابة دار الهلال": "daralhilal.net", "الوفد": "elwatannews.com",
}

PARTY_RE = (r"حزب|أحزاب|احزاب|مستقبل وطن|التحالف الوطني|مرشح|مرشحة|انتخابات|انتخابية|"
            r"حملة انتخابية|أمانة الحزب|الحرية والعدالة|الإخوان المسلمين|جماعة الإخوان|"
            r"مظاهرة|اعتصام|تظاهر|بيان حزبي")

PERSON_HINT_RE = (r"الأستاذ/|الاستاذ/|الأستاذة/|الاستاذة/|(?<![\u0621-\u064A])(?:أ|د|م)\.|الدكتور|الدكتورة|"
                  r"المهندس|المهندسة|اللواء|المستشار|الطالب|الطالبة|المواطن|المواطنة|"
                  r"يدعى|المدعو|المتهم|المجني عليه")

ROLE_WORDS = {"محافظ", "وكيل", "رئيس", "مدير", "وزير", "محافظة", "مديرية", "إدارة", "ادارة",
              "جامعة", "شركة", "نادي", "فريق", "مستشفى", "هيئة", "مصلحة", "وزارة", "مجلس",
              "الرعاية", "كهرباء", "مياه", "صرف", "تعليم", "صحة", "تموين", "أوقاف", "اوقاف"}

OPINION_WORDS = ["للأسف", "مأساة", "فضيحة", "كارثة", "صادم", "مذهل", "رائع", "بكل أسف",
                 "يستحق", "تهاون", "فشل", "ساحق", "مؤسف", "غير مبرر"]


def read_settings(data_dir="data"):
    st = dict(SETTINGS_DEFAULT)
    try:
        with open(os.path.join(data_dir, "news_settings.json"), encoding="utf-8") as f:
            st.update(json.load(f))
    except Exception:
        pass
    return st


def read_allowlist(data_dir="data"):
    try:
        with open(os.path.join(data_dir, "news_people_allowlist.json"), encoding="utf-8") as f:
            return [x for x in json.load(f).get("people", []) if x]
    except Exception:
        return []


def looks_like_person_name(title):
    t = (title or "").strip()
    if re.search(PERSON_HINT_RE, t):
        return True
    m = re.match(r"^([\u0621-\u064A]+(?:\s+[\u0621-\u064A]+){1,2})\s*[:：]", t)
    if m:
        first = m.group(1).split()[0]
        if first not in ROLE_WORDS:
            return True
    return False


def publish_gates(it, title, body, st, allowlist):
    """قائمة أسباب المنع. لو رجعت فاضية يبقى الخبر ينفع ينشر."""
    reasons = []
    if not st.get("publish_enabled"):
        reasons.append("النشر متوقف — كل حاجة للمراجعة")
    if st.get("official_sources_only") and it.get("source_tier") != "official":
        reasons.append("مصدر صحفي — النشر للمصادر الرسمية بس")
    if st.get("require_source_link"):
        url = it.get("url") or ""
        if not url:
            reasons.append("مفيش لينك مصدر")
        elif it.get("url_kind") != "direct":
            reasons.append("لينك الخبر بيمر على جوجل نيوز")
        else:
            dom = urllib.parse.urlparse(url).netloc.replace("www.", "").lower()
            want = SOURCE_DOMAINS.get(it.get("source_name", ""))
            if want and dom != want:
                reasons.append("لينك المصدر مش مطابق لاسم المصدر")
    if st.get("block_party_content") and re.search(PARTY_RE, (title or "") + " " + (body or "")):
        reasons.append("محتوى حزبي أو سياسي")
    if st.get("named_individuals_review") and looks_like_person_name(title):
        if not any(n in title for n in allowlist):
            reasons.append("اسم شخص — محتاج موافقة على الخبر ده")
    if not st.get("allow_commentary"):
        orig = it.get("title_original") or ""
        added = [w for w in OPINION_WORDS if w in title and w not in orig]
        if added:
            reasons.append("صياغة فيها رأي: " + "، ".join(added))
    r = review_reason(title, body)
    if r:
        reasons.append("موضوع محجوز: " + r)
    if it.get("source_name") not in APPROVED and it.get("source_tier") != "official":
        reasons.append("مصدر غير معتمد")
    return reasons


# كلمات دالة على تطور جديد في خبر قديم
DEVELOPMENT = r"ارتفاع|انخفاض|جديد|جديدة|قرار|افتتاح|غلق|وفاة|إصابة|تطور|أول|أخير|اليوم|غدا|غدًا|توقف|عودة|إطلاق|توقيع|اعتماد"

PLACES = [
    ("qantara", r"القنطرة\s*غرب|القنطره\s*غرب|مركز القنطرة|مدينة القنطرة"),
    ("abukhalifa", r"أبو\s*خليفة|ابو\s*خليفه|أبوخليفة|ابوخليفة|أبو خليفة"),
    ("ismailia", r"الإسماعيلية|الاسماعيلية|إسماعيلية|اسماعيلية|أبوصوير|ابوصوير|التل الكبير|فايد|القصاصين"),
]

FEEDS = [
    # (اسم المصدر, رابط الفيد, نوع, إصلاح فرق التوقيت بالساعات)
    ("صدى البلد", "https://www.elbalad.news/rss.aspx", "press", 0),
    ("القاهرة 24", "https://www.cairo24.com/rss.aspx", "press", -2),
    ("فيتو", "https://www.vetogate.com/rss.aspx", "press", -2),
    ("اليوم السابع", "https://www.youm7.com/rss/SectionRss?SectionID=296", "press", 0),
    ("اليوم السابع", "https://www.youm7.com/rss/SectionRss?SectionID=203", "press", 0),
    ("مصراوي", "https://www.masrawy.com/rss/feed/204/%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A7%D8%AA", "press", 0),
]

GOOGLE_QUERIES = [
    'الإسماعيلية when:1d',
    '"القنطرة غرب" OR "مركز القنطرة" OR أبوخليفة when:3d',
    '(الإسماعيلية OR القنطرة) (مياه OR كهرباء OR مدرسة OR مستشفى OR طريق OR حملة) when:1d',
]
# استعلامات Bing: بترجّع لينك المقال الأصلي من الجرايد اللي بتحجب السحب المباشر
BING_QUERIES = [
    '"القنطرة غرب"', "الإسماعيلية",
    "site:gate.ahram.org.eg الإسماعيلية",
    "site:almasryalyoum.com الإسماعيلية",
    "site:shorouknews.com الإسماعيلية",
    "site:akhbarelyom.com الإسماعيلية",
    "site:elwatannews.com الإسماعيلية",
    "site:dostor.org الإسماعيلية",
    "site:rosaelyoussef.com الإسماعيلية",
]

DOMAIN_NAME = {
    "youm7.com": "اليوم السابع", "gate.ahram.org.eg": "بوابة الأهرام", "ahram.org.eg": "الأهرام",
    "almasryalyoum.com": "المصري اليوم", "shorouknews.com": "الشروق", "elwatannews.com": "الوطن",
    "albawabhnews.com": "بوابة أخبار اليوم", "akhbarelyom.com": "أخبار اليوم", "cairo24.com": "القاهرة 24",
    "elbalad.news": "صدى البلد", "vetogate.com": "فيتو", "masrawy.com": "مصراوي",
    "rosaelyoussef.com": "بوابة روز اليوسف", "madamasr.com": "مدى مصر", "dostor.org": "الدستور",
    "alwafd.news": "الوفد", "alwafd.org": "الوفد", "algomhor.com": "الجمهور الإخباري",
    "almalnews.com": "المال", "daralhilal.com": "بوابة دار الهلال", "elmasryelyoum.com": "المصري اليوم",
}

AR_MONTHS = {"يناير": 1, "فبراير": 2, "مارس": 3, "أبريل": 4, "ابريل": 4, "مايو": 5, "يونيو": 6,
             "يوليو": 7, "أغسطس": 8, "اغسطس": 8, "سبتمبر": 9, "أكتوبر": 10, "اكتوبر": 10,
             "نوفمبر": 11, "ديسمبر": 12}

MASDAR = {
    "يوجه": "توجيه", "توجه": "توجيه", "يفتتح": "افتتاح", "تفتتح": "افتتاح", "يتفقد": "تفقد",
    "تتفقد": "تفقد", "يعلن": "إعلان", "تعلن": "إعلان", "يقرر": "قرار", "تقرر": "قرار",
    "يشدد": "تشديد", "تشدد": "تشديد", "يتابع": "متابعة", "تتابع": "متابعة", "يكشف": "كشف",
    "تكشف": "كشف", "يوافق": "موافقة", "توافق": "موافقة", "يزور": "زيارة", "تزور": "زيارة",
    "يبحث": "بحث", "تبحث": "بحث", "ينفي": "نفي", "تنفي": "نفي", "يؤكد": "تأكيد", "تؤكد": "تأكيد",
    "يطلق": "إطلاق", "تطلق": "إطلاق", "يغلق": "غلق", "تغلق": "غلق", "يعتمد": "اعتماد",
    "تعتمد": "اعتماد", "يصدر": "إصدار", "تصدر": "إصدار", "يلتقي": "لقاء", "تلتقي": "لقاء",
    "يستقبل": "استقبال", "تستقبل": "استقبال", "يستعرض": "استعراض", "تستعرض": "استعراض",
    "يضع": "وضع", "تضع": "وضع", "يشارك": "مشاركة", "تشارك": "مشاركة", "يوجه": "توجيه",
}

STOP = set("""من في على إلى الى عن مع هذا هذه ذلك التي الذي كل بعد قبل بين كما أن ان إن كان كانت
هو هي هم ما لا لم لن قد ثم أو او و لكن حتى عند لدى ضمن خلال حول ضد منذ نحو وقد وقد""".split())


# ------------------------------------------------------------------ أدوات
def fetch(url, timeout=25, tries=2):
    import gzip, time
    last = None
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                raw = r.read()
            if raw[:2] == b"\x1f\x8b":
                raw = gzip.decompress(raw)
            return raw.decode("utf-8", "ignore")
        except Exception as e:
            last = e
            time.sleep(2 + 3 * k)
    raise last


def strip_tags(s):
    s = s or ""
    s = re.sub(r"<!\[CDATA\[(.*?)\]\]>", r"\1", s, flags=re.S)   # CDATA قبل شيل التاجز
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def norm_ar(s):
    s = re.sub(r"[\u064B-\u0652\u0640]", "", s or "")
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ى", "ي").replace("ة", "ه")
    s = re.sub(r"[^\w\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip().lower()


def tokens(s):
    return [t for t in norm_ar(s).split() if t not in STOP and len(t) > 2]


def bigrams(ts):
    return {ts[i] + " " + ts[i + 1] for i in range(len(ts) - 1)}


def same_story(t1, t2):
    """نفس القصة لو فيه جملتين متتاليتين مشتركتين، أو تشابه كلمات عالي."""
    a, b = tokens(t1), tokens(t2)
    if len(bigrams(a) & bigrams(b)) >= 2:
        return True
    return jaccard(a, b) >= 0.5


def jaccard(a, b):
    A, B = set(a), set(b)
    return len(A & B) / len(A | B) if A and B else 0.0


def parse_date(raw, fetched, shift=0):
    raw = (raw or "").strip()
    dt = None
    if raw:
        try:
            dt = parsedate_to_datetime(raw)
        except Exception:
            try:
                dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
            except Exception:
                m = re.search(r"(\d{1,2})\s+(\S+)\s+(\d{4})\s+(\d{1,2}):(\d{2})\s*(ص|م)?", raw)
                if m and m.group(2) in AR_MONTHS:
                    h = int(m.group(4)) % 12
                    if m.group(6) == "م":
                        h += 12
                    dt = datetime(int(m.group(3)), AR_MONTHS[m.group(2)], int(m.group(1)), h,
                                  int(m.group(5)), tzinfo=CAIRO)
    if dt is None:
        return fetched, True
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=CAIRO)
    if shift:
        dt = dt + timedelta(hours=shift)
    if dt - fetched > timedelta(hours=3):
        dt = fetched
    return dt.astimezone(CAIRO), False


def clean_title(t, source):
    t = strip_tags(t).replace("\ufeff", "").replace("\u200f", "").replace("\u200e", "")
    t = re.sub(r"\s*[|\-–—]\s*" + re.escape(source) + r"\s*$", "", t)
    t = re.sub(r"\s*[|\-–—]\s*(اليوم السابع|بوابة الأهرام|المصري اليوم|الشروق|القاهرة 24|صدى البلد|فيتو|مصراوي|Masrawy|الدستور|الوطن)\s*$", "", t)
    t = re.sub(r"\s*\.{2,}\s*(تفاصيل|صور|فيديو|خاص|بالأسماء|بالمستندات)?\s*$", "", t)
    t = re.sub(r"\s*(تفاصيل|صور|فيديو|خاص)\s*$", "", t)
    return re.sub(r"\s+", " ", t).strip(" .،|")


def rewrite_title(title):
    """إعادة صياغة بقاعدة واحدة آمنة: (فاعل + فعل مضارع + بقية) -> (مصدر الفعل + من + الفاعل + البقية).
    لو القاعدة مش مضمونة، بيرجع العنوان زي ما هو مع سبب."""
    base = title.replace("..", "،")
    m = re.match(r"^([\u0621-\u064A][\u0621-\u064A\s]{2,45}?)\s+([يت][\u0621-\u064A]{2,8})\s+(.+)$", base)
    if not m:
        return base, "no_pattern"
    subj, verb, rest = m.group(1).strip(), m.group(2), m.group(3).strip()
    masdar = MASDAR.get(verb)
    if not masdar:
        return base, "verb_not_mapped"
    if ":" in subj or ":" in rest[:0]:
        return base, "has_colon"
    new = f"{subj}: {masdar} {rest}"
    return new, "rewritten:" + verb + "->" + masdar


def fact_guard(orig, new):
    """حارس الحقائق: كل كلمة محتوى في الأصل لازم تفضل موجودة، والأرقام كلها زي ما هي، ومفيش رقم جديد."""
    def nums(s):
        s = re.sub(r"[٠-٩]", lambda m: str(ord(m.group()) - 0x0660), s)
        return set(re.findall(r"\d+", s))
    if nums(new) != nums(orig):
        return False
    o = set(tokens(orig))
    n = set(tokens(new))
    missing = o - n
    # الكلمات اللي القاعدة بتحذفها بطبيعتها (الفعل المضارع اللي اتحول لمصدر)
    missing = {w for w in missing if w not in MASDAR and w not in MASDAR.values()}
    return not missing


def place_of(text):
    for key, pat in PLACES:
        if re.search(pat, text):
            return key
    return None


def review_reason(title, body):
    blob = title + " " + body
    for label, pat in REVIEW_TOPICS:
        if re.search(pat, blob):
            return label
    return None


def item_id(url, title):
    key = url or norm_ar(title)
    return hashlib.sha1(key.encode("utf-8")).hexdigest()[:16]


# ------------------------------------------------------------------ السحب
def parse_rss(xml, source, kind, shift, fetched):
    out = []
    for raw in re.findall(r"<item>(.*?)</item>", xml, re.S):
        def g(tag):
            m = re.search(r"<%s[^>]*>(.*?)</%s>" % (tag, tag), raw, re.S)
            return m.group(1).strip() if m else ""
        title = strip_tags(g("title"))
        if not title:
            continue
        desc = strip_tags(g("description"))[:600]
        link = g("link")
        pub, no_date = parse_date(g("pubDate") or g("dc:date"), fetched, shift)
        out.append(dict(title=title, desc=desc, url=link, published_at=pub, time_guessed=no_date,
                        source_name=source, source_tier=kind, url_kind="direct"))
    return out


def parse_google(xml, fetched):
    out = []
    for raw in re.findall(r"<item>(.*?)</item>", xml, re.S):
        t = re.search(r"<title>(.*?)</title>", raw, re.S)
        l = re.search(r"<link>(.*?)</link>", raw, re.S)
        d = re.search(r"<pubDate>(.*?)</pubDate>", raw, re.S)
        s = re.search(r'<source url="([^"]*)">(.*?)</source>', raw, re.S)
        if not (t and l and s):
            continue
        pub, guessed = parse_date(d.group(1) if d else "", fetched)
        out.append(dict(title=strip_tags(t.group(1)), desc="", url=l.group(1), published_at=pub,
                        time_guessed=guessed, source_name=strip_tags(s.group(2)),
                        source_domain=s.group(1), source_tier="aggregator", url_kind="google_redirect"))
    return out


def parse_bing(xml, fetched):
    out = []
    for raw in re.findall(r"<item>(.*?)</item>", xml, re.S):
        t = re.search(r"<title>(.*?)</title>", raw, re.S)
        l = re.search(r"<link>(.*?)</link>", raw, re.S)
        d = re.search(r"<pubDate>(.*?)</pubDate>", raw, re.S)
        if not (t and l):
            continue
        link = html.unescape(l.group(1))
        real = None
        if "url=" in link:
            real = urllib.parse.unquote(link.split("url=")[1].split("&")[0])
        pub, guessed = parse_date(d.group(1) if d else "", fetched)
        dom = urllib.parse.urlparse(real or "").netloc.replace("www.", "")
        out.append(dict(title=strip_tags(t.group(1)), desc="", url=real or link, published_at=pub,
                        time_guessed=guessed, source_name=dom or "Bing", source_domain=dom,
                        source_tier="aggregator", url_kind="direct" if real else "bing_redirect"))
    return out


def collect(fetched, log):
    items = []
    for name, url, kind, shift in FEEDS:
        try:
            xml = fetch(url)
            got = parse_rss(xml, name, kind, shift, fetched)
            log.append((name, "ok", len(got)))
            items += got
        except Exception as e:
            log.append((name, "fail: %s" % type(e).__name__, 0))
    for q in GOOGLE_QUERIES:
        url = "https://news.google.com/rss/search?q=" + urllib.parse.quote(q) + "&hl=ar&gl=EG&ceid=EG:ar"
        try:
            got = parse_google(fetch(url), fetched)
            log.append(("Google News: " + q[:40], "ok", len(got)))
            items += got
        except Exception as e:
            log.append(("Google News: " + q[:40], "fail: %s" % type(e).__name__, 0))
    for q in BING_QUERIES:
        url = "https://www.bing.com/news/search?q=" + urllib.parse.quote(q) + "&format=RSS&cc=EG"
        try:
            got = parse_bing(fetch(url), fetched)
            log.append(("Bing News: " + q[:40], "ok", len(got)))
            items += got
        except Exception as e:
            log.append(("Bing News: " + q[:40], "fail: %s" % type(e).__name__, 0))
    kept, blocked_hits = [], 0
    for it in items:
        dom = (blocked_domain(it.get("url") or "")
               or blocked_domain(it.get("source_domain") or "")
               or blocked_domain(it.get("source_name") or ""))
        if dom:
            blocked_hits += 1
            continue
        kept.append(it)
    if blocked_hits:
        log.append(("blocked: " + "، ".join(BLOCKED_DOMAINS), "blocked", blocked_hits))
    return kept


# ------------------------------------------------------------------ المعالجة
def process(items, published, queue, now, max_age_days=4):
    SETTINGS = read_settings()
    ALLOWLIST = read_allowlist()
    stats = dict(fetched=len(items), no_place=0, old=0, dup=0, auto=0, review=0, fallback=0, blocked=0)
    seen_url, seen_title = set(), set()
    pub_tokens = [(p.get("title", ""), p.get("published_at", ""), tokens(p.get("title", ""))) for p in published]
    queued_tokens = [(q.get("title", ""), tokens(q.get("title", ""))) for q in queue]
    auto, review = [], []

    # فهرسة لينكات Bing المباشرة حسب تشابه العنوان
    bing = [i for i in items if i.get("url_kind") == "direct" and i.get("source_tier") == "aggregator"]

    for it in items:
        # حارس تاني: أي عنصر جاي من نطاق ممنوع بيتشال قبل أي معالجة أو إضافة للطابور
        if (blocked_domain(it.get("url") or "")
                or blocked_domain(it.get("source_domain") or "")
                or blocked_domain(it.get("source_name") or "")):
            stats["blocked"] += 1
            continue
        nm = it["source_name"]
        dom = (it.get("source_domain") or "").replace("www.", "")
        if dom in DOMAIN_NAME:
            nm = DOMAIN_NAME[dom]
        elif re.match(r"^[\w.-]+\.(com|net|org|eg|news)$", nm or ""):
            nm = DOMAIN_NAME.get(nm.replace("www.", ""), nm)
        it["source_name"] = nm
        title = clean_title(it["title"], nm)
        body = it.get("desc", "")
        place = place_of(title) or place_of(body)
        if not place:
            stats["no_place"] += 1
            continue
        age = (now - it["published_at"]).days
        if age > max_age_days:
            stats["old"] += 1
            continue
        ukey = hashlib.sha1(re.sub(r"[?#].*$", "", it["url"] or title).encode()).hexdigest()
        tkey = hashlib.sha1(norm_ar(title).encode()).hexdigest()
        if ukey in seen_url or tkey in seen_title:
            stats["dup"] += 1
            continue
        tk = tokens(title)
        if any(same_story(title, pt) for pt, _, _ in [(p[0], p[1], p[2]) for p in pub_tokens]) or any(same_story(title, qt[0]) for qt in queued_tokens):
            stats["dup"] += 1
            continue
        seen_url.add(ukey); seen_title.add(tkey)

        # لينك مباشر من Bing لو متاح
        if it.get("url_kind") == "google_redirect":
            best = max(bing, key=lambda b: jaccard(tk, tokens(b["title"])), default=None)
            if best and jaccard(tk, tokens(best["title"])) >= 0.6:
                it["url"] = best["url"]
                it["url_kind"] = "direct"

        new_title, how = rewrite_title(title)
        if how.startswith("rewritten") and fact_guard(title, new_title):
            pass
        else:
            new_title = title
            stats["fallback"] += 1

        if how != "rewritten":
            pass
        lead = "" if (how.startswith("rewritten") or not body) else ("نقلًا عن " + it["source_name"] + ": ")
        rec = dict(id=item_id(it["url"], title), title=new_title, title_original=title,
                   body=(lead + body).strip(), byline="بقلم إبراهيم خلف · مباشر من أبوخليفة",
                   source_name=it["source_name"],
                   source_domain=it.get("source_domain", ""), source_tier=it["source_tier"],
                   url=it["url"], url_kind=it["url_kind"],
                   published_at=it["published_at"].isoformat(),
                   fetched_at=now.isoformat(), place=place,
                   time_guessed=it.get("time_guessed", False),
                   rewrite=how, logo="assets/img/brand/logo-transparent-256.webp")

        gates = publish_gates(it, title, body, SETTINGS, ALLOWLIST)
        reason = " + ".join(gates) if gates else None
        if reason:
            rec["status"] = "pending"; rec["reason"] = reason
            review.append(rec)
        else:
            rec["status"] = "published"; rec["badge"] = "verified"
            auto.append(rec)

    def cluster(records):
        """يجمع الأخبار اللي بتحكي نفس القصة، ويختار واحد أساسي ويسجّل الباقي كمصادر مؤكدة."""
        used, groups = set(), []
        for i, a in enumerate(records):
            if i in used:
                continue
            grp = [a]
            ta = tokens(a["title_original"])
            for j in range(i + 1, len(records)):
                if j in used:
                    continue
                b = records[j]
                if same_story(a["title_original"], b["title_original"]):
                    grp.append(b); used.add(j)
            used.add(i)
            grp.sort(key=lambda r: (r["source_name"] not in APPROVED, r["url_kind"] != "direct", -len(r.get("body") or "")))
            primary = grp[0]
            others = [{"source_name": r["source_name"], "url": r["url"]} for r in grp[1:] if r["source_name"] != primary["source_name"]]
            if others:
                primary["also_reported_by"] = others
                if len(({o["source_name"] for o in others} | {primary["source_name"]}) & APPROVED) >= 2:
                    primary["badge"] = "confirmed_multi"
            groups.append(primary)
        return groups

    merged = cluster(auto + review)
    auto = [r for r in merged if r["status"] == "published"]
    review = [r for r in merged if r["status"] == "pending"]
    stats["auto"], stats["review"] = len(auto), len(review)
    return auto, review, stats


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--out", default="data")
    ap.add_argument("--keep", type=int, default=200)
    a = ap.parse_args()
    # الطابور في KV: لو الإعدادات مش موجودة بنقف هنا برسالة واضحة قبل أي كتابة
    queue_store.require("طابور المراجعة")
    now = datetime.now(CAIRO)
    log = []
    items = collect(now, log)
    data_dir = "data"
    def load(p, default):
        try:
            with open(p, encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return default
    published = load(os.path.join(data_dir, "news.json"), [])
    queue = queue_store.read_queue()
    auto, review, stats = process(items, published, queue, now)
    published = auto + published
    published = published[: a.keep]
    queue = review + queue
    os.makedirs(a.out, exist_ok=True)
    with open(os.path.join(a.out, "news.json"), "w", encoding="utf-8") as f:
        json.dump(published, f, ensure_ascii=False, indent=1)
    if a.dry_run:
        print("== dry-run: الطابور ما اتكتبش (كان هيتضاف %d عنصر) ==" % len(review))
    else:
        print("== الطابور في KV: +%d عنصر جديد (rev %d) ==" % (len(review), queue_store.write_queue(review)))
    print("== سحب ==")
    for n, st, c in log:
        print("  %-45s %-20s %s" % (n, st, c))
    print("== إحصاء ==  " + " | ".join("%s=%s" % (k, v) for k, v in stats.items()))
    print("== نشر تلقائي (%d) ==" % len(auto))
    for r in auto:
        print("  • [%s] %s" % (r["source_name"], r["title"]))
        if r["title"] != r["title_original"]:
            print("      كان: %s" % r["title_original"])
    print("== مراجعة (%d) ==" % len(review))
    for r in review:
        print("  • (%s) [%s] %s" % (r["reason"], r["source_name"], r["title"]))
    # صحة المصادر: آخر نجاح/فشل لكل مصدر — بيكتبها الـ workflow عشان تتابع لو مصدر وقع
    src_state = load(os.path.join(data_dir, "news_sources.json"), {})
    for name, stt, cnt in log:
        src_state[name] = {"last_run": now.isoformat(), "status": stt, "items": cnt,
                           "ok": stt == "ok"}
    with open(os.path.join(a.out, "news_sources.json"), "w", encoding="utf-8") as f:
        json.dump(src_state, f, ensure_ascii=False, indent=1)
    with open(os.path.join(a.out, "run_log.json"), "w", encoding="utf-8") as f:
        json.dump(dict(now=now.isoformat(), sources=log, stats=stats,
                       auto=len(auto), review=len(review)), f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
