/* bundle js: 11 files, generated 2026-12-16 */
/* ==== store.js ==== */
/* store.js — تحميل بيانات التطبيق من data/data.json (الملف هو قاعدة البيانات، على GitHub) */
window.MB = {
  async loadData() {
    const res = await fetch('data/data.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('تعذر تحميل البيانات');
    return res.json();
  },

  /* ثوابت منطقة الكتابة داخل الإطار (نِسَب من الصورة الأصلية 1054×1492) */
  FRAME_RECT: { x: 0.09, y: 0.19, w: 0.82, h: 0.64 }
};

;
/* ==== directory.js ==== */
/* directory.js — دليل أبوخليفة: الأقسام، البحث، أزرار الاتصال، وتسجيل الأنشطة */
/* WEBP_SWAP: صور المصغّرات بقت webp */
(function () {
  'use strict';

  const S = { data: null, settings: {}, cat: 'all', spec: 'all', q: '', quick: [], quickLabel: '', regSent: false };
  const $ = (id) => document.getElementById(id);

  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* تطبيع العربي: نشيل التشكيل ونوحّد الألف والياء والتاء المربوطة */
  const norm = (s) => String(s || '').toLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ئ/g, 'ي').replace(/ؤ/g, 'و').replace(/ة/g, 'ه')
    .replace(/[^\u0600-\u06FF0-9a-z\s]/g, ' ')
    .replace(/\s+/g, ' ').trim();

  function intl(p) {
    let d = String(p || '').replace(/\D/g, '');
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.charAt(0) === '0') d = '20' + d.slice(1);
    return d;
  }
  /* أرقام الخدمات القصيرة (إسعاف 123، مطافئ 180…) بتتطلب زي ما هي من غير كود دولة */
  const telHref = (p) => { const n = String(p || '').replace(/\D/g, ''); if (!n) return 'tel:'; return 'tel:' + (n.length <= 5 ? n : '+' + intl(p)); };
  const waHref = (p) => 'https://wa.me/' + intl(p);

  /* أرقام التليفون: بنحوّل الأرقام العربي (٠١٢) لأرقام إنجليزي ونشيل أي حاجة مش رقم،
     عشان اللي بيكتب من كيبورد عربي يتقبل والرقم يوصل لإبراهيم بالأرقام اللي يتصل بيها */
  const toLatinDigits = (v) => String(v == null ? '' : v)
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06F0));
  function localPhone(v) {
    let d = toLatinDigits(v).replace(/\D/g, '');
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.indexOf('20') === 0 && d.length >= 11) d = '0' + d.slice(2);
    return d;
  }
  const isMobile = (d) => /^01[0125]\d{8}$/.test(d);
  const isLandline = (d) => /^0[2-9]\d{7,8}$/.test(d);
  const isPhone = (d) => isMobile(d) || isLandline(d);

  /* نص الموافقة المعتمد — نفسه اللي في edit.html و assets/js/joy-pages.js */
  const CONSENT = '*إقرار الموافقة وإخلاء المسؤولية*\n\nأقر أنا صاحب النشاط أو المفوض عنه بصحة جميع البيانات المقدمة، وأوافق على نشرها عبر منصة «مباشر من أبوخليفة – دليلك».\n\nوأقر بأن دور المنصة يقتصر على عرض البيانات وتسهيل التواصل بين العملاء وأصحاب الأنشطة، ولا تتحمل المنصة مسؤولية أي اتفاقات أو تعاملات أو معاملات أو خلافات تنشأ بين الطرفين، وتظل المسؤولية على أطراف التعامل، كلٌ فيما يخصه، وفقًا للقانون.\n\nكما أوافق على الاحتفاظ بطلب التسجيل كإثبات للموافقة، ويحق لي طلب تعديل بياناتي أو حذفها خلال مدة أقصاها 3 أيام عمل من تقديم الطلب.\n\nأوافق على ما سبق وأتحمل مسؤولية صحة بياناتي.';

  function fmtDate(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || ''));
    if (!m) return String(v || '');
    const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return Number(m[3]) + ' ' + months[Number(m[2]) - 1] + ' ' + m[1];
  }

  function fmtPhone(p) {
    const d = String(p || '').replace(/\D/g, '');
    if (d.length === 11) return d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7);
    return d;
  }

  /* قوائم الأنواع الفرعية: التخصصات للأطباء + subs لباقي الأقسام */
  function subOf(id) {
    if (id === 'doctors') return { label: 'التخصص', all: 'كل التخصصات', items: (S.data && S.data.specialties) || [] };
    const x = ((S.data && S.data.subs) || {})[id];
    return x ? { label: x.label || 'النوع', all: 'الكل', items: x.items || [] } : null;
  }
  const PRICED = { propertyads: 1, buysell: 1 };

  /* الأقسام اللي فيها نشاط بس هي اللي بتظهر في الشبكة وفي الشرائح.
     القسم الفاضي بيفضل في البيانات وفي اختيارات التسجيل، وبيظهر لوحده أول ما ينزل فيه نشاط. */
  /* النشاط ممكن يبقى في أكتر من قسم: cat هو القسم الأساسي، وcats أقسام إضافية (زي محلات الأقمشة) */
  function inCat(e, id) {
    return !!e && (e.cat === id || (Array.isArray(e.cats) && e.cats.indexOf(id) !== -1));
  }
  function hasEntries(id) {
    return ((S.data && S.data.entries) || []).some((e) => inCat(e, id));
  }
  /* أقسام طلب صاحب التطبيق إنها تفضل ظاهرة حتى وهي فاضية */
  const ALWAYS_SHOWN = { personal: 1, cars: 1, salon: 1, accessories: 1, reciters: 1, elec: 1, cleaning: 1, shipping: 1, tourism: 1, perfume: 1, crafts: 1 };
  function shownCats() {
    return ((S.data && S.data.categories) || []).filter((c) => ALWAYS_SHOWN[c.id] || hasEntries(c.id));
  }

  function catOf(id) {
    return ((S.data && S.data.categories) || []).find((c) => c.id === id) || { id: id, name: id, icon: '' };
  }

  /* ---------- عرض الأقسام والتخصصات ---------- */
  function renderChips(scrollActive) {
    const cats = [{ id: 'all', name: 'كل الأقسام' }]
      .concat(liveOffers().length ? [{ id: 'offers', name: 'العروض' }] : [])
      .concat(shownCats());
    $('dir-chips').innerHTML = cats
      .map((c) => '<button class="chip' + (S.cat === c.id ? ' on' : '') + '" data-cat="' + esc(c.id) + '">' + esc(c.name) + '</button>')
      .join('');

    const specBox = $('dir-specs');
    const sub = S.cat === 'all' ? null : subOf(S.cat);
    if (sub && sub.items.length) {
      const specs = sub.items;
      specBox.classList.remove('hidden');
      specBox.innerHTML = ['<button class="chip spec' + (S.spec === 'all' ? ' on' : '') + '" data-spec="all">' + esc(sub.all) + '</button>']
        .concat(specs.map((s) => '<button class="chip spec' + (S.spec === s ? ' on' : '') + '" data-spec="' + esc(s) + '">' + esc(s) + '</button>'))
        .join('');
    } else {
      specBox.classList.add('hidden');
      specBox.innerHTML = '';
    }

    /* خلّي القسم المختار ظاهر في الشريط */
    const on = scrollActive && document.querySelector('#dir-chips .chip.on');
    if (on && on.scrollIntoView) {
      try { on.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {}
    }
  }

  /* ---------- العروض: عرض ساري = نص مكتوب، وتاريخ الانتهاء (لو موجود) لسه ما عدّاش ----------
     النشاط اللي ماعندهوش عرض مابيتأثرش بأي حاجة هنا. */
  function offerToday() { return new Date().toISOString().slice(0, 10); }
  function offerOf(e) {
    const o = e && e.offer;
    if (!o || !String(o.text || '').trim()) return null;
    if (o.until && String(o.until) < offerToday()) return null;
    return o;
  }
  function liveOffers() { return ((S.data && S.data.entries) || []).filter(offerOf); }
  function offerLine(e) {
    const o = offerOf(e);
    if (!o) return '';
    return '<div class="o-line"><b>عرض:</b> ' + esc(o.text) +
      (o.until ? ' <span class="o-until">لحد ' + esc(fmtDate(o.until)) + '</span>' : '') + '</div>';
  }

  /* ---------- عرض النتائج ---------- */
  function matches(e) {
    if (window.MB_AREA && !MB_AREA.match(e)) return false;
    if (S.quick && S.quick.length && !S.quick.some((c) => inCat(e, c))) return false;
    if (S.cat === 'offers') { if (!offerOf(e)) return false; }
    else if (S.cat !== 'all' && !inCat(e, S.cat)) return false;
    if (S.spec !== 'all' && subOf(S.cat) && e.spec !== S.spec) return false;
    if (!S.q) return true;
    const hay = norm([e.name, e.spec, e.sub, e.address, (e.tags || []).join(' '), e.price, e.area, e.rooms, (e.phones || []).join(' ')].join(' '));
    return S.q.split(' ').every((w) => hay.indexOf(w) !== -1);
  }

  const IMG_DIR = 'assets/img/biz/';
  const imgSrc = (p) => (/^(https?:|assets\/)/.test(p) ? p : IMG_DIR + p);
  /* نسخة العرض الخفيفة للكروت والشرايط بس — الأصل بيفضل في التفاصيل والتكبير */
  /* المصغّر للصور اللي في uploads بس. صور الأنشطة الجديدة (assets/img/biz) بتفضل زي ما هي. */
  const thumbSrc = (p) => {
    const s = String(imgSrc(p));
    return s.indexOf('assets/uploads/') === 0
      ? s.replace('assets/uploads/', 'assets/thumbs/').replace(/\.(jpe?g|png)$/i, '.webp')
      : s;
  };

  function logoHtml(e, cls) {
    const letter = (String(e.name || '').replace(/^(د\.|دكتور|الدكتور|صيدلية|محل|مستشفى)\s*/, '').trim().charAt(0)) || '•';
    const ph = '<span class="logo-ph">' + esc(letter) + '</span>';
    if (e.logo) {
      const logoSrc = cls === 'lg' ? imgSrc(e.logo) : thumbSrc(e.logo);
      return ('<span class="biz-logo ' + cls + '"><img src="' + esc(logoSrc) + '" data-full="' + esc(imgSrc(e.logo)) + '" alt="' + esc('لوجو ' + e.name) + '" loading="lazy" decoding="async" onerror="if(this.dataset.full&&this.src.indexOf(this.dataset.full)<0){this.onerror=null;this.src=this.dataset.full}else{this.parentNode.innerHTML=this.parentNode.dataset.ph}" data-x="1"></span>')
        .replace('<span class="biz-logo ' + cls + '">', '<span class="biz-logo ' + cls + '" data-ph="' + esc(ph) + '">');
    }
    return '<span class="biz-logo ' + cls + '">' + ph + '</span>';
  }

  /* أرقام واتساب النشاط: رقم واحد أو أكتر، وكل رقم ممكن يكون قبله اسم الفرع
     مثال: "أبوخليفة: 01013206563 - القنطرة غرب: 01039213010" */
  function waList(v) {
    const raw = Array.isArray(v) ? v.join(' - ') : String(v || '');
    const out = [];
    raw.split(/[-–—,\u060C\/\n]+/).forEach(function (seg) {
      const d = seg.replace(/\D/g, '');
      if (d.length < 8) return;
      if (out.some(function (o) { return o.num === d; })) return;
      const label = String(seg.split(/\d/)[0] || '').replace(/[:\u061A\s]+/g, ' ').trim();
      out.push({ num: d, label: label });
    });
    if (!out.length) {
      const d = raw.replace(/\D/g, '');
      if (d.length >= 8) out.push({ num: d, label: '' });
    }
    return out;
  }

  function actsHtml(e) {
    const phones = (e.phones || []).filter(Boolean);
    let acts = phones
      .map((p) => '<a class="call" href="' + esc(telHref(p)) + '"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M21.5 16.9v2.6a1.9 1.9 0 0 1-2.1 1.9 18.9 18.9 0 0 1-8.2-2.9 18.6 18.6 0 0 1-5.7-5.7A18.9 18.9 0 0 1 2.6 4.6 1.9 1.9 0 0 1 4.5 2.5h2.6a1.9 1.9 0 0 1 1.9 1.6c.1.9.3 1.8.7 2.7a1.9 1.9 0 0 1-.4 2L8.1 9.9a15 15 0 0 0 5.7 5.7l1.1-1.1a1.9 1.9 0 0 1 2-.4c.9.3 1.8.6 2.7.7a1.9 1.9 0 0 1 1.6 1.9Z"/></svg> <bdi dir="ltr">' + esc(fmtPhone(p)) + '</bdi></a>')
      .join('');
    const was = waList(e.whatsapp);
    was.forEach((w) => {
      acts += '<a class="wa" href="' + esc(waHref(w.num)) + '" target="_blank" rel="noopener">واتساب' +
        (w.label ? ' ' + esc(w.label) : '') +
        ((was.length > 1 || w.label) ? ' <bdi dir="ltr">' + esc(fmtPhone(w.num)) + '</bdi>' : '') + '</a>';
    });
    if (e.maps && !e.noLoc) acts += '<a href="' + esc(e.maps) + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> الموقع</a>';
    if (e.site) acts += '<a class="site" href="' + esc(e.site) + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/></svg> الموقع</a>';
    return acts;
  }

  function dirHref(e) {
    if (e.maps) return e.maps;
    const q = [e.name, e.address, 'أبوخليفة'].filter(Boolean).join(' ');
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  }

  function reportHref(e) {
    const admin = String((S.settings && S.settings.phone1) || '01006792727').replace(/\D/g, '');
    const txt = 'بلاغ عن بيانات في مباشر من أبوخليفة\n' + 'النشاط: ' + (e.name || '') + '\nالكود: ' + (e.id || '') + '\nاللي محتاج تصحيح: ';
    return 'https://wa.me/' + intl(admin) + '?text=' + encodeURIComponent(txt);
  }

  /* بيانات الإعلان العقاري: المساحة وعدد الغرف (بتظهر بس لو موجودة) */
  function adBits(e) {
    const bits = [];
    if (e.area) bits.push('<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M3.5 15.5 15.5 3.5l5 5-12 12z"/><path d="m7 11 2 2M10.5 7.5l2 2"/></svg> ' + e.area);
    if (e.rooms) bits.push('<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M2.5 18.5V8M2.5 12.5h19v6"/><path d="M6.5 12.5V9.5h5.5v3"/></svg> ' + (/[^\d\s]/.test(e.rooms) ? e.rooms : e.rooms + ' غرف'));
    return bits.join(' · ');
  }

  /* ---------- معرض صور النشاط: صورة كبيرة + شريط مصغرات + عرض ملء الشاشة ----------
     نفس الشكل لكل الأنشطة اللي عندها صور. النشاط اللي ماعندهوش صور مابيعرضش أي إطار. */
  function galBtn(e, p, i, cls, label) {
    const fit = e.fit === 'contain' ? ' fit-contain' : '';
    return '<button class="' + cls + fit + '" type="button" data-gal="' + i + '" data-full="' + esc(imgSrc(p)) + '" aria-label="' + esc(label) + '">' +
      '<img src="' + esc(thumbSrc(p)) + '" data-full="' + esc(imgSrc(p)) + '" alt="' + esc(e.name + ' — صورة ' + (i + 1)) + '" loading="lazy" decoding="async" onerror="if(this.dataset.full){this.onerror=null;this.src=this.dataset.full}">' +
      '</button>';
  }
  /* لوجو النشاط كصورة أساسية (logoLead): بيتعرض كامل من غير قص على أرضية كحلي،
     وصور الشغل كلها تفضل تحته في نفس شريط المصغرات ونفس التكبير */
  function logoHero(e) {
    /* اللوجو الشفاف (png): من غير ظل مستطيل حوالين الصورة، ظل ناعم على شكل الرسم نفسه */
    const cut = /\.png(\?|$)/i.test(String(e.logo)) ? ' is-cut' : '';
    return '<div class="g-mark' + cut + '">' +
      '<img src="' + esc(imgSrc(e.logo)) + '" data-full="' + esc(imgSrc(e.logo)) + '" alt="' + esc('لوجو ' + e.name) + '" loading="lazy" decoding="async" onerror="if(this.dataset.full&&this.src.indexOf(this.dataset.full)<0){this.onerror=null;this.src=this.dataset.full}">' +
      '</div>';
  }
  function galleryHtml(e) {
    const photos = (e.photos || []).filter(Boolean);
    const logoFirst = !!(e.logoLead && e.logo);
    if (!photos.length && !logoFirst) return '';
    const lead = logoFirst ? logoHero(e) : galBtn(e, photos[0], 0, 'g-lead', 'تكبير صورة ' + e.name);
    const showStrip = photos.length > 1 || (logoFirst && photos.length === 1);
    const strip = showStrip
      ? '<div class="g-strip">' + photos.map((p, i) => galBtn(e, p, i, 'g-t', 'صورة ' + (i + 1) + ' من ' + photos.length)).join('') + '</div>'
      : '';
    return '<div class="g-gal' + (logoFirst ? ' has-mark' : '') + '">' + lead + strip + '</div>';
  }

  /* عرض الصور ملء الشاشة: صور النشاط كلها، تنقّل بالسهم أو الأزرار، ويتقفل بالضغط أو Esc */
  var Z = null;
  function zoomBuild() {
    const box = $('dir-zoom');
    if (!box || box.dataset.built) return box;
    box.innerHTML = '<img id="dir-zoom-img" alt="">' +
      '<button class="z-btn z-prev" type="button" aria-label="الصورة السابقة">‹</button>' +
      '<button class="z-btn z-next" type="button" aria-label="الصورة اللي بعدها">›</button>' +
      '<span class="z-count" id="dir-zoom-count"></span>' +
      '<button class="z-btn z-x" type="button" aria-label="قفل الصورة">✕</button>';
    box.dataset.built = '1';
    box.addEventListener('click', function (ev) {
      if (ev.target.closest('.z-prev')) { zoomStep(-1); return; }
      if (ev.target.closest('.z-next')) { zoomStep(1); return; }
      zoomClose();
    });
    return box;
  }
  function zoomPaint() {
    if (!Z) return;
    const img = $('dir-zoom-img');
    if (img) img.src = Z.srcs[Z.i];
    const cnt = $('dir-zoom-count');
    if (cnt) cnt.textContent = Z.srcs.length > 1 ? (Z.i + 1) + ' / ' + Z.srcs.length : '';
    const box = $('dir-zoom');
    if (box) {
      const nav = box.querySelectorAll('.z-prev, .z-next');
      for (let i = 0; i < nav.length; i++) nav[i].style.display = Z.srcs.length > 1 ? '' : 'none';
    }
  }
  function zoomOpen(srcs, i) {
    const list = (srcs || []).filter(Boolean);
    if (!list.length) return;
    Z = { srcs: list, i: Math.max(0, Math.min(i || 0, list.length - 1)) };
    const box = zoomBuild();
    if (!box) return;
    zoomPaint();
    box.classList.add('open');
    document.body.classList.add('noscroll');
  }
  function zoomStep(d) {
    if (!Z) return;
    Z.i = (Z.i + d + Z.srcs.length) % Z.srcs.length;
    zoomPaint();
  }
  function zoomClose() {
    const box = $('dir-zoom');
    if (box) box.classList.remove('open');
    const m = $('dir-modal');
    if (!m || !m.classList.contains('open')) document.body.classList.remove('noscroll');
    Z = null;
  }

  /* قائمة خدمات النشاط: بتظهر كشرائح على الكارت وكمجموعات في نافذة التفاصيل.
     مفيش أي نشاط عنده الخانة دي بيتأثر — كل حاجة اختيارية. */
  function svcItems(e) {
    return ((e.services || [])).reduce(function (a, g) { return a.concat(g && g.items ? g.items : []); }, []).filter(Boolean);
  }
  function svcCard(e) {
    const items = svcItems(e);
    if (!items.length) return '';
    return '<div class="svc-card"><b>' + esc(e.servicesLabel || 'الخدمات') + '</b><div class="svc-chips">' +
      items.map(function (i) { return '<span>' + esc(i) + '</span>'; }).join('') + '</div></div>';
  }
  function svcDetail(e) {
    const gs = (e.services || []).filter(function (g) { return g && g.items && g.items.length; });
    if (!gs.length) return '';
    return '<div class="svc-detail"><h4>' + esc(e.servicesLabel || 'الخدمات') + '</h4>' + gs.map(function (g) {
      return '<div class="svc-grp">' + (g.group ? '<b>' + esc(g.group) + '</b>' : '') + '<ul>' +
        g.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>';
    }).join('') + '</div>';
  }

  function entryHtml(e) {
    const cat = catOf(e.cat);
    const tag = e.spec || cat.name;
    const acts = actsHtml(e);
    const gal = galleryHtml(e);
    return '<div class="entry" data-id="' + esc(e.id) + '">' +
      '<div class="e-head" data-open="' + esc(e.id) + '">' + logoHtml(e, 'sm') +
      '<div class="e-title"><h3>' + esc(e.name) + '</h3><span class="tag">' + esc(tag) + '</span>' + (e.verified ? '<span class="v-badge">✔ معتمد</span>' : '') + (offerOf(e) ? '<span class="o-pill">عرض</span>' : '') + '</div></div>' +
      offerLine(e) +
      (e.price ? '<div class="price"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/></svg> ' + esc(e.price) + '</div>' : '') +
      (adBits(e) ? '<div class="meta">' + esc(adBits(e)) + '</div>' : '') +
      (e.sub ? '<div class="meta">' + esc(e.sub) + '</div>' : '') +
      (e.address ? '<div class="meta"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> ' + esc(e.address) + '</div>' : '') +
      (e.hours ? '<div class="meta"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 1.8"/></svg> ' + esc(e.hours) + '</div>' : '') +
      svcCard(e) +
      (e.updated ? '<div class="meta"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/></svg> آخر تحديث: ' + esc(fmtDate(e.updated)) + '</div>' : '') +
      gal +
      (acts ? '<div class="acts">' + acts + '</div>' : '') +
      '<button class="more" data-open="' + esc(e.id) + '">التفاصيل والصور ‹</button>' +
      '</div>';
  }

  /* ---------- نافذة التفاصيل والمعرض ---------- */
  function openDetail(id) {
    const e = ((S.data && S.data.entries) || []).find((x) => x.id === id);
    if (!e) return;
    const cat = catOf(e.cat);
    const photos = (e.photos || []).filter(Boolean);
    const gallery = photos.length
      ? '<h4>صور من شغلنا</h4><div class="gallery">' + photos.map((p) =>
          '<img class="' + (e.fit === 'contain' ? 'fit-contain' : '') + '" src="' + esc(imgSrc(p)) + '" alt="' + esc(e.name) + '" loading="lazy" decoding="async" data-zoom="' + esc(imgSrc(p)) + '">').join('') + '</div>'
      : '<div class="no-photos"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M4 8.5h3.2l1.8-2.5h6l1.8 2.5H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.2"/></svg> لسه مفيش صور شغل لـ ' + esc(e.name) + '.<br>صاحب النشاط يقدر يبعت لوجو وصور شغله من تبويب "سجّل".</div>';
    $('dir-modal-body').innerHTML =
      '<div class="d-head">' + logoHtml(e, 'lg') + '<div><h2>' + esc(e.name) + '</h2><span class="tag">' + esc(e.spec || cat.name) + '</span></div></div>' +
      (offerOf(e) ? '<div class="d-offer"><b>عرض ساري</b><span>' + esc(offerOf(e).text) + '</span>' +
        '<small>' + (offerOf(e).until ? 'لحد ' + esc(fmtDate(offerOf(e).until)) : 'لحد إشعار آخر') + '</small></div>' : '') +
      (e.price ? '<p class="d-line price"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/></svg> ' + esc(e.price) + '</p>' : '') +
      (adBits(e) ? '<p class="d-line">' + esc(adBits(e)) + '</p>' : '') +
      (e.sub ? '<p class="d-line">' + esc(e.sub) + '</p>' : '') +
      (e.about ? '<div class="d-about">' + esc(e.about) + '</div>' : '') +
      (e.address ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> ' + esc(e.address) + '</p>' : '') +
      (e.hours ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 1.8"/></svg> ' + esc(e.hours) + '</p>' : '') +
      (e.updated ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/></svg> آخر تحديث: ' + esc(fmtDate(e.updated)) + '</p>' : '') +
      svcDetail(e) +
      '<div class="d-extra">' +
        ((!e.noLoc && (e.maps || !e.site)) ? '<a href="' + esc(dirHref(e)) + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg> الاتجاهات على الخريطة</a>' : '') +
        '<a class="rep" href="' + esc(reportHref(e)) + '" target="_blank" rel="noopener">⚠️ بلّغ عن بيانات غلط</a>' +
        '<a class="rep" href="remove.html"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M4 7h16"/><path d="M9.5 4.5h5M6.5 7l1 13h9l1-13"/><path d="M10.5 11v5M13.5 11v5"/></svg> شيل بياناتي</a>' +
      '</div>' +
      '<div class="acts d-acts">' + actsHtml(e) + '</div>' + gallery +
      rvBox(e.id, e.name);
    rvWire($('dir-modal-body'), e.id);
    $('dir-modal').classList.add('open');
    document.body.classList.add('noscroll');
  }
  function closeDetail() {
    $('dir-modal').classList.remove('open');
    $('dir-zoom').classList.remove('open');
    document.body.classList.remove('noscroll');
  }


  /* ---------- التقييمات: إرسال على واتساب، والنشر بعد الموافقة بس ---------- */
  var WA_NUM = '201006792727';
  var RV = null;
  function rvLoad() {
    if (RV) return Promise.resolve(RV);
    return fetch('data/reviews.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : { reviews: [] }; })
      .then(function (j) {
        RV = {};
        (j.reviews || []).forEach(function (r) { (RV[r.entry] = RV[r.entry] || []).push(r); });
        return RV;
      })
      .catch(function () { RV = {}; return RV; });
  }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function starsTxt(n) { n = Math.round(n); return new Array(n + 1).join('★') + new Array(6 - n).join('☆'); }
  var AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function arDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return esc(s);
    return arNum(+m[3]) + ' ' + AR_MONTHS[+m[2] - 1] + ' ' + arNum(m[1]);
  }
  function rvPublished(id) {
    var list = (RV && RV[id]) || [];
    if (!list.length) return '';
    var sum = list.reduce(function (a, r) { return a + (+r.stars || 0); }, 0);
    var avg = sum / list.length;
    return '<div class="rv-pub"><div class="rv-avg"><b>' + arNum(avg.toFixed(1)) + '</b><span>' + starsTxt(avg) + '</span>' +
      '<i>' + arNum(list.length) + ' تقييم منشور</i></div>' +
      '<div class="rv-list">' + list.map(function (r) {
        return '<div class="rv-item">' +
          (r.name ? '<b class="rv-n">' + esc(r.name) + '</b>' : '') +
          '<span class="rv-s">' + starsTxt(+r.stars || 0) + '</span>' +
          (r.text ? '<p>' + esc(r.text) + '</p>' : '') +
          (r.date ? '<i>' + arDate(r.date) + '</i>' : '') + '</div>';
      }).join('') + '</div></div>';
  }
  function rvBox(id, name) {
    return '<div class="rv-box" data-rv="' + esc(id) + '" data-name="' + esc(name) + '">' +
      '<h4>قيّم النشاط</h4>' +
      '<div class="rv-stars" role="group" aria-label="اختر عدد النجوم">' +
        [1,2,3,4,5].map(function (i) { return '<button type="button" class="rv-st" data-s="' + i + '" aria-label="' + arNum(i) + ' نجوم">★</button>'; }).join('') +
      '</div>' +
      '<textarea class="rv-text" maxlength="300" rows="2" placeholder="اكتب تعليقك (اختياري)"></textarea>' +
      '<button type="button" class="rv-send">ابعت التقييم</button>' +
      '<p class="rv-note">التقييم بيتراجع قبل النشر.</p>' +
      '<div class="rv-slot"></div>' +
    '</div>';
  }
  function rvWire(root, id) {
    var box = root.querySelector('.rv-box[data-rv="' + id + '"]');
    if (!box) return;
    var sel = 0, btn = box.querySelector('.rv-send'), stars = [].slice.call(box.querySelectorAll('.rv-st'));
    stars.forEach(function (b) {
      b.addEventListener('click', function () {
        sel = +b.dataset.s;
        stars.forEach(function (x) { x.classList.toggle('on', +x.dataset.s <= sel); });
      });
    });
    btn.addEventListener('click', function () {
      if (!sel) { box.querySelector('.rv-note').textContent = 'اختار عدد النجوم الأول.'; return; }
      var txt = (box.querySelector('.rv-text').value || '').trim().slice(0, 300);
      var msg = 'تقييم: ' + box.dataset.name + ' — ' + sel + ' نجوم' + (txt ? ' — ' + txt : '');
      window.open('https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
      btn.disabled = true;
      setTimeout(function () { btn.disabled = false; }, 1500);
    });
    var slot = box.querySelector('.rv-slot');
    rvLoad().then(function () { slot.innerHTML = rvPublished(id); });
  }

  function emptyHtml() {
    const cat = S.cat === 'all' ? null : catOf(S.cat);
    const what = S.q ? 'مفيش نتيجة للبحث ده' : (cat ? 'قسم ' + cat.name + ' لسه فاضي' : 'لسه مفيش حد مسجل');
    const bigIc = S.q ? '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>' : (cat ? catIcon(cat, 'empty-ic') : '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M3 13.5 5.5 4.5h13L21 13.5V19a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19z"/><path d="M3 13.5h5l1.5 2.5h5l1.5-2.5h5"/></svg>');
    return '<div class="empty">' +
      '<div class="big">' + bigIc + '</div>' +
      '<h3>' + esc(what) + '</h3>' +
      (cat && cat.hint ? '<p class="muted">' + esc(cat.hint) + '</p>' : '') +
      '<p>' + (S.q ? 'جرّب تكتب اسم تاني أو تختار قسم تاني.' : (S.cat === 'realestate' || S.cat === 'buysell' ? 'أعلن عن أول عقار أو سلعة، وبعد المراجعة هيظهر هنا برقمك وصورك.' : 'كن أول واحد يسجّل بياناته، وبعد المراجعة هتظهر هنا بصورتك وأرقامك.')) + '</p>' +
      '<button class="btn yellow" data-goto="tab-reg" style="margin-top:12px"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M12 5.5v13M5.5 12h13"/></svg> سجّل أو أعلن</button>' +
      '</div>';
  }

  /* أرقام الخدمات المجانية والطوارئ بتظهر جوّه قسم الجهات والتعليم، تحت أنشطته */
  const NUMBERS_CAT = 'gov';
  function numbersHtml() {
    const t = document.getElementById('tpl-numbers');
    return t ? t.innerHTML : '';
  }

  /* سطر بيوضّح الفلتر الشغال دلوقتي (منطقة / تصنيف) وعدد اللي ظاهر */
  function filterNote(items) {
    let note = document.getElementById('dir-filter-note');
    if (!note) {
      const list = $('dir-list');
      if (!list || !list.parentNode) return;
      note = document.createElement('p');
      note.id = 'dir-filter-note';
      note.className = 'area-note';
      list.parentNode.insertBefore(note, list);
    }
    const bits = [];
    if (window.MB_AREA && MB_AREA.get() !== 'all') bits.push('المنطقة: <b>' + esc(MB_AREA.label(MB_AREA.get())) + '</b>');
    if (S.quick && S.quick.length) bits.push('التصنيف: <b>' + esc(S.quickLabel || '') + '</b>');
    if (!bits.length) { note.style.display = 'none'; note.innerHTML = ''; return; }
    note.style.display = '';
    note.innerHTML = bits.join(' · ') + ' — <b>' + items.length + '</b> نشاط' +
      (S.quick && S.quick.length ? ' <button type="button" class="area-x" data-clear-quick="1">✕ شيل التصنيف</button>' : '');
  }

  window.MB = window.MB || {};
  MB.renderDir = function () { try { renderList(); } catch (e) {} };
  /* فتح تبويب الأقسام على تصنيف كامل (الاختصارات الثمانية في الرئيسية) */
  MB.dirQuick = function (cats, label) {
    S.quick = (cats || []).filter(Boolean);
    S.quickLabel = label || '';
    S.cat = 'all';
    S.spec = 'all';
    S.q = '';
    const q = $('dir-q');
    if (q) q.value = '';
    if (window.MB && MB.goTab) MB.goTab('tab-dir');
    if (S.data) { renderChips(false); renderList(); }
  };

  function renderList() {
    const items = ((S.data && S.data.entries) || []).filter(matches);
    $('dir-count').textContent = items.length ? items.length + ' نتيجة' : '';
    filterNote(items);
    let html = items.length ? items.map(entryHtml).join('') : emptyHtml();
    if (S.cat === NUMBERS_CAT && !S.q) html += numbersHtml();
    $('dir-list').innerHTML = html;
    syncReset();
  }

  /* زرار إعادة الضبط: بيظهر بس لما يكون فيه فلتر شغّال */
  function syncReset() {
    const btn = $('dir-reset');
    if (!btn) return;
    const on = S.cat !== 'all' || S.spec !== 'all' || !!S.q || (S.quick && S.quick.length > 0);
    btn.hidden = !on;
    btn.style.display = on ? '' : 'none';
  }

  function renderHotlines() {
    const hot = (S.data && S.data.hotlines) || [];
    $('dir-hot').innerHTML = hot
      .map((h) => '<a href="' + esc(telHref(h.num)) + '">' + esc(h.num) + '<span>' + esc(h.label) + '</span></a>')
      .join('');
  }


  /* ---------- قسم العروض: بيظهر بس لما يبقى فيه عرض ساري ---------- */
  function offerCardHtml(e) {
    const o = offerOf(e);
    const pic = e.logo || (e.photos || []).filter(Boolean)[0] || '';
    const thumb = pic
      ? '<img src="' + esc(thumbSrc(pic)) + '" data-full="' + esc(imgSrc(pic)) + '" alt="" loading="lazy" decoding="async" onerror="if(this.dataset.full){this.onerror=null;this.src=this.dataset.full}">'
      : catIcon(catOf(e.cat), 'ph-ic');
    return '<button class="offer-card" type="button" data-open="' + esc(e.id) + '">' +
      '<span class="offer-thumb">' + thumb + '</span>' +
      '<span class="offer-body">' +
        '<b class="offer-name">' + esc(e.name) + '</b>' +
        '<span class="offer-txt">' + esc(o.text) + '</span>' +
        '<span class="offer-until">' + (o.until ? 'ساري لحد ' + esc(fmtDate(o.until)) : 'ساري لحد إشعار آخر') + '</span>' +
      '</span></button>';
  }

  function renderOffers() {
    const box = $('dir-offers');
    if (!box) return;
    const items = liveOffers();
    if (!items.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<div class="sec-title"><h2>العروض السارية</h2>' +
      '<span class="offers-count">' + items.length + ' عرض</span></div>' +
      '<div class="offer-row">' + items.map(offerCardHtml).join('') + '</div>' +
      '<p class="offer-foot">العروض دي من أنشطة الدليل. اضغط على العرض تشوف النشاط وتتواصل معاه.</p>';
  }

  /* ---------- شريط الإعلانات الأفقي في الرئيسية ---------- */
  function homeAdsList() {
    return (S.data.entries || []).slice().reverse().filter((e) => e.cat !== 'hospital');
  }

  function adCardHtml(e) {
    /* adImage: صورة الكارت في الإعلانات (زي لوجو النشاط) — بتتعرض كاملة من غير قص */
    const pic = e.adImage || (e.photos || []).filter(Boolean)[0] || e.logo || '';
    const mark = e.adImage ? ' is-mark' : '';
    const thumb = pic ? '<img src="' + esc(thumbSrc(pic)) + '" data-full="' + esc(imgSrc(pic)) + '" alt="" loading="lazy" decoding="async" onerror="if(this.dataset.full){this.onerror=null;this.src=this.dataset.full}">'
      : catIcon(catOf(e.cat), 'ph-ic');
    const tag = e.spec || catOf(e.cat).name;
    const meta = e.price || e.address || e.hours || '';
    return '<button class="ad-card" type="button" data-open="' + esc(e.id) + '">' +
      '<span class="ad-thumb' + mark + '">' + thumb + '</span>' +
      '<b class="ad-name">' + esc(e.name) + '</b>' +
      '<span class="ad-tag">' + esc(tag) + '</span>' +
      (meta ? '<span class="ad-meta">' + esc(meta) + '</span>' : '') +
      '</button>';
  }

  function renderHomeAds() {
    const row = $('home-ads');
    if (!row) return;
    row.innerHTML = homeAdsList().map(adCardHtml).join('');
  }

  /* شريط الإعلانات المتحرك بعد الفيديوهات — نفس الإعلانات ونفس القواعد */
  let mqDone = false, mqWatch = null;
  function renderAdsMarquee() {
    const track = $('ads-mq-track');
    if (!track) return;
    /* بيتبني على طول — الشريط مكانه محجوز، فما ينفعش يفضل فاضي لحد ما حد ينزل عليه */
    if (!mqDone) { buildMarquee(track); return; }
    if (false && !mqDone && 'IntersectionObserver' in window) {
      if (mqWatch) return;
      mqWatch = new IntersectionObserver((ents) => {
        if (ents.some((x) => x.isIntersecting)) { mqWatch.disconnect(); mqWatch = null; buildMarquee(track); }
      }, { rootMargin: '700px' });
      mqWatch.observe(track);
      return;
    }
    if (!mqDone) { buildMarquee(track); }
  }
  /* الإعلان المثبّت في الشريط: إعلان صاحب المنصة نفسه، صورته زي ما هي */
  const PROMO = {
    href: 'https://wa.me/201006792727',
    img: 'assets/img/ads/pattern-ibrahim.webp',
    alt: 'إعلان: المهندس إبراهيم خلف لتصميم الباترون بالكمبيوتر باستخدام برنامج GERBER AccuMark — واتساب 01006792727'
  };
  const MQ_WINDOW = 6, MQ_STEP = 3, MQ_EVERY = 16000;
  let mqTimer = null, mqOff = 0, mqAds = [];

  function promoHtml() {
    return '<a class="ad-card promo" href="' + PROMO.href + '" target="_blank" rel="noopener">' +
      '<span class="ad-thumb"><img src="' + PROMO.img + '" alt="' + esc(PROMO.alt) + '" loading="lazy" decoding="async"></span>' +
      '<b class="ad-name">المهندس إبراهيم خلف</b>' +
      '<span class="ad-tag">تصميم باترون بالكمبيوتر</span>' +
      '<span class="ad-meta">GERBER AccuMark · واتساب 01006792727</span>' +
      '</a>';
  }

  function mqVisible(track) {
    const box = track.closest('.ads-marquee') || track;
    const r = box.getBoundingClientRect();
    return r.bottom > 0 && r.top < (window.innerHeight || 800);
  }

  function paintMarquee(track, first) {
    const win = [];
    const n = Math.min(MQ_WINDOW, mqAds.length);
    for (let i = 0; i < n; i++) win.push(mqAds[(mqOff + i) % mqAds.length]);
    const cards = promoHtml() + win.map(adCardHtml).join('');
    const swap = () => {
      track.innerHTML = '<div class="mq-group">' + cards + '</div>' +
        '<div class="mq-group" aria-hidden="true">' + cards + '</div>';
      const group = track.firstElementChild;
      const w = group ? Math.round(group.getBoundingClientRect().width) : 0;
      if (w > 40) {
        /* سرعة ثابتة تقريباً 34 بكسل/ثانية مهما كان عدد الإعلانات */
        track.style.animationDuration = Math.max(18, Math.round(w / 34)) + 's';
      }
      track.classList.remove('mq-fade');
    };
    if (first) { swap(); return; }
    track.classList.add('mq-fade');
    setTimeout(swap, 220);
  }

  function buildMarquee(track) {
    mqDone = true;
    mqAds = homeAdsList();
    mqOff = 0;
    if (!mqAds.length) { track.innerHTML = ''; return; }
    paintMarquee(track, true);
    /* الشريط بيبدّل اللي بيعرضه كل شوية، عشان كل الأنشطة تعدي */
    if (mqTimer) clearInterval(mqTimer);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || mqAds.length <= MQ_WINDOW) return;
    mqTimer = setInterval(() => {
      if (document.hidden || !mqVisible(track)) return;
      mqOff = (mqOff + MQ_STEP) % mqAds.length;
      paintMarquee(track, false);
    }, MQ_EVERY);
  }

  function catIcon(c, cls) {
    const ic = (c && c.icon) || '•';
    const id = c && c.id ? String(c.id) : '';
    if (!id) return '<span class="ic">' + esc(ic) + '</span>';
    return '<span class="ic ' + (cls || '') + '"><img src="assets/img/cat/' + esc(id) + '.svg" alt="" width="28" height="28" loading="lazy"><i class="em">' + esc(ic) + '</i></span>';
  }

  function renderCatGrid() {
    const grid = $('cat-grid');
    if (!grid) return;
    const tile = (c, wideLast) => c.featured
      ? '<button class="cat-tile big" data-cat="' + esc(c.id) + '">' + catIcon(c, 'big-ic') + '<b>' + esc(c.name) + '</b><small>' + esc(c.hint || '') + '</small></button>'
      : '<button class="cat-tile' + (wideLast ? ' wide-last' : '') + '" data-cat="' + esc(c.id) + '">' + catIcon(c) + '<b>' + esc(c.name) + '</b></button>';
    const all = shownCats();
    const ordered = all.filter((c) => c.featured).concat(all.filter((c) => !c.featured));
    /* عدد الخلايا في الشبكة (القسم المميز بياخد خانتين). لو فردي، آخر قسم بياخد السطر كله. */
    const cells = ordered.reduce((n, c) => n + (c.featured ? 2 : 1), 0);
    grid.innerHTML = ordered.map((c, i) => tile(c, cells % 2 === 1 && i === ordered.length - 1 && !c.noWide)).join('');
  }

  /* ---------- التسجيل ---------- */
  function fillSelects() {
    const catSel = $('reg-cat');
    catSel.innerHTML = '<option value="">اختار نوع النشاط</option>' +
      (S.data.categories || []).map((c) => '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>').join('');

  }

  function syncSpec() {
    const cat = $('reg-cat').value;
    const sub = cat ? subOf(cat) : null;
    const prev = $('reg-spec').value || S.draftSpec || '';
    $('reg-spec-wrap').classList.toggle('hidden', !sub);
    if (sub) {
      $('reg-spec-label').textContent = sub.label;
      $('reg-spec').innerHTML = '<option value="">اختار ' + esc(sub.label) + '</option>' +
        sub.items.map((x) => '<option value="' + esc(x) + '">' + esc(x) + '</option>').join('');
      if (sub.items.indexOf(prev) !== -1) $('reg-spec').value = prev;
    } else {
      /* القسم اللي مالوش قائمة أنواع: بنفضّي الاختيار القديم عشان ميتسربش
         للتسجيل باسم نوع تابع لقسم تاني */
      $('reg-spec').innerHTML = '<option value="">-</option>';
    }
    S.draftSpec = '';
    $('reg-price-wrap').classList.toggle('hidden', !PRICED[cat]);
    $('reg-ad-wrap').classList.toggle('hidden', !PRICED[cat]);
    const adLike = !!PRICED[cat];
    $('reg-name-label').textContent = adLike ? 'عنوان الإعلان' : 'اسم النشاط أو الدكتور';
    $('reg-name').placeholder = adLike ? 'مثال: شقة 120 متر للبيع في أبوخليفة' : 'مثال: صيدلية النور / د. محمد سعيد';
    $('reg-notes-label').textContent = adLike ? 'تفاصيل الإعلان (المساحة، الدور، الحالة...)' : 'ملاحظات (اختياري)';
  }

  const FIELDS = ['reg-cat', 'reg-spec', 'reg-price', 'reg-area', 'reg-rooms', 'reg-name', 'reg-owner', 'reg-phone1', 'reg-phone2', 'reg-wa2', 'reg-map', 'reg-addr', 'reg-hours', 'reg-notes'];

  function saveDraft() {
    const d = {};
    FIELDS.forEach((f) => { d[f] = $(f).value; });
    d._sent = !!S.regSent;
    try { localStorage.setItem('mb_reg_draft', JSON.stringify(d)); } catch (e) {}
  }

  function loadDraft() {
    try {
      const d = JSON.parse(localStorage.getItem('mb_reg_draft') || '{}');
      FIELDS.forEach((f) => { if (d[f]) $(f).value = d[f]; });
      S.draftSpec = d['reg-spec'] || '';
      S.regSent = !!d._sent;
    } catch (e) {}
  }

  function buildMessage() {
    const cat = catOf($('reg-cat').value);
    const lines = [
      (PRICED[$('reg-cat').value] ? 'إعلان جديد في مباشر من أبوخليفة' : 'تسجيل جديد في مباشر من أبوخليفة'),
      '',
      'القسم: ' + cat.name,
      (subOf($('reg-cat').value) ? subOf($('reg-cat').value).label : 'التخصص') + ': ' + ($('reg-spec').value || '-'),
      (PRICED[$('reg-cat').value] ? 'السعر: ' + ($('reg-price').value.trim() || 'عند الاتصال') : 'السعر: -'),
      (PRICED[$('reg-cat').value] ? 'المساحة: ' + ($('reg-area').value.trim() || '-') : 'المساحة: -'),
      (PRICED[$('reg-cat').value] ? 'عدد الغرف: ' + ($('reg-rooms').value.trim() || '-') : 'عدد الغرف: -'),
      'الاسم: ' + $('reg-name').value.trim(),
      'المسؤول: ' + ($('reg-owner').value.trim() || '-'),
      'موبايل: ' + (localPhone($('reg-phone1').value) || $('reg-phone1').value.trim()),
      'رقم تاني: ' + (localPhone($('reg-phone2').value) || '-'),
      'واتساب النشاط: ' + (localPhone($('reg-wa2').value) || '-'),
      'العنوان: ' + $('reg-addr').value.trim(),
      'لوكيشن: ' + ($('reg-map').value.trim() || '-'),
      'المواعيد: ' + ($('reg-hours').value.trim() || '-'),
      'ملاحظات: ' + ($('reg-notes').value.trim() || '-'),
      'الصور: ' + ($('reg-pics').checked ? 'هبعت اللوجو والصور على واتساب إدارة مباشر من أبوخليفة بعد الرسالة دي، واسم النشاط مكتوب معاها' : 'مفيش صور دلوقتي'),
      '',
      CONSENT
    ];
    return lines.join('\n');
  }

  /* تمييز الحقل اللي فيه المشكلة والذهاب إليه، مع رسالة عربي تحته */
  function clearBad() {
    document.querySelectorAll('#tab-reg .bad').forEach((b) => b.classList.remove('bad'));
    document.querySelectorAll('#tab-reg .reg-fail').forEach((m) => m.remove());
    document.querySelectorAll('#tab-reg [aria-invalid="true"]').forEach((e) => e.removeAttribute('aria-invalid'));
  }
  function clearBadFor(el) {
    if (!el) return;
    const box = el.closest('.field, .check');
    if (box) {
      box.classList.remove('bad');
      const m = box.nextElementSibling;
      if (m && m.classList.contains('reg-fail')) m.remove();
    }
    el.removeAttribute('aria-invalid');
    if (!document.querySelector('#tab-reg .bad')) $('reg-err').textContent = '';
  }
  /* الرسالة بتتحط تحت الحقل نفسه، والشاشة بتروح له، عشان الزائر يشوف المشكلة فين */
  function fail(id, msg) {
    $('reg-err').textContent = msg;
    const el = $(id);
    if (!el) return false;
    el.setAttribute('aria-invalid', 'true');
    const box = el.closest('.field, .check');
    if (box) {
      box.classList.add('bad');
      let m = box.nextElementSibling;
      if (!m || !m.classList.contains('reg-fail')) {
        m = document.createElement('small');
        m.className = 'reg-fail';
        box.insertAdjacentElement('afterend', m);
      }
      m.textContent = msg;
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (el.tagName !== 'SELECT' && el.type !== 'checkbox') {
      try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    }
    return false;
  }

  function validate() {
    clearBad();
    const err = $('reg-err');
    err.textContent = '';
    if (!$('reg-cat').value) return fail('reg-cat', 'اختار نوع النشاط الأول.');
    const sb = subOf($('reg-cat').value);
    if (sb && !$('reg-spec').value) return fail('reg-spec', 'اختار ' + sb.label + '.');
    if ($('reg-name').value.trim().length < 3) return fail('reg-name', 'اكتب اسم النشاط أو عنوان الإعلان.');
    if (!isPhone(localPhone($('reg-phone1').value))) return fail('reg-phone1', 'اكتب رقم موبايل صح (11 رقم)، أو رقم أرضي مع كود المحافظة.');
    if ($('reg-phone2').value.trim() && !isPhone(localPhone($('reg-phone2').value))) return fail('reg-phone2', 'الرقم التاني مش مظبوط. اكتبه 11 رقم، أو أرضي مع كود المحافظة.');
    if ($('reg-wa2').value.trim() && !isPhone(localPhone($('reg-wa2').value))) return fail('reg-wa2', 'رقم واتساب النشاط مش مظبوط. اكتبه 11 رقم، أو أرضي مع كود المحافظة.');
    if ($('reg-addr').value.trim().length < 3) return fail('reg-addr', 'اكتب العنوان.');
    if (!$('reg-ok').checked) return fail('reg-ok', 'لازم توافق على نص الموافقة اللي فوق (ظهور بياناتك في مباشر من أبوخليفة) عشان ننشر بياناتك.');
    return true;
  }

  /* رسالة التسجيل بتروح على واتساب إبراهيم برقمه الدولي (مصر 20) */
  function waUrl(msg) {
    const owner = String((S.settings && S.settings.phone1) || '01006792727').replace(/\D/g, '');
    return 'https://wa.me/' + intl(owner) + '?text=' + encodeURIComponent(msg);
  }

  /* بنعيد بناء الرسالة والرابط من القيم الحالية، عشان اللي يعدّل بياناته
     بعد المراجعة يتبعت آخر نسخة، مش نسخة قديمة */
  function refreshSend() {
    const msg = buildMessage();
    $('reg-preview').textContent = msg;
    $('reg-wa').href = waUrl(msg);
    saveDraft();
    return msg;
  }
  function refreshIfOpen() {
    const card = $('reg-send-card');
    if (card && !card.classList.contains('hidden')) refreshSend();
  }

  /* حالة الطلب: لسه ما اتبعتش (وده الوضع الافتراضي) أو اتبعت لما يأكد إنه ضغط إرسال جوه واتساب */
  function setState(state) {
    const sent = state === 'sent';
    S.regSent = sent;
    const wait = $('reg-after');
    const done = $('reg-after-sent');
    const btn = $('reg-sent');
    if (wait) wait.classList.toggle('hidden', sent);
    if (done) done.classList.toggle('hidden', !sent);
    if (btn) btn.classList.toggle('hidden', sent);
    const green = $('reg-done');
    if (green) green.classList.toggle('hidden', !sent);
  }

  function review() {
    if (!validate()) return;
    refreshSend();
    $('reg-send-card').classList.remove('hidden');
    setState(S.regSent ? 'sent' : 'wait');
    $('reg-status').textContent = '';
    $('reg-send-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- الأحداث ---------- */
  /* لو صورة الأيقونة مش موجودة، بنرجّع الإيموجي بدالها */
  document.addEventListener('error', (ev) => {
    const t = ev.target;
    if (t && t.tagName === 'IMG' && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('ic')) {
      t.style.display = 'none';
      t.parentNode.classList.add('ic-fallback');
    }
  }, true);

  function bind() {
    document.addEventListener('click', (ev) => {
      const c = ev.target.closest('[data-clear-quick]');
      if (!c) return;
      S.quick = [];
      S.quickLabel = '';
      renderList();
    });
    document.addEventListener('mb:area', () => { try { renderList(); } catch (e) {} });

    $('dir-chips').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-cat]');
      if (!b) return;
      S.cat = b.dataset.cat;
      S.spec = 'all';
      S.quick = [];
      S.quickLabel = '';
      renderChips(true);
      renderList();
    });

    $('dir-specs').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-spec]');
      if (!b) return;
      S.spec = b.dataset.spec;
      renderChips(true);
      renderList();
    });

    const dirReset = $('dir-reset');
    if (dirReset) dirReset.addEventListener('click', () => {
      S.cat = 'all'; S.spec = 'all'; S.q = ''; S.quick = []; S.quickLabel = '';
      const q = $('dir-q'); if (q) q.value = '';
      renderChips(false);
      renderList();
    });

    $('dir-q').addEventListener('input', (ev) => {
      S.q = norm(ev.target.value);
      S.quick = [];
      S.quickLabel = '';
      renderList();
    });

    const grid = $('cat-grid');
    if (grid) {
      grid.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-cat]');
        if (!b) return;
        S.cat = b.dataset.cat;
        S.spec = 'all';
        S.q = '';
        S.quick = [];
        S.quickLabel = '';
        $('dir-q').value = '';
        if (window.MB && window.MB.goTab) window.MB.goTab('tab-dir');
        renderChips(true);
        renderList();
      });
    }

    const homeAds = $('home-ads');
    if (homeAds) homeAds.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-open]');
      if (b) openDetail(b.dataset.open);
    });
    /* كروت قسم العروض بتفتح تفاصيل النشاط زي كروت الدليل */
    const offBox = $('dir-offers');
    if (offBox) offBox.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-open]');
      if (b) openDetail(b.dataset.open);
    });
    const mq = $('ads-marquee');
    if (mq) {
      const hold = () => mq.classList.add('paused');
      const free = () => mq.classList.remove('paused');
      mq.addEventListener('pointerdown', hold);
      mq.addEventListener('pointerup', free);
      mq.addEventListener('pointercancel', free);
      mq.addEventListener('pointerleave', free);
      mq.addEventListener('focusin', hold);
      mq.addEventListener('focusout', free);
      mq.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-open]');
        if (b) openDetail(b.dataset.open);
      });
    }
    $('dir-list').addEventListener('click', (ev) => {
      if (ev.target.closest('.acts a')) return;
      const b = ev.target.closest('[data-open]');
      if (b) openDetail(b.dataset.open);
    });
    document.addEventListener('click', (ev) => {
      const b = ev.target.closest('.g-gal [data-gal]');
      if (!b) return;
      const box = b.closest('.g-gal');
      if (!box) return;
      ev.preventDefault();
      const items = box.querySelectorAll('[data-gal]');
      const srcs = [];
      const seen = {};
      for (let i = 0; i < items.length; i++) {
        const k = items[i].getAttribute('data-gal');
        if (seen[k]) continue;
        seen[k] = 1;
        srcs.push(items[i].getAttribute('data-full'));
      }
      zoomOpen(srcs, parseInt(b.getAttribute('data-gal'), 10) || 0);
    });
    document.addEventListener('keydown', (ev) => {
      const box = $('dir-zoom');
      if (!box || !box.classList.contains('open')) return;
      if (ev.key === 'Escape') { zoomClose(); return; }
      if (ev.key === 'ArrowLeft') { zoomStep(1); return; }
      if (ev.key === 'ArrowRight') { zoomStep(-1); }
    });
    $('dir-modal').addEventListener('click', (ev) => {
      const z = ev.target.closest('[data-zoom]');
      if (z) {
        const g = z.closest('.gallery');
        const items = g ? g.querySelectorAll('[data-zoom]') : [z];
        const srcs = [];
        let idx = 0;
        for (let i = 0; i < items.length; i++) { srcs.push(items[i].getAttribute('data-zoom')); if (items[i] === z) idx = i; }
        zoomOpen(srcs, idx);
        return;
      }
      if (ev.target.closest('[data-close]') || ev.target === $('dir-modal')) closeDetail();
    });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeDetail(); });

    document.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-goto]');
      if (!b) return;
      if (window.MB && window.MB.goTab) window.MB.goTab(b.dataset.goto);
    });

    const geo = $('reg-geo');
    if (geo) geo.addEventListener('click', () => {
      const m = $('reg-geo-msg');
      if (!navigator.geolocation) { m.textContent = 'جهازك مش بيدعم تحديد الموقع. الصق رابط الخريطة بإيدك.'; return; }
      m.textContent = 'بحدد موقعك...';
      navigator.geolocation.getCurrentPosition((p) => {
        $('reg-map').value = 'https://www.google.com/maps?q=' + p.coords.latitude.toFixed(6) + ',' + p.coords.longitude.toFixed(6);
        m.textContent = 'تم تحديد الموقع. تأكد إنك واقف في المحل.'; saveDraft();
      }, () => { m.textContent = 'ماقدرناش نحدد الموقع. اسمح بالموقع أو الصق رابط الخريطة.'; }, { enableHighAccuracy: true, timeout: 12000 });
    });
    /* الإرسال على واتساب بس: قبل ما نفتح واتساب بنتأكد إن مفيش حقل ناقص.
       الصفحة بتفضل تقول «لسه ما اتبعتش» لحد ما هو يأكد إنه ضغط إرسال جوه واتساب */
    $('reg-wa').addEventListener('click', (ev) => {
      if (!validate()) { ev.preventDefault(); return; }
      refreshSend();
      setState('wait');
      setTimeout(() => {
        const box = $('reg-after');
        if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 350);
    });
    $('reg-sent').addEventListener('click', () => {
      setState('sent');
      saveDraft();
      const d = $('reg-done');
      if (d) d.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    $('reg-cat').addEventListener('change', () => { syncSpec(); saveDraft(); refreshIfOpen(); });
    FIELDS.forEach((f) => { const el = $(f); if (el) el.addEventListener('input', () => { clearBadFor(el); if (S.regSent) setState('wait'); saveDraft(); refreshIfOpen(); }); });
    ['reg-pics', 'reg-ok'].forEach((id) => { const el = $(id); if (el) el.addEventListener('change', () => { clearBadFor(el); refreshIfOpen(); }); });
    $('reg-review').addEventListener('click', review);
  }

  /* لينك مباشر لنشاط واحد: ?shop=<id>#dir بيفتح تبويب الأقسام على كارت النشاط ونافذة التفاصيل.
     اللي بيدخل من غير البارامتر ده مابيتغيرش عنده أي حاجة. */
  function deepLink() {
    let id = '';
    try { id = String(new URLSearchParams(location.search).get('shop') || '').replace(/[^\w\-]/g, ''); } catch (e) { id = ''; }
    if (!id) return;
    const e = ((S.data && S.data.entries) || []).find((x) => x.id === id);
    if (!e) return;
    if (window.MB && window.MB.goTab) window.MB.goTab('tab-dir');
    S.cat = 'all'; S.spec = 'all'; S.q = '';
    if ($('dir-q')) $('dir-q').value = '';
    renderChips(); renderList();
    setTimeout(() => {
      const card = document.querySelector('#dir-list .entry[data-id="' + id + '"]');
      if (card && card.scrollIntoView) { try { card.scrollIntoView({ block: 'center' }); } catch (err) {} }
      openDetail(id);
    }, 220);
  }

  /* لينك مباشر لقسم: ?cat=<id>#dir بيفتح تبويب الأقسام على القسم ده بس.
     ولينك قسم رئيسي فيه أكتر من قسم فرعي: ?cats=<id,id>&label=<اسم>#dir
     اللي بيدخل من غير البارامترات دي مابيتغيرش عنده أي حاجة. */
  function sectionLink() {
    let p;
    try { p = new URLSearchParams(location.search); } catch (e) { return false; }
    const clean = (v) => String(v || '').replace(/[^\w\-]/g, '');
    const one = clean(p.get('cat'));
    const many = String(p.get('cats') || '').split(',').map(clean).filter(Boolean).slice(0, 24);
    const label = String(p.get('label') || '').slice(0, 60);
    if (!one && !many.length) return false;
    const known = (S.data && S.data.categories) || [];
    const has = (id) => id === 'offers' || known.some((c) => c.id === id);
    const manyOk = many.filter(has);
    if (one && !has(one)) return false;
    if (!one && !manyOk.length) return false;
    if (window.MB && window.MB.goTab) window.MB.goTab('tab-dir');
    S.q = '';
    if ($('dir-q')) $('dir-q').value = '';
    if (one) {
      S.cat = one;
      S.spec = 'all';
      S.quick = [];
      S.quickLabel = '';
    } else {
      S.cat = 'all';
      S.spec = 'all';
      S.quick = manyOk;
      S.quickLabel = label || 'القسم';
    }
    renderChips();
    renderList();
    /* ننزل على النتايج نفسها: قسم من كل الأقسام يفتح على اللي مسجل جواه بس،
       مش على شبكة الأقسام اللي فوق الدليل */
    setTimeout(() => {
      const list = $('dir-list');
      if (!list) return;
      try {
        const y = list.getBoundingClientRect().top + window.pageYOffset - 56;
        window.scrollTo(0, Math.max(0, y));
      } catch (e) {}
    }, 120);
    return true;
  }

  window.MBDir = {
    init(settings) {
      S.settings = settings || {};
      loadDraft();
      fetch('data/directory.json?t=' + Date.now(), { cache: 'no-store' })
        .then((r) => { if (!r.ok) throw new Error('fail'); return r.json(); })
        .then((d) => {
          S.data = d || {};
          const todayISO = new Date().toISOString().slice(0, 10);
          S.data.entries = (S.data.entries || []).filter((x) =>
            !x.hidden &&
            (!x.state || x.state === 'accepted') &&
            (!x.expires || String(x.expires) >= todayISO)
          );
          renderChips();
          renderList();
          renderOffers();
          renderHotlines();
          renderCatGrid();
          renderHomeAds();
          renderAdsMarquee();
          fillSelects();
          loadDraft();
          syncSpec();
          bind();
          if (!sectionLink()) deepLink();
        })
        .catch(() => {
          $('dir-list').innerHTML = '<p class="muted">حصلت مشكلة في تحميل الأقسام. جرّب تحديث الصفحة.</p>';
        });
    }
  };
})();

;
/* ==== promo.js ==== */
(function () {
  document.querySelectorAll('.promo-go').forEach((b) => b.addEventListener('click', () => {
    const tb = document.querySelector('.tabbar [data-tab="tab-reg"]'); if (tb) tb.click(); window.scrollTo(0, 0);
  }));
})();

;
/* ==== video.js ==== */
(function () {
  const ICON_PLAY = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M8 4.5 19.5 12 8 19.5z"/></svg>', ICON_PAUSE = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" style="vertical-align:-.15em;flex:none"><rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/></svg>', ICON_MUTE = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M10.5 5 6 9H3v6h3l4.5 4z"/><path d="m16 9.5 4.5 5M20.5 9.5l-4.5 5"/></svg>', ICON_SOUND = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M10.5 5 6 9H3v6h3l4.5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12"/></svg>';
  const items = document.querySelectorAll('.vid-item'); if (!items.length) return;
  const track = document.getElementById('vid-track');
  const dots = document.querySelectorAll('#vid-dots button');
  const manual = new Map();
  function sync(it) {
    const v = it.querySelector('video');
    it.querySelector('.vid-play').innerHTML = v.paused ? ICON_PLAY : ICON_PAUSE;
    it.querySelector('.vid-sound').innerHTML = v.muted ? ICON_MUTE : ICON_SOUND;
  }
  function play(it) {
    const v = it.querySelector('video');
    if (!v.src) v.src = v.dataset.src;
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  }
  items.forEach((it) => {
    const v = it.querySelector('video');
    it.querySelector('.vid-play').addEventListener('click', () => { manual.set(it, true); if (v.paused) play(it); else v.pause(); });
    it.querySelector('.vid-sound').addEventListener('click', () => {
      if (v.muted) { items.forEach((o) => { if (o !== it) o.querySelector('video').muted = true; sync(o); }); }
      v.muted = !v.muted; if (!v.muted) { manual.set(it, true); play(it); } sync(it);
    });
    v.addEventListener('play', () => sync(it)); v.addEventListener('pause', () => sync(it));
    sync(it);
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const it = e.target, v = it.querySelector('video');
      if (e.isIntersecting) { if (!manual.get(it)) play(it); } else if (v.src) { v.pause(); v.muted = true; sync(it); }
    }), { threshold: 0.6 });
    items.forEach((it) => io.observe(it));
  }
  function idx() { const w = track.clientWidth; return Math.round(Math.abs(track.scrollLeft) / w); }
  track.addEventListener('scroll', () => { const i = idx(); dots.forEach((d, k) => d.classList.toggle('on', k === i)); }, { passive: true });
  dots.forEach((d, k) => d.addEventListener('click', () => { track.scrollTo({ left: (document.dir === 'rtl' || getComputedStyle(track).direction === 'rtl' ? -1 : 1) * k * track.clientWidth, behavior: 'smooth' }); }));
})();

;
/* ==== slides.js ==== */
/* slides.js: سلايد شو الرئيسية. الصور من data/data.json: slides[] */
(function () {
  'use strict';
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DELAY = 5200;
  let cur = 0, timer = null, n = 0, slides = [], paused = false;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function build(list) {
    const stage = document.getElementById('ss-stage');
    stage.innerHTML = list.map((s, i) => {
      const img = s.image
        ? '<div class="ss-bg" data-bg="' + esc(s.image) + '"></div><img class="ss-img" ' + (i === 0 ? 'src="' + esc(s.image) + '"' : 'data-src="' + esc(s.image) + '"') + ' alt="' + esc(s.title || '') + '>'
        : '<div class="ss-brand"><i></i><i></i><i></i></div>';
      const cta = s.goto ? '<button class="ss-cta" data-goto="' + esc(s.goto) + '">' + esc(s.cta || 'اعرف أكتر') + '</button>' : '';
      const hasCap = !!(s.title || s.caption || s.goto);
      return '<figure class="ss-slide' + (i === 0 ? ' on' : '') + (hasCap ? ' has-cap' : '') + '" data-i="' + i + '" aria-hidden="' + (i === 0 ? 'false' : 'true') + '">' + img +
        (hasCap ? '<figcaption><b>' + esc(s.title || '') + '</b><span>' + esc(s.caption || '') + '</span>' + cta + '</figcaption>' : '') + '</figure>';
    }).join('');
    document.getElementById('ss-dots').innerHTML = list.map((_, i) => '<button aria-label="صورة ' + (i + 1) + '" data-d="' + i + '"><u></u></button>').join('');
  }

  function show(i, user) {
    const els = document.querySelectorAll('#ss-stage .ss-slide');
    const dots = document.querySelectorAll('#ss-dots button');
    cur = (i + n) % n;
    [cur, (cur + 1) % n].forEach((k) => { const b = document.querySelector('#ss-stage .ss-slide[data-i="' + k + '"] .ss-bg'); if (b && b.dataset.bg) { b.style.backgroundImage = 'url(' + b.dataset.bg + ')'; b.dataset.bg = ''; } const im = document.querySelector('#ss-stage .ss-slide[data-i="' + k + '"] img'); if (im) { if (!im.getAttribute('src') && im.dataset.src) im.src = im.dataset.src; im.loading = 'eager'; } });
    els.forEach((el, k) => { const on = k === cur; el.classList.toggle('on', on); el.setAttribute('aria-hidden', on ? 'false' : 'true'); });
    dots.forEach((d, k) => { d.classList.toggle('on', k === cur); d.classList.remove('run'); });
    void document.getElementById('ss-dots').offsetWidth;
    if (!reduce && n > 1 && !paused) dots[cur].classList.add('run');
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (reduce || n < 2 || paused) return;
    timer = setTimeout(() => show(cur + 1), DELAY);
  }

  function bind() {
    const box = document.getElementById('slideshow');
    document.getElementById('ss-dots').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) show(+b.dataset.d); });
    let x0 = null;
    box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; paused = true; clearTimeout(timer); document.querySelectorAll('#ss-dots .run').forEach((d) => d.classList.remove('run')); }, { passive: true });
    box.addEventListener('touchend', (e) => {
      const dx = (e.changedTouches[0].clientX - x0);
      paused = false;
      if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1)); else show(cur);
    }, { passive: true });
    document.addEventListener('visibilitychange', () => { paused = document.hidden; if (!paused) show(cur); else clearTimeout(timer); });
  }

  window.MBSlides = {
    init(list) {
      const t = new Date(); const today = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
      /* slide.until = آخر يوم يظهر فيه (للتهاني المؤقتة) */
      slides = (list || []).filter((s) => s && (s.image || s.title) && (!s.until || s.until >= today));
      const box = document.getElementById('slideshow');
      if (!slides.length) { box.classList.add('hidden'); return; }
      n = slides.length;
      build(slides);
      bind();
      show(0);
    }
  };
})();

;
/* ==== home-widgets.js ==== */
/* home-widgets.js — مساحة إعلان الرئيسية + كارت الجو والأسعار.
   قاعدة: مفيش رقم بيتعرض من غير مصدر.
   - الجو: Open-Meteo مباشرة من المتصفح (مجاني، بدون مفتاح، وبيسمح بالطلب من أي موقع).
   - الذهب والدواجن: data/prices.json، بيتحدث كل يوم، وبنعرض تاريخ آخر تحديث مع اسم المصدر. */
(function () {
  'use strict';

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dayText(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? (Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1]) : '';
  }
  function fmt(n) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  function okNum(n) { return typeof n === 'number' && isFinite(n); }

  /* ---------- 1) مساحة الإعلان ---------- */
  function initPromo(p) {
    var box = document.getElementById('promo-slot');
    if (!box) return;
    p = p || {};
    var img = p.thumb || p.image || '';
    if (!img && !p.title) return;                       /* مفيش إعلان: المساحة بتختفي */
    var t = todayStr();
    if (p.start && String(p.start) > t) return;          /* لسه ما بدأش */
    if (p.end && String(p.end) < t) return;              /* انتهت المدة */

    var a = document.getElementById('ps-a');
    var im = document.getElementById('ps-img');
    var ti = document.getElementById('ps-title');
    if (img && im) { im.src = img; im.alt = p.title || 'إعلان'; }
    else if (im && im.parentNode) { im.parentNode.removeChild(im); }
    if (ti) {
      if (p.title) ti.textContent = p.title;
      else if (ti.parentNode) ti.parentNode.removeChild(ti);
    }
    if (p.link && /^https?:\/\//i.test(p.link)) { a.href = p.link; a.target = '_blank'; a.rel = 'noopener'; }
    else { a.removeAttribute('target'); a.removeAttribute('rel'); a.href = '#'; a.style.cursor = 'default'; }
    box.removeAttribute('hidden');
  }

  /* ---------- 2) الجو ---------- */
  /* إحداثيات: إسماعيلية والقنطرة غرب من OpenStreetMap،
     وأبو خليفة من نقطة الدليل نفسه (لوكيشن معرض الباش مهندس – الجبسات) جوه القرية. */
  var CITIES = [
    { n: 'إسماعيلية', lat: 30.5965, lon: 32.2715 },
    { n: 'القنطرة غرب', lat: 30.8551, lon: 32.3096 },
    { n: 'أبو خليفة', lat: 30.762065, lon: 32.253147 }
  ];
  var WMO = {
    0: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.2 5.2l1.8 1.8M17 17l1.8 1.8M18.8 5.2 17 7M7 17l-1.8 1.8"/></svg>', 'صحو'], 1: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="8" cy="8" r="3"/><path d="M8 2.5v1.5M2.5 8H4M4.2 4.2l1 1M11.8 4.2l-1 1"/><path d="M8.5 18.5h10a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.2 3.4 3.4 0 0 0-.7 5.8Z"/></svg>', 'صحو غالبًا'], 2: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="8" cy="8" r="3"/><path d="M8 2.5v1.5M2.5 8H4"/><path d="M8.5 18.5h10a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.2 3.4 3.4 0 0 0-.7 5.8Z"/></svg>', 'غيوم متفرقة'], 3: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 18.5h11a3.75 3.75 0 0 0 .4-7.5 5.5 5.5 0 0 0-10.6 1.2 3.4 3.4 0 0 0-.8 6.3Z"/></svg>', 'غائم'],
    45: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 14.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M5 18h14M7.5 21h9"/></svg>', 'شبورة'], 48: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 14.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M5 18h14M7.5 21h9"/></svg>', 'شبورة'], 51: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 13.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M9 17v2M13 17v2M17 17v2"/></svg>', 'رذاذ'], 53: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 13.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M9 17v2M13 17v2M17 17v2"/></svg>', 'رذاذ'], 55: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 13.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M9 17v2M13 17v2M17 17v2"/></svg>', 'رذاذ'],
    61: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'مطر خفيف'], 63: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'مطر'], 65: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'مطر غزير'], 66: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'مطر'], 67: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'مطر'],
    71: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 17h.01M12 19h.01M15.5 17h.01"/></svg>', 'ثلج'], 80: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 13.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M9 17v2M13 17v2M17 17v2"/></svg>', 'زخات'], 81: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'زخات'], 82: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1A3.2 3.2 0 0 0 6.5 12Z"/><path d="m13 14-3 4h3.5l-2 3.5"/></svg>', 'زخات غزيرة'],
    95: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1A3.2 3.2 0 0 0 6.5 12Z"/><path d="m13 14-3 4h3.5l-2 3.5"/></svg>', 'رعد'], 96: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1A3.2 3.2 0 0 0 6.5 12Z"/><path d="m13 14-3 4h3.5l-2 3.5"/></svg>', 'رعد'], 99: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1A3.2 3.2 0 0 0 6.5 12Z"/><path d="m13 14-3 4h3.5l-2 3.5"/></svg>', 'رعد']
  };
  var WX_KEY = 'mb_wx_v1';
  var WX_FRESH = 20 * 60 * 1000;

  function getJSON(url, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (!done) { done = true; try { ctl && ctl.abort(); } catch (e) {} reject(new Error('timeout')); } }, ms || 8000);
      fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)); })
        .then(function (j) { if (done) return; done = true; clearTimeout(timer); resolve(j); })
        .catch(function (e) { if (done) return; done = true; clearTimeout(timer); reject(e); });
    });
  }

  function wxUrl() {
    var la = CITIES.map(function (c) { return c.lat; }).join(',');
    var lo = CITIES.map(function (c) { return c.lon; }).join(',');
    return 'https://api.open-meteo.com/v1/forecast?latitude=' + la + '&longitude=' + lo +
      '&current=temperature_2m,weather_code&timezone=Africa%2FCairo';
  }

  function readWxCache() { try { return JSON.parse(localStorage.getItem(WX_KEY) || 'null'); } catch (e) { return null; } }

  function paintCities(list) {
    var box = document.getElementById('wx-cities');
    if (!box) return;
    box.innerHTML = list.map(function (c, i) {
      var city = CITIES[i] || {};
      var w = WMO[c.code] || ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M14 14.5V5.5a2 2 0 1 0-4 0v9a4 4 0 1 0 4 0Z"/></svg>', ''];
      var temp = okNum(c.temp) ? (Math.round(c.temp) + '°') : '—';
      return '<div class="wx-city"><b>' + esc(city.n || '') + '</b>' +
        '<span class="wx-t"><i>' + w[0] + '</i><span>' + temp + '</span></span>' +
        '<small class="wx-c">' + esc(w[1]) + '</small></div>';
    }).join('');
  }

  function paintWeather(data) {
    var list = (data || []).map(function (o) {
      var cur = (o && o.current) || {};
      return { temp: cur.temperature_2m, code: cur.weather_code, at: cur.time };
    });
    var good = list.filter(function (c) { return okNum(c.temp); });
    if (good.length !== CITIES.length) return false;
    paintCities(list);
    var when = document.getElementById('wx-when');
    if (when && list[0] && list[0].at) {
      var hhmm = String(list[0].at).slice(11, 16);
      when.textContent = hhmm ? ('تحديث ' + hhmm) : '';
    }
    return true;
  }

  function loadWeather() {
    var cached = readWxCache();
    if (cached && cached.at && (Date.now() - cached.at) < WX_FRESH) { paintWeather(cached.data); return; }
    getJSON(wxUrl(), 9000).then(function (j) {
      var data = Array.isArray(j) ? j : [j];
      if (!paintWeather(data)) return;
      try { localStorage.setItem(WX_KEY, JSON.stringify({ at: Date.now(), data: data })); } catch (e) {}
    }).catch(function () {
      if (cached && cached.data) paintWeather(cached.data);
    });
  }

  /* ---------- 3) الذهب والدواجن ---------- */
  var STALE_DAYS = 2;

  function paintPrices(p) {
    var box = document.getElementById('wx-prices');
    var src = document.getElementById('wx-src');
    if (!box || !src || !p) return false;
    var g = p.gold || {}, pl = p.poultry || {};
    var parts = [];
    if (okNum(g.k21)) {
      parts.push('<div class="wx-p"><b>ذهب عيار 21</b><span>' + fmt(g.k21) + ' <small>ج/جرام</small></span></div>');
    }
    if (okNum(pl.farm)) {
      parts.push('<div class="wx-p"><b>فراخ بيضاء</b><span>' + fmt(pl.farm) + ' <small>ج/كجم</small></span></div>');
    }
    if (!parts.length) { box.innerHTML = ''; return false; }
    box.innerHTML = parts.join('');

    var line = [];
    if (okNum(g.k21) && g.src) {
      line.push('الذهب: ' + esc(g.src) + (g.url ? ' <a href="' + esc(g.url) + '" target="_blank" rel="noopener">↗</a>' : '') + ' (سعر الشراء، بدون مصنعية)');
    }
    if (okNum(pl.farm) && pl.src) {
      var cons = (okNum(pl.consumer_low) && okNum(pl.consumer_high))
        ? ' — المستهلك ' + fmt(pl.consumer_low) + '–' + fmt(pl.consumer_high) + ' ج'
        : '';
      line.push('الدواجن: ' + esc(pl.src) + (pl.url ? ' <a href="' + esc(pl.url) + '" target="_blank" rel="noopener">↗</a>' : '') + ' (سعر المزرعة' + cons + ')');
    }
    var when = dayText(p.updated);
    src.innerHTML = line.join(' · ') + (when ? ' — آخر تحديث ' + esc(when) : '');

    /* لو البيانات قديمة، بنقولها صريح بدل ما نظهرها كأنها النهارده */
    var old = document.getElementById('wx-old');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    if (when) {
      var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(p.updated));
      if (m) {
        var then = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        var diff = Math.floor((new Date() - then) / 864e5);
        if (diff > STALE_DAYS) {
          var note = document.createElement('p');
          note.className = 'wx-note';
          note.id = 'wx-old';
          note.textContent = 'الأسعار دي آخر تحديث متاح عندنا، وممكن تكون اتغيرت.';
          src.parentNode.insertBefore(note, src.nextSibling);
        }
      }
    }
    return true;
  }

  function loadPrices() {
    getJSON('data/prices.json?t=' + Date.now(), 8000).then(function (j) { paintPrices(j); }).catch(function () {
      var box = document.getElementById('wx-prices');
      if (box) box.innerHTML = '';
      var src = document.getElementById('wx-src');
      if (src) src.textContent = 'أسعار الذهب والدواجن مش متاحة دلوقتي.';
    });
  }

  function init() {
    loadWeather();
    loadPrices();
  }

  window.MBHome = {
    init: function (data) { initPromo(data && data.promo); }
  };
  init();
})();

;
/* ==== app.js ==== */
/* app.js — واجهة التطبيق */
/* WEBP_SWAP: صور المصغّرات بقت webp */
(function () {
  'use strict';

  /* ---------- التبويبات ---------- */
  const tabButtons = document.querySelectorAll('.tabbar button');

  /* كشف الكروت اللي في الشاشة: أي كارت جوه تبويب مخفي مش بيتحسب من
     IntersectionObserver، فكان التبويب بيفتح فاضي والعناصر شفافة (opacity 0). */
  function revealVisible() {
    const vh = window.innerHeight || 800;
    document.querySelectorAll('.rv:not(.in)').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh * 0.98) el.classList.add('in');
    });
  }
  MB.revealVisible = revealVisible;

  function goTab(id) {
    tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === id));
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === id));
    window.scrollTo({ top: 0 });
    /* D8: الرابط يعكس التبويب المفتوح عشان يبقى قابل للمشاركة والرجوع،
       من غير ما نلمس منطق الأنكور اللي فوق (بيقرا الهاش القديم قبل التحديث) */
    try {
      const slug = String(id || '').replace(/^tab-/, '');
      if (slug && location.hash !== '#' + slug) history.replaceState(null, '', '#' + slug);
    } catch (e) { }
    revealVisible(); setTimeout(revealVisible, 120); setTimeout(revealVisible, 600);
    if (MB.mountFb) MB.mountFb();
  }
  tabButtons.forEach((btn) => btn.addEventListener('click', () => goTab(btn.dataset.tab)));
  MB.goTab = goTab;

  /* روابط مباشرة للتبويبات: index.html#dir / #reg ... */
  function tabFromHash() {
    const h = (location.hash || '').replace('#', '').trim();
    if (!h) return null;
    const id = h.indexOf('tab-') === 0 ? h : 'tab-' + h;
    return document.getElementById(id) && document.getElementById(id).classList.contains('tab') ? id : null;
  }
  const startTab = tabFromHash();
  if (startTab) goTab(startTab);
  window.addEventListener('hashchange', () => { const t = tabFromHash(); if (t) goTab(t); });

  /* ---------- تحميل البيانات ---------- */
  let DATA = null;
  MB.loadData()
    .then((data) => {
      DATA = data;
      const s = data.settings || {};
      if (s.title) { document.getElementById('site-title').textContent = s.title; document.title = s.title; }
      if (s.tagline) document.getElementById('site-tagline').textContent = s.tagline;
      if (s.about) document.getElementById('site-about').textContent = s.about;

      const p1 = document.getElementById('c-phone1');
      const p2 = document.getElementById('c-phone2');
      const em = document.getElementById('c-email');
      if (s.phone1) { p1.textContent = s.phone1; p1.href = 'tel:+2' + s.phone1; }
      if (s.phone2) { p2.textContent = s.phone2; p2.href = 'tel:+2' + s.phone2; }
      if (s.email) { em.textContent = s.email; em.href = 'mailto:' + s.email; }

      const fb = document.getElementById('c-facebook');
      if (s.facebook && /^https?:\/\//.test(s.facebook)) { fb.href = s.facebook; document.getElementById('fb-row').classList.remove('hidden'); }

      renderPosts(data.posts || []);
      mountFb();
      if (window.MBSlides) window.MBSlides.init(data.slides || [], s);
      initReveal();
      renderAds(data.ads || [], s);
      if (window.MBV2) window.MBV2.init(s, data);
      if (window.MBHome) window.MBHome.init(data);

      if (window.MBDir) window.MBDir.init(s);
    })
    .catch(() => {
      document.getElementById('posts').innerHTML = '<p class="muted">حصلت مشكلة في تحميل البيانات. جرّب تاني.</p>';
    });

  const escH = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function renderPosts(posts) {
    const box = document.getElementById('posts');
    const feat = document.getElementById('news-feature');
    const list = posts.slice().reverse();
    list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    if (!list.length) {
      const m = '<p class="muted">لسه مفيش أخبار.</p>';
      box.innerHTML = m; if (feat) feat.innerHTML = m; return;
    }
    const srcLine = (p) => (p.source || p.editor)
      ? '<span class="nb-src">' + (p.source ? 'المصدر: ' + escH(p.source) : '') +
        (p.source && p.editor ? ' · ' : '') + (p.editor ? 'تحرير: ' + escH(p.editor) : '') + '</span>'
      : '';
    const big = (p) => '<article class="news-big">' +
      (p.image ? '<div class="nb-img"><img src="' + escH(p.image) + '" alt="" loading="lazy" decoding="async"></div>' : '') +
      '<div class="nb-body"><span class="nb-date">' + escH(p.date) + '</span>' +
      (p.urgent ? '<span class="n-urgent">عاجل</span>' : '') +
      '<h3>' + escH(p.title) + '</h3><p>' + escH(p.body).replace(/\n/g, '<br>') + '</p>' + srcLine(p) + '</div></article>';
    if (feat) feat.innerHTML = big(list[0]);
    box.innerHTML = big(list[0]) + (list.length > 1 ? '<h3 class="sub-h">أخبار سابقة</h3>' + list.slice(1).map((p) =>
      '<div class="post"><div class="date">' + escH(p.date) + '</div><h3>' + escH(p.title) + '</h3><p>' +
      escH(p.body).replace(/\n/g, '<br>') + '</p>' + (p.image ? '<img src="' + escH(p.image) + '" alt="" loading="lazy" decoding="async">' : '') + '</div>').join('') : '');
  }

  /* ---------- فيسبوك: Page Plugin (بيتحدّث أوتوماتيك من الصفحة) ---------- */
  function mountFb() {
    const s = (DATA && DATA.settings) || {};
    const page = s.facebookPage || s.facebook;
    if (!page) return;
    document.querySelectorAll('.fb-open').forEach((a) => { a.href = s.facebook || page; });
    document.querySelectorAll('.tab.active .fb-embed:not([data-on])').forEach((el) => {
      const w = Math.max(180, Math.min(500, Math.floor(el.clientWidth || 340)));
      const h = parseInt(el.dataset.h || '560', 10);
      const src = 'https://www.facebook.com/plugins/page.php?href=' + encodeURIComponent(page) +
        '&tabs=timeline&width=' + w + '&height=' + h + '&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false&lang=ar_AR';
      el.dataset.on = '1';
      el.innerHTML = '<div class="fb-skel">بوستات الصفحة بتفتح من فيسبوك…</div><iframe title="صفحة مباشر من أبوخليفة على فيسبوك" src="' + src +
        '" width="' + w + '" height="' + h + '" style="border:0;overflow:hidden;height:0" scrolling="no" loading="lazy" allow="encrypted-media"></iframe>';
      /* الإطار بيفتح مكانه بس لما يخلص تحميل فعلاً — قبل كده مفيش صندوق أبيض فاضي */
      const f = el.querySelector('iframe');
      let fbOn = false;
      const showFb = () => {
        if (fbOn) return; fbOn = true;
        f.style.height = h + 'px';
        const k = el.querySelector('.fb-skel'); if (k) k.remove();
      };
      f.addEventListener('load', showFb);
      setTimeout(() => { if (!fbOn) el.classList.add('fb-wait'); }, 8000);
    });
  }
  MB.mountFb = mountFb;

  /* ظهور الكروت تدريجي أثناء التمرير */
  function initReveal() {
    const cards = document.querySelectorAll('.card');
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 });
    cards.forEach((c) => { c.classList.add('rv'); io.observe(c); });
  }

  /* شبكة أمان: أي كارت ظاهر في الشاشة ولسه مخفي يظهر، سواء اتحقن بعد التحميل
     أو التبويب بتاعه اتفتح بعدين. */
  let rvTick = false;
  window.addEventListener('scroll', () => {
    if (rvTick) return;
    rvTick = true;
    requestAnimationFrame(() => { rvTick = false; revealVisible(); });
  }, { passive: true });
  setTimeout(revealVisible, 1200);

  /* ---------- مساحة الإعلانات ---------- */
  /* صورة الإعلان: نستخدم المصغّر لو موجود، ولو مش موجود نرجع للأصل */
  function adImg(src) {
    const full = String(src || '');
    const thumb = full.replace('assets/uploads/', 'assets/thumbs/').replace(/\.(jpe?g|png)$/i, '.webp');
    const fb = escH(full).replace(/'/g, '\\x27');
    return '<img src="' + escH(thumb) + '" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + fb + '\'">';
  }

  function renderAds(ads, s) {
    const box = document.getElementById('ads');
    if (!box) return;
    /* جديد: نعرض المقبول بس، ونشيل اللي انتهت مدته */
    const today = new Date().toISOString().slice(0, 10);
    ads = (ads || []).filter((a) => (a.state ? a.state === 'accepted' : true))
      .filter((a) => !a.expires || String(a.expires) >= today);
    const esc = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    if (!ads.length) {
      const num = String((s && s.phone1) || '').replace(/\D/g, '');
      const wa = num ? 'https://wa.me/' + (num.indexOf('0') === 0 ? '2' + num : num) + '?text=' + encodeURIComponent('عايز أعلن في مباشر من أبوخليفة') : '#';
      box.innerHTML = '<div class="ad-empty"><p>المساحة دي للإعلانات. لو عندك محل أو نشاط وعايز إعلانك يظهر هنا، كلمنا.</p>' +
        '<a class="btn yellow" href="' + wa + '" target="_blank" rel="noopener">أعلن معانا</a></div>';
      return;
    }
    box.innerHTML = ads.map((a) => (
      '<div class="ad">' +
      (a.image ? adImg(a.image) : '') +
      '<div class="ad-body">' +
      '<h3>' + esc(a.title) + '</h3>' +
      '<p>' + esc(a.text).replace(/\n/g, '<br>') + '</p>' +
      (a.phone ? '<a class="btn green" href="tel:+' + esc(String(a.phone).replace(/\D/g, '').replace(/^0/, '20')) + '">اتصل</a>' : '') +
      (a.link ? '<a class="btn" href="' + esc(a.link) + '" target="_blank" rel="noopener">تفاصيل</a>' : '') +
      '</div>' +
      '</div>'
    )).join('');
  }

  /* ---------- استوديو التصميم: الإطار ---------- */
  const frameText = document.getElementById('frame-text');
  const framePreview = document.getElementById('frame-preview');
  frameText.addEventListener('input', () => { framePreview.textContent = frameText.value; });

  document.getElementById('download-post').addEventListener('click', () => {
    const text = frameText.value.trim();
    if (!text) { frameText.focus(); return; }
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      const R = MB.FRAME_RECT;
      const rx = R.x * canvas.width, ry = R.y * canvas.height;
      const rw = R.w * canvas.width, rh = R.h * canvas.height;

      ctx.fillStyle = '#12294b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = 'rtl';

      /* قلّل حجم الخط لحد ما الكلام يدخل المساحة */
      let size = Math.floor(rw / 9);
      const lines = [];
      function wrap(fontSize) {
        ctx.font = '700 ' + fontSize + 'px Tahoma, Arial, sans-serif';
        lines.length = 0;
        text.split('\n').forEach((para) => {
          const words = para.split(/\s+/);
          let line = '';
          words.forEach((w) => {
            const test = line ? line + ' ' + w : w;
            if (ctx.measureText(test).width > rw && line) { lines.push(line); line = w; }
            else line = test;
          });
          lines.push(line);
        });
        return lines.length * fontSize * 1.5 <= rh;
      }
      while (size > 16 && !wrap(size)) size -= 2;
      wrap(size);

      const lh = size * 1.5;
      let y = ry + rh / 2 - ((lines.length - 1) * lh) / 2;
      lines.forEach((ln) => { ctx.fillText(ln, rx + rw / 2, y); y += lh; });

      const a = document.createElement('a');
      a.download = 'مباشر-من-أبوخليفة.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = 'assets/img/frame.webp';
  });

  /* ---------- أفكار منشورات (أوفلاين) ---------- */
  const TEMPLATES = [
    '🔴 عاجل | {topic} — كل التفاصيل أول بأول على مباشر من أبوخليفة.',
    '📢 {topic}: إيه اللي بيحصل دلوقتي وإيه اللي جاي؟ متابعة مستمرة مع إبراهيم خلف.',
    '💬 رأيك يهمنا: قولنا في كومنت إيه اللي عايز تعرفه عن {topic}.',
    '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> من قلب أبوخليفة — تغطية خاصة عن {topic}.',
    '⭐ {topic}: 3 نقط لازم كل أهالي المنطقة يعرفوهم. 1) ... 2) ... 3) ...'
  ];
  document.getElementById('make-ideas').addEventListener('click', () => {
    const topic = document.getElementById('idea-topic').value.trim() || 'موضوع المنشور';
    const shuffled = TEMPLATES.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    document.getElementById('ideas').innerHTML = shuffled
      .map((t) => '<div class="idea">' + t.replace(/\{topic\}/g, topic) + '</div>')
      .join('');
  });

  /* ---------- المساعد الذكي (Gemini مجاني) ---------- */
  const KEY = 'mb_gemini_key', MODEL = 'mb_gemini_model';
  const mem = {};
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} delete mem[k]; }
  const aiSetup = document.getElementById('ai-setup');
  const aiChat = document.getElementById('ai-chat');
  const keyInput = document.getElementById('ai-key');
  const modelInput = document.getElementById('ai-model');
  const aiStatus = document.getElementById('ai-status');
  const chatLog = document.getElementById('chat-log');
  const chatInput = document.getElementById('chat-input');
  const chatStatus = document.getElementById('chat-status');
  const MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.5-pro', 'gemini-flash-latest'];

  function setStatus(el, text, bad) { if (!el) return; el.textContent = text || ''; el.className = 'status' + (text ? (bad ? ' err' : ' ok') : ''); }

  function arErr(msg) {
    const m = String(msg || '');
    if (/API key not valid|API_KEY_INVALID|invalid key/i.test(m)) return 'المفتاح غلط أو مش مفعّل. هاته من aistudio.google.com/apikey وجرب تاني.';
    if (/not found|NOT_FOUND|not supported|does not support/i.test(m)) return 'الموديل ده مش متاح لحسابك. جرّب موديل تاني من القايمة.';
    if (/quota|RESOURCE_EXHAUSTED|429/i.test(m)) return 'المفتاح شغال بس عدّيت الحد المجاني دلوقتي. استنى شوية وجرب تاني.';
    if (/PERMISSION_DENIED|403|not enabled|disabled/i.test(m)) return 'المفتاح مش مسموح له يستخدم Gemini. فعّل Gemini API من Google AI Studio.';
    return m || 'حصل خطأ مش معروف.';
  }

  async function callGemini(key, model, text, maxTokens) {
    const body = {
      systemInstruction: { parts: [{ text: 'أنت مساعد تطبيق "مباشر من أبوخليفة" مع إبراهيم خلف. رد بالعربي المصري باختصار وبشكل مفيد.' }] },
      contents: [{ role: 'user', parts: [{ text: text }] }]
    };
    if (maxTokens) body.generationConfig = { maxOutputTokens: maxTokens };
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((json.error && json.error.message) || ('HTTP ' + res.status));
    const cand = json.candidates && json.candidates[0];
    const parts = (cand && cand.content && cand.content.parts) || [];
    return parts.map((p) => p.text || '').join('').trim();
  }

  function showChat() { aiSetup.classList.add('hidden'); aiChat.classList.remove('hidden'); }
  function showSetup() { aiChat.classList.add('hidden'); aiSetup.classList.remove('hidden'); }
  if (lsGet(KEY)) showChat(); else showSetup();
  if (lsGet(MODEL)) modelInput.value = lsGet(MODEL);

  function addMsg(text, who) {
    const div = document.createElement('div');
    div.className = 'msg ' + who;
    const b = document.createElement('div');
    b.className = 'bubble';
    b.textContent = text;
    div.appendChild(b);
    chatLog.appendChild(div);
    chatLog.scrollTop = chatLog.scrollHeight;
    return b;
  }

  document.getElementById('save-key').addEventListener('click', async () => {
    const k = keyInput.value.trim();
    const m = (modelInput.value || '').trim() || 'gemini-2.5-flash';
    if (!k) { keyInput.focus(); setStatus(aiStatus, 'اكتب المفتاح الأول.', true); return; }
    setStatus(aiStatus, 'بنجرب المفتاح...', false);
    let lastErr = null;
    const order = [m].concat(MODELS.filter((x) => x !== m));
    for (const cand of order) {
      try {
        await callGemini(k, cand, 'اكتب كلمة: تمام', 24);
        lsSet(KEY, k); lsSet(MODEL, cand); modelInput.value = cand;
        setStatus(aiStatus, 'المفتاح شغال ✅' + (cand !== m ? ' (اشتغل على موديل ' + cand + ')' : ''), false);
        chatLog.innerHTML = '';
        showChat();
        addMsg('المساعد جاهز. اسأل أي حاجة أو اطلب تصميم منشور.', 'ai');
        return;
      } catch (e) {
        lastErr = e;
        if (!/not found|NOT_FOUND|not supported|does not support|404/i.test(String(e.message))) break;
      }
    }
    setStatus(aiStatus, arErr(lastErr && lastErr.message), true);
  });

  document.getElementById('ai-reset').addEventListener('click', () => {
    lsDel(KEY);
    chatLog.innerHTML = '';
    chatStatus.textContent = '';
    keyInput.value = '';
    showSetup();
    setStatus(aiStatus, 'اكتب مفتاح جديد أو غيّر الموديل.', false);
  });

  async function sendChat() {
    const q = chatInput.value.trim();
    if (!q) return;
    const key = lsGet(KEY);
    if (!key) { showSetup(); setStatus(aiStatus, 'محتاج تحط مفتاح Gemini الأول.', true); return; }
    chatInput.value = '';
    addMsg(q, 'user');
    const bubble = addMsg('بيفكر...', 'ai');
    setStatus(chatStatus, '', false);
    try {
      let text = '';
      const model = lsGet(MODEL) || 'gemini-2.5-flash';
      try {
        text = await callGemini(key, model, q);
      } catch (e) {
        if (/not found|NOT_FOUND|not supported|does not support|404/i.test(String(e.message))) {
          const alt = MODELS.filter((x) => x !== model)[0];
          text = await callGemini(key, alt, q);
          lsSet(MODEL, alt); modelInput.value = alt;
        } else throw e;
      }
      bubble.textContent = text || 'مفيش رد.';
    } catch (e) {
      bubble.textContent = 'حصل خطأ: ' + arErr(e.message);
      setStatus(chatStatus, 'لو المفتاح جديد، اضغط «تغيير المفتاح» وجرب تاني.', true);
    }
  }
  document.getElementById('chat-send').addEventListener('click', sendChat);
  chatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
})();

;
/* ==== owner.js ==== */
/* owner.js — الاختصار القديم (لينك «⚙️ لوحة المالك» + الدوس 5 مرات) اتشال بالكامل.
   الدخول للوحة بقى من الدوس 7 مرات على اسم المؤسس في الرئيسية، في assets/js/secret.js */

;
/* ==== v2.js ==== */
/* v2.js — إضافات المرحلة 2 و3: شريط الأخبار العاجلة، شريط تنقّل مع النزول،
   بحث الواجهة، وتذييل الصفحة. كل حاجة هنا زيادة على الموجود، ومفيش وظيفة قديمة اتلمست. */
(function () {
  'use strict';

  var NAV = [
    { tab: 'tab-home', label: 'الرئيسية' },
    { tab: 'tab-news', label: 'الأخبار' },
    { tab: 'tab-dir', label: 'الأقسام' },
    { tab: 'tab-reg', label: 'سجّل' },
    { tab: 'tab-ai', label: 'المساعد' },
    { tab: 'tab-contact', label: 'تواصل' }
  ];

  function goTab(id) {
    var b = document.querySelector('.tabbar [data-tab="' + id + '"]');
    if (b) b.click();
    else if (window.MB && window.MB.goTab) window.MB.goTab(id);
  }

  /* ---------- شريط الأخبار العاجلة ---------- */
  function initTicker(s) {
    var box = document.getElementById('mb-ticker');
    var txt = document.getElementById('mb-ticker-text');
    if (!box || !txt) return;
    var t = (s && (s.breaking || s.urgent)) || '';
    if (typeof t === 'string') t = t.trim();
    else t = '';
    if (!t) { box.hidden = true; return; }
    txt.textContent = t;
    box.hidden = false;
  }

  /* ---------- شريط التنقّل اللي بيظهر مع النزول ---------- */
  function initNav() {
    if (document.querySelector('.mb-nav')) return;
    var bar = document.createElement('div');
    bar.className = 'mb-nav';
    bar.setAttribute('role', 'navigation');
    bar.setAttribute('aria-label', 'تنقّل سريع');
    var links = NAV.map(function (n) {
      return '<button type="button" data-tab="' + n.tab + '">' + n.label + '</button>';
    }).join('');
    bar.innerHTML =
      '<a class="nv-brand" href="#"><picture style="display:contents"><source srcset="assets/img/brand/logo-transparent-256.webp" type="image/webp"><img src="assets/img/brand/logo-transparent-256.webp" alt=""></picture><span>مباشر من أبوخليفة</span></a>' +
      '<div class="nv-links">' + links + '</div>' +
      '<button class="nv-search" type="button" aria-label="بحث"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg></button>';
    document.body.appendChild(bar);

    bar.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        goTab(b.dataset.tab);
        markActive(b.dataset.tab);
      });
    });
    var sb = bar.querySelector('.nv-search');
    if (sb) sb.addEventListener('click', function () { searchNow(''); });
    var brand = bar.querySelector('.nv-brand');
    if (brand) brand.addEventListener('click', function (ev) { ev.preventDefault(); goTab('tab-home'); window.scrollTo({ top: 0 }); });

    var last = 0;
    function onScroll() {
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      if (y > 340) bar.classList.add('on'); else bar.classList.remove('on');
      last = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function markActive(tab) {
    document.querySelectorAll('.mb-nav [data-tab]').forEach(function (b) {
      b.classList.toggle('on', b.dataset.tab === tab);
    });
  }

  /* ---------- البحث ---------- */
  function searchNow(q) {
    goTab('tab-dir');
    var input = document.getElementById('dir-q');
    if (input) {
      if (q) {
        input.value = q;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      setTimeout(function () {
        try { input.scrollIntoView({ behavior: 'smooth', block: 'center' }); input.focus({ preventScroll: true }); } catch (e) {}
      }, 320);
    }
  }

  function initHeroSearch() {
    var form = document.getElementById('hero-search');
    var input = document.getElementById('hero-q');
    if (!form || !input) return;
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      searchNow(input.value.trim());
    });
  }

  /* ---------- تذييل ---------- */
  function initFooter() {
    var y = document.getElementById('sf-year');
    if (y) y.textContent = String(new Date().getFullYear());
    document.querySelectorAll('.site-footer [data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { goTab(b.dataset.tab); });
    });
  }

  window.MBV2 = {
    init: function (settings, data) {
      initTicker(settings || {});
      initNav();
      initHeroSearch();
      initFooter();
    }
  };

  if (document.readyState !== 'loading') { initNav(); initHeroSearch(); initFooter(); }
  else document.addEventListener('DOMContentLoaded', function () { initNav(); initHeroSearch(); initFooter(); });
})();

;
/* ==== rate.js ==== */
/* rate.js — سعر الدولار من البنك المركزي المصري.
   بيقرأ data/prices.json (الرقم المخزّن من صفحة أسعار الصرف الرسمية للبنك المركزي)
   ومفيش أي طلب لمصدر خارجي. لو مفيش نت بيعرض آخر قيمة محفوظة بتاريخها. */
(function () {
  'use strict';
  var KEY = 'mb_usd_cbe_v1';
  var card = document.getElementById('usd-card');
  var valEl = document.getElementById('usd-val');
  var timeEl = document.getElementById('usd-time');
  if (!card || !valEl || !timeEl) return;

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function ok(n) { return typeof n === 'number' && isFinite(n) && n > 5 && n < 500; }
  function fmt(n) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function day(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''));
    return m ? Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1] : '';
  }
  function paint(u, stale) {
    valEl.textContent = fmt(u.sell);
    var d = day(u.date);
    var head = stale ? 'آخر سعر محفوظ — ' : '';
    timeEl.textContent = head + 'البنك المركزي: شراء ' + fmt(u.buy) + ' · بيع ' + fmt(u.sell) + (d ? ' — ' + d : '');
    card.classList.toggle('stale', !!stale);
    card.classList.add('ready');
  }
  function saved() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }

  fetch('data/prices.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)); })
    .then(function (j) {
      var u = j && j.usd;
      if (!u || !ok(u.sell) || !ok(u.buy)) throw new Error('bad value');
      try { localStorage.setItem(KEY, JSON.stringify(u)); } catch (e) {}
      paint(u, false);
    })
    .catch(function () {
      var s = saved();
      if (s && ok(s.sell) && ok(s.buy)) { paint(s, true); return; }
      valEl.textContent = '—';
      timeEl.textContent = 'مش قادر يجيب السعر دلوقتي، جرّب تحديث الصفحة بعد شوية';
      card.classList.add('stale');
    });
})();

;
/* ==== secret.js ==== */
/* فتح لوحة التحكم بالضغط 7 مرات على اسم «إبراهيم خلف» — من غير أي إشارة على الشاشة */
(function () {
  var NEED = 7, WIN = 2500, taps = [];
  /* بوابة الحماية على Cloudflare Workers. الضغط ٧ مرات على اسم المؤسس بيفتح البوابة دي. */
  var GATE_URL = 'https://mb-gate.mubashir-abukhalifa.workers.dev/admin/';
  function onTap() {
    var now = Date.now();
    taps.push(now);
    taps = taps.filter(function (t) { return now - t < WIN; });
    if (taps.length >= NEED) { taps = []; location.href = GATE_URL || 'admin.html'; }
  }
  function bindEl(el) {
    if (!el || el.__tap7) return;
    el.__tap7 = 1;
    el.addEventListener('click', onTap);
  }
  function bind() {
    /* اسم المؤسس بقى <span class="fd-name"> بعد تعديل الهيدر — بنربط عليه هو كمان،
       وبنرجّع للـ<b> القديم كاحتياط لو رجع التصميم القديم في أي صفحة. */
    bindEl(document.querySelector('.hero .founder .fd-name'));
    bindEl(document.querySelector('.hero .founder b'));
    bindEl(document.querySelector('.founder .fd-name'));
    /* 7 ضغطات على اسم المنصة نفسه فوق برضه بتفتح البوابة (إضافة، مش بديل) */
    bindEl(document.getElementById('site-title'));
    bindEl(document.querySelector('.hero #site-title'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();

;
