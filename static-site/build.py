# -*- coding: utf-8 -*-
"""مولّد الصفحات الثابتة للتصميم الجديد — يقرا بيانات المستودع ويكتب HTML ثابت."""
import json, html, os, re, shutil

B = 'https://ibrahimahmedkhalf-netizen.github.io/mubashir-abukhalifa/'
ROOT = '/downloads/work/static-site/out'
LIVE = '/downloads/work/live'

news = json.load(open('/tmp/live-news.json'))
dirn = json.load(open('/tmp/m-directory.json'))
data = json.load(open('/tmp/m-data.json'))
settings = data.get('settings', {})
entries = dirn.get('entries', [])
cats = dirn.get('categories', [])
groups = dirn.get('groups', [])

GOLD = '#D4AF37'

def e(x): return html.escape(str(x or ''))

def img(p):
    if not p: return ''
    p = str(p).lstrip('/')
    if not p.startswith('assets/'):
        pid = p.split('/')[0]
        for base in ('assets/img/biz/', 'assets/uploads/'):
            if os.path.exists(os.path.join(LIVE, base + p)):
                return B + base + p
        return ''
    return B + p

def wa_num(v):
    for part in re.split(r'[^0-9]+', str(v or '')):
        if len(part) >= 8:
            return part
    return ''

def page(title, body, active='', desc=''):
    nav = [('/', 'الرئيسية'), ('/news.html', 'الأخبار'), ('/directory.html', 'دليل المشروعات'),
           ('/gallery.html', 'الصور'), ('/economy.html', 'الذهب والدولار'), ('/weather.html', 'الطقس'),
           ('/search.html', 'بحث'), ('/all-sections.html', 'كل الأقسام')]
    links = ''.join(
        f'<a class="navlink{" on" if href.strip("/")==active else ""}" href="{href}">{label}</a>'
        for href, label in nav)
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)} | مباشر من أبوخليفة</title>
<meta name="description" content="{e(desc or "مباشر من أبوخليفة — دليلك الشامل لأبوخليفة والقنطرة غرب والمناطق المجاورة.")}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/style.css?v=20261220b">
<script src="/assets/widgets.js" defer></script>
<script src="/assets/slider.js" defer></script>
</head>
<body>
<header><div class="wrap hd">
  <div class="icons">
    <a class="ico" href="/all-sections.html" aria-label="الأقسام"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg></a>
    <a class="ico" href="/admin.html" aria-label="حسابي"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg></a>
    <a class="ico" href="/search.html" aria-label="بحث"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg></a>
  </div>
  <a class="hd-logo" href="/"><img src="{B}assets/img/royal/logo-final-600.webp" alt="مباشر من أبوخليفة"></a>
</div>
<div class="wrap navrow">{links}</div>
</header>
<main>{body}</main>
<footer><div class="wrap fgrid">
  <div><h4>مباشر من أبوخليفة</h4><p>دليلك الشامل. أبوخليفه - القنطرة غرب - المناطق المجاورة — المنصة الإخبارية والخدمية والتجارية الأولى لخدمة أهالي مدينة أبو خليفة.</p><p>📞 01006792727 · ✉️ Ibrahim.ahmed.khalf@gmail.com</p></div>
  <div><h4>أقسام المنصة</h4><ul><li><a href="/news.html">الأخبار</a></li><li><a href="/directory.html">دليل المشروعات</a></li><li><a href="/gallery.html">صور المدينة</a></li><li><a href="/economy.html">الذهب والدولار</a></li><li><a href="/weather.html">حالة الطقس</a></li></ul></div>
  <div><h4>تواصل معنا</h4><ul><li><a href="/install.html">تثبيت التطبيق</a></li><li><a href="/video.html">الفيديو التعريفي</a></li><li><a href="/about.html">عن المنصة</a></li><li><a href="/terms.html">الشروط والخصوصية</a></li><li><a href="/admin.html">لوحة التحكم</a></li></ul></div>
</div><div class="wrap copy">© 2026 منصة «مباشر من أبو خليفة» — محافظة الإسماعيلية، مصر.</div></footer>
</body></html>'''

def fallback_card(n):
    return f'<div class="nc-fallback"><img src="{B}assets/img/royal/logo-20261217-1024.webp" alt=""><span>{e((n.get("category") or "أخبار"))}</span></div>'

def news_card(n):
    im = img(n.get('image'))
    head = f'<div class="nc-img"><img src="{im}" alt="" loading="lazy"></div>' if im else fallback_card(n)
    return f'''<a class="news-card" href="/news/{e(n['id'])}.html">
      {head}
      <div class="nc-body"><span class="nc-cat">{e(n.get("category") or "أخبار")}</span>
      <h3>{e(n.get("title"))}</h3><p>{e((n.get("body") or "")[:110])}…</p></div></a>'''

def entry_card(x):
    photo = (x.get('photos') or [None])[0]
    ip = img(photo) if photo else ''
    head = (f'<div class="act-img"><img src="{ip}" alt="" loading="lazy"></div>'
            if ip else f'<div class="act-img"><img src="{B}assets/img/royal/logo-final-600.webp" alt="" style="object-fit:contain;padding:10px;opacity:.85"></div>')
    return f'''<a class="act" href="/project/{e(x["id"])}.html">{head}
      <div class="act-tx"><b>{e(x.get("name"))}</b><span>{e(x.get("spec") or x.get("cat"))} · {e((x.get("address") or "أبوخليفة").split("—")[0].strip())}</span></div></a>'''

def write(path, content):
    full = os.path.join(ROOT, path.lstrip('/'))
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, 'w', encoding='utf-8').write(content)

shutil.rmtree(ROOT, ignore_errors=True)
os.makedirs(ROOT, exist_ok=True)
os.makedirs(os.path.join(ROOT,'assets'), exist_ok=True)
shutil.copy('/downloads/work/static-site/style.css', os.path.join(ROOT, 'assets/style.css'))
shutil.copy('/downloads/work/static-site/widgets.js', os.path.join(ROOT, 'assets/widgets.js'))
shutil.copy('/downloads/work/static-site/slider.js', os.path.join(ROOT, 'assets/slider.js'))
os.makedirs(os.path.join(ROOT,'data'), exist_ok=True)
shutil.copy('/downloads/work/live/data/prices.json', os.path.join(ROOT, 'data/prices.json'))

# ---------- الرئيسية ----------
acts = ''.join(entry_card(x) for x in entries[:10])
cards = ''.join(news_card(n) for n in news[:6])
with_photos = [x for x in entries if (x.get('photos') or []) and img((x.get('photos') or [''])[0])]
cards_grid = ''.join(entry_card(x) for x in with_photos[:12])
home = f'''
<div class="hero"><div class="hero-bg"></div><div class="wrap hero-in">
  <div class="hero-brand">
    <img class="hero-logo" src="{B}assets/img/royal/logo-final-600.webp" alt="مباشر من أبوخليفة">
    <div class="founder"><img src="{B}assets/img/royal/founder-ring-536.webp" alt="إبراهيم خلف"></div>
    <div class="founder-name">إبراهيم خلف</div>
    <div class="founder-role">مؤسس ومشرف المنصة</div>
  </div>
  <div><span class="hero-line"><img src="{B}assets/img/eldameer-red-plate-soft.webp" alt="الضمير"> تصدر من مؤسسة الضمير الإعلامية</span></div>
  <h1>دليلك الشامل لأبوخليفة والقنطرة غرب</h1>
  <p class="sub">كل اللي بتدور عليه في منطقتك.. بين إيديك — أخبار، دليل مشروعات، خريطة، صور، أسعار وطقس.</p>
  <div><span class="chip">📍 مدينة أبو خليفة — القنطرة غرب — محافظة الإسماعيلية</span></div>
  <div class="searchbox hero-search"><form class="srow" action="/search.html"><input name="q" type="search" placeholder="محل، دكتور، خدمة أو منتج…" aria-label="بحث"><button>ابحث</button></form></div>
  <div class="quick"><a class="qbtn qbtn-inst" href="/install.html">حمّل التطبيق</a>
    <a class="qbtn qbtn-grp" href="https://www.facebook.com/share/g/14yh98PvfrP/" target="_blank" rel="noopener">جروب القرية</a></div>
</div></div>

<section class="wrap"><a class="reg-cta" href="/register.html">
  <span class="reg-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0A192F" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span>
  <span><b>سجل نشاطك أو أعلن على المنصة</b><small>مجانًا — وبيظهر بعد المراجعة</small></span>
</a></section>

<section class="wrap"><a class="dir-block" href="/directory.html">
  <span class="dir-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F5D061" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7l2.5-3h5L13 7"/><path d="M9 12h6"/></svg></span>
  <span class="dir-tx"><b>دليل المشروعات</b><small>{len(entries)} نشاط في {len(cats)} قسم — محلات وخدمات وأطباء ومعامل ومصانع</small></span>
  <span class="dir-go">افتح الدليل ‹</span>
</a></section>

<section class="wrap"><div class="info">
  <a class="card" href="/economy.html"><div class="lbl">بورصة الدواجن</div><div class="val" id="v-poultry">80–85 ج</div><div class="hint">كيلو الفراخ البيضاء</div></a>
  <a class="card" href="/economy.html"><div class="lbl">ذهب عيار 21</div><div class="val" id="v-gold">٥٬٦٢٧ ج</div><div class="hint">رادار الذهب</div></a>
  <a class="card" href="/economy.html"><div class="lbl">الدولار (USD)</div><div class="val" id="v-usd">54.22 ج</div><div class="hint">البنك المركزي المصري</div></a>
  <a class="card" href="/weather.html"><div class="lbl">حالة الطقس</div><div class="val" id="v-weather">صحو 19°</div><div class="hint">تحديث تلقائي</div></a>
</div></section>

<section class="wrap"><div class="sec-head"><h2>أنشطة من البلد</h2><a class="more" href="/directory.html">كل الأنشطة ‹</a></div>
  <div class="act-track" data-marquee>{acts}</div></section>

<section class="wrap"><div class="sec-head"><h2>أحدث أخبار أبو خليفة</h2><a class="more" href="/news.html">كل الأخبار ‹</a></div>
  <div class="news-grid">{cards}</div></section>'''
write('/index.html', page('الرئيسية', home, active=''))

# ---------- الأخبار ----------
allcards = ''.join(news_card(n) for n in news)
write('/news.html', page('الأخبار', f'<section class="wrap"><div class="sec-head"><h2>أحدث أخبار أبو خليفة</h2><span class="more">{len(news)} خبر</span></div><div class="news-grid">{allcards}</div></section>', active='news.html'))

# ---------- صفحة الخبر ----------
for n in news:
    im = img(n.get('image'))
    paras = ''.join(f'<p>{e(p)}</p>' for p in (n.get('body') or '').split('\n\n') if p.strip())
    body = f'''<article class="wrap article">
      <a class="back" href="/news.html">‹ كل الأخبار</a>
      <h1>{e(n.get("title"))}</h1>
      <div class="meta"><span class="nc-cat">{e(n.get("category") or "أخبار")}</span><span>{e((n.get("published_at") or "")[:10])}</span><span>{e(n.get("byline") or "إبراهيم خلف")}</span></div>
      {f'<div class="art-img"><img src="{im}" alt=""></div>' if im else ''}
      <div class="art-body">{paras}</div>
      <div class="share"><span>شارك الخبر:</span>
        <a href="https://www.facebook.com/sharer/sharer.php?u=" target="_blank" rel="noopener">فيسبوك</a>
        <a href="https://wa.me/?text=" target="_blank" rel="noopener">واتساب</a>
        <a href="https://t.me/share/url?url=" target="_blank" rel="noopener">تيليجرام</a></div>
    </article>'''
    write(f'/news/{n["id"]}.html', page(n['title'], body, active='news.html', desc=(n.get('body') or '')[:150]))

# ---------- الدليل ----------
ecards = ''.join(entry_card(x) for x in entries)
write('/directory.html', page('دليل المشروعات', f'<section class="wrap"><div class="sec-head"><h2>دليل مشروعات أبو خليفة</h2><span class="more">{len(entries)} نشاط</span></div><div class="act-track" data-marquee>{ecards}</div></section>', active='directory.html'))

for x in entries:
    photos = ''.join(f'<img src="{img(p)}" alt="" loading="lazy">' for p in (x.get('photos') or [])[:8])
    phones = ''.join(f'<a class="pill" href="tel:{wa_num(p)}">{e(p)}</a>' for p in (x.get('phones') or []) if wa_num(p))
    wn = wa_num(x.get('whatsapp'))
    wa = f'<a class="btn btn-gold" href="https://wa.me/{wn}" target="_blank" rel="noopener">واتساب</a>' if wn else ''
    maps = f'<a class="btn btn-ghost" href="{e(x.get("maps"))}" target="_blank" rel="noopener">الخريطة</a>' if x.get('maps') else ''
    body = f'''<article class="wrap article">
      <a class="back" href="/directory.html">‹ الدليل</a>
      <h1>{e(x.get("name"))}</h1>
      <div class="meta"><span class="nc-cat">{e(x.get("spec") or x.get("cat"))}</span><span>{e(x.get("address"))}</span></div>
      {f'<div class="gallery-row">{photos}</div>' if photos else ''}
      <div class="art-body"><p>{e(x.get("about"))}</p></div>
      <div class="kv"><div><b>المواعيد</b><span>{e(x.get("hours") or "—")}</span></div>
        <div><b>العنوان</b><span>{e(x.get("address") or "—")}</span></div>
        <div><b>التواصل</b><span>{phones or "—"}</span></div></div>
      <div class="cta-row">{wa}{maps}</div>
    </article>'''
    write(f'/project/{x["id"]}.html', page(x['name'], body, active='directory.html'))

# ---------- كل الأقسام ----------
sec = ''.join(f'<a class="sec-tile" href="/directory.html"><b>{e(c.get("name"))}</b><span>{sum(1 for x in entries if x.get("cat")==c.get("id"))} نشاط</span></a>' for c in cats)
write('/all-sections.html', page('كل الأقسام', f'<section class="wrap"><div class="sec-head"><h2>كل الأقسام</h2></div><div class="sec-grid">{sec}</div></section>', active='all-sections.html'))

# ---------- دليلك ----------
bycat = {}
for x in entries: bycat.setdefault(x.get('cat'), []).append(x)
blocks = ''
for c in cats:
    items = bycat.get(c.get('id')) or []
    if not items: continue
    lis = ''.join(f'<li><a href="/project/{e(x["id"])}.html">{e(x.get("name"))}</a> <small>{e(x.get("spec"))}</small></li>' for x in items)
    blocks += f'<div class="card cat-block"><h3>{e(c.get("name"))} <small>({len(items)})</small></h3><ul>{lis}</ul></div>'
write('/daleel.html', page('دليلك', f'<section class="wrap"><div class="sec-head"><h2>دليلك — كل الأنشطة</h2><span class="more">{len(entries)} نشاط</span></div><div class="grid2">{blocks}</div></section>', active='daleel.html'))

# ---------- المعرض ----------
gal_dir = os.path.join(LIVE, 'assets/img/gallery')
gals = sorted(os.listdir(gal_dir))[:40] if os.path.isdir(gal_dir) else []
tiles = ''.join(f'<a class="gal" href="{B}assets/img/gallery/{f}"><img src="{B}assets/img/gallery/{f}" alt="" loading="lazy"></a>' for f in gals if f.lower().endswith(('.jpg','.png','.webp')))
write('/gallery.html', page('صور أبوخليفة', f'<section class="wrap"><div class="sec-head"><h2>صور مدينة أبو خليفة</h2><span class="more">{len(gals)} صورة</span></div><div class="gal-grid">{tiles}</div></section>', active='gallery.html'))

# ---------- الفيديو ----------
vids = [('abu','القرية كلها بقت في إيدك… مباشر من أبوخليفة'),('bulletin','من قرية أبوخليفة'),('car','مباشر من أبوخليفة، إبراهيم خلف'),('nashra','نشرة أخبار مباشر من أبوخليفة — تقديم: إبراهيم خلف'),('village','من بوابة أبوخليفة… وغروب الشمس على البلد'),('duck','كارتون: بطة على شط البحر')]
vcards = ''.join(f'''<div class="vcard"><video controls preload="none" playsinline poster="{B}assets/video/{i}.jpg"><source src="{B}assets/video/{i}.mp4" type="video/mp4"></video><p>{e(t)}</p></div>''' for i,t in vids)
write('/video.html', page('فيديو تعريفي', f'<section class="wrap"><div class="sec-head"><h2>فيديوهات مباشر من أبوخليفة</h2></div><div class="vgrid">{vcards}</div><div class="card" style="margin-top:18px"><h3>الفيلم التعريفي</h3><video controls preload="none" playsinline poster="{B}assets/video/mubashir-promo-poster.webp" style="width:100%;border-radius:14px"><source src="{B}assets/video/mubashir-promo-16x9.mp4" type="video/mp4"></video></div></section>', active='video.html'))

# ---------- عن المنصة / الشروط / التثبيت ----------
about = f'''<section class="wrap article"><h1>عن المنصة</h1><div class="art-body">
<p>«مباشر من أبوخليفة» منصة إخبارية وخدمية وتجارية تخدم أهالي مدينة أبو خليفة ومركز القنطرة غرب والمناطق المجاورة.</p>
<p>المنصة بتجمع الأخبار، ودليل المشروعات والأنشطة، وخريطة المدينة، وصور البلد، وأسعار الذهب والدولار، وحالة الطقس، وأرقام الطوارئ — في مكان واحد.</p>
<p>تصدر من مؤسسة الضمير الإعلامية — إشراف وإدارة: إبراهيم خلف.</p></div></section>'''
write('/about.html', page('عن المنصة', about, active='about.html'))

terms = '''<section class="wrap article"><h1>الشروط وسياسة الخصوصية</h1><div class="art-body">
<p>بيانات كل نشاط مسؤولية صاحب النشاط نفسه، والمنصة ناشر. النشاط ما بيتنشرش إلا بموافقة صاحبه وبعد مراجعة.</p>
<p>المنصة بتحتفظ ببيانات التسجيل (الاسم، رقم التواصل، بيانات النشاط) لغرض العرض والتواصل فقط، وما بتشاركهاش مع أي طرف تالت.</p>
<p>طلب شيل أي نشاط بيتم بطلب من صاحبه وبعد التأكد من ملكيته.</p></div></section>'''
write('/terms.html', page('الشروط والخصوصية', terms, active='terms.html'))

install = f'''<section class="wrap article"><h1>ثبّت المنصة على موبايلك</h1><div class="art-body">
<p>تخليها أيقونة على شاشة موبايلك وتفتحها بضغطة، زي أي تطبيق — من غير تحميل من متجر.</p>
<div class="card"><h3>أندرويد (كروم)</h3><p>افتح المنصة في كروم ← دوس على قائمة المتصفح (⋮) ← «إضافة إلى الشاشة الرئيسية» ← «تثبيت».</p></div>
<div class="card" style="margin-top:10px"><h3>آيفون (سفاري)</h3><p>افتح المنصة في سفاري ← دوس زر المشاركة ⬆︎ ← «إضافة إلى الشاشة الرئيسية» ← «إضافة».</p></div>
<p style="margin-top:12px">ملاحظة: التثبيت مش بيشتغل من جوه متصفح فيسبوك أو واتساب — افتح اللينك في كروم أو سفاري.</p></div></section>'''
write('/install.html', page('تثبيت التطبيق', install, active='install.html'))

# ---------- الطقس والاقتصاد ----------
weather = '''<section class="wrap"><div class="sec-head"><h2>حالة الطقس في أبو خليفة</h2></div>
<div class="info"><div class="card"><div class="lbl">الآن</div><div class="val">سماء صافية 19°</div><div class="hint">رطوبة 38% • رياح 13 كم/س</div></div>
<div class="card"><div class="lbl">المصدر</div><div class="val">تحديث يومي</div><div class="hint">بيانات الطقس بتتحدث تلقائيًا على المنصة</div></div></div></section>'''
write('/weather.html', page('حالة الطقس', weather, active='weather.html'))

economy = '''<section class="wrap"><div class="sec-head"><h2>أسعار الذهب والدولار</h2></div>
<div class="info"><div class="card"><div class="lbl">ذهب عيار 21</div><div class="val" id="v-gold">٥٬٥٧٢ ج</div><div class="hint">رادار الذهب</div></div>
<div class="card"><div class="lbl">الدولار (USD)</div><div class="val" id="v-usd">54.15 ج</div><div class="hint">البنك المركزي المصري</div></div>
<div class="card"><div class="lbl">بورصة الدواجن</div><div class="val" id="v-poultry">80–85 ج</div><div class="hint">جريدة المال — بورصة الدواجن</div></div></div></section>'''
write('/economy.html', page('الذهب والدولار', economy, active='economy.html'))

# ---------- البحث ----------
index = [{'t': n['title'], 'u': f'/news/{n["id"]}.html', 'k': 'خبر'} for n in news] + \
        [{'t': x['name'], 'u': f'/project/{x["id"]}.html', 'k': x.get('spec') or x.get('cat') or 'نشاط'} for x in entries]
search = f'''<section class="wrap"><div class="sec-head"><h2>بحث في المنصة</h2></div>
<div class="searchbox" style="margin:0 auto"><label for="sq">بتدور على إيه؟</label>
<form class="srow" onsubmit="return false"><input id="sq" type="search" placeholder="محل، دكتور، خدمة أو خبر…"><button type="button" onclick="doSearch()">ابحث</button></form></div>
<div id="results" class="grid2" style="margin-top:16px"></div></section>
<script>const IDX={json.dumps(index, ensure_ascii=False)};
function doSearch(){{const q=(document.getElementById('sq').value||'').trim();const box=document.getElementById('results');
if(!q){{box.innerHTML='';return;}}
const r=IDX.filter(x=>x.t.includes(q)||(x.k||'').includes(q)).slice(0,40);
box.innerHTML=r.length?r.map(x=>`<a class="card res" href="${{x.u}}"><b>${{x.t}}</b><span>${{x.k||''}}</span></a>`).join(''):'<p class="muted">مفيش نتائج.</p>';}}
document.getElementById('sq').addEventListener('input',doSearch);</script>'''
write('/search.html', page('بحث', search, active='search.html'))

reg = '''<section class="wrap article"><h1>سجل نشاطك على المنصة</h1>
<p class="muted">املأ البيانات وابعت الطلب على واتساب — بيتراجع وبينشر بعد الموافقة، والظهور مجاني.</p>
<div class="card" style="margin-top:12px">
  <div class="frow"><label>اسم النشاط</label><input id="r-name" placeholder="مثال: معرض الأبرار للمراتب"></div>
  <div class="frow"><label>القسم</label><select id="r-cat">{''.join(f'<option>{e(c.get("name"))}</option>' for c in cats)}</select></div>
  <div class="frow"><label>اسم المسؤول</label><input id="r-owner" placeholder="اسم صاحب النشاط"></div>
  <div class="frow"><label>رقم الموبايل</label><input id="r-phone" inputmode="tel" placeholder="01xxxxxxxxx"></div>
  <div class="frow"><label>رقم واتساب (اختياري)</label><input id="r-wa" inputmode="tel" placeholder="01xxxxxxxxx"></div>
  <div class="frow"><label>العنوان</label><input id="r-addr" placeholder="الشارع والعلامة المميزة"></div>
  <div class="frow"><label>المواعيد</label><input id="r-hours" placeholder="من ١٠ ص لـ ١٠ م"></div>
  <div class="frow"><label>نبذة عن النشاط</label><textarea id="r-about" rows="3" placeholder="الخدمات والمنتجات"></textarea></div>
  <button class="btn btn-gold" onclick="sendReg()">ابعت الطلب على واتساب</button>
  <p id="reg-msg" class="muted" style="margin-top:8px"></p>
</div></section>
<script>
function sendReg(){{
  var v=function(id){{return (document.getElementById(id).value||'').trim();}};
  if(!v('r-name')||!v('r-phone')){{document.getElementById('reg-msg').textContent='الاسم ورقم الموبايل مطلوبين';return;}}
  var msg=['طلب تسجيل نشاط — مباشر من أبوخليفة','','النشاط: '+v('r-name'),'القسم: '+v('r-cat'),'المسؤول: '+v('r-owner'),'الموبايل: '+v('r-phone'),'واتساب: '+v('r-wa'),'العنوان: '+v('r-addr'),'المواعيد: '+v('r-hours'),'نبذة: '+v('r-about')].join('\n');
  window.open('https://wa.me/201006792727?text='+encodeURIComponent(msg),'_blank','noopener');
  document.getElementById('reg-msg').textContent='فتحنا واتساب — ابعت الرسالة وهنراجعها.';
}}
</script>'''
write('/register.html', page('سجل نشاطك', reg))

print('pages written to', ROOT)
