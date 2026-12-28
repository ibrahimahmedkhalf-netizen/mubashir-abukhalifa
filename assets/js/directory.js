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
  const ACK = '*إقرار الموافقة وإخلاء المسؤولية*\n\nأقر أنا صاحب النشاط أو المفوض عنه بصحة جميع البيانات المقدمة، وأوافق على نشرها عبر منصة «مباشر من أبوخليفة – دليلك».\n\nوأقر بأن دور المنصة يقتصر على عرض البيانات وتسهيل التواصل بين العملاء وأصحاب الأنشطة، ولا تتحمل المنصة مسؤولية أي اتفاقات أو تعاملات أو معاملات أو خلافات تنشأ بين الطرفين، وتظل المسؤولية على أطراف التعامل، كلٌ فيما يخصه، وفقًا للقانون.\n\nكما أوافق على الاحتفاظ بطلب التسجيل كإثبات للموافقة، ويحق لي طلب تعديل بياناتي أو حذفها خلال مدة أقصاها 3 أيام عمل من تقديم الطلب.\n\nأوافق على ما سبق وأتحمل مسؤولية صحة بياناتي.';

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
    const admin = String((S.settings && (S.settings.waLink || S.settings.phone1)) || '201287796297').replace(/\D/g, '');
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
  var WA_NUM = '201287796297';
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
    if (!mqDone && 'IntersectionObserver' in window) {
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
    href: 'https://wa.me/201287796297',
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
      'الموافقة: ' + ACK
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
    if (!$('reg-ok').checked) return fail('reg-ok', 'لازم توافق على الإقرار الأول — دوس على إقرار النشر وإخلاء المسؤولية تقراه');
    return true;
  }

  /* رسالة التسجيل بتروح على واتساب إبراهيم برقمه الدولي (مصر 20) */
  function waUrl(msg) {
    const owner = String((S.settings && (S.settings.waLink || S.settings.phone1)) || '201287796297').replace(/\D/g, '');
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
