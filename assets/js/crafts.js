/* crafts.js — صفحة قسم «المهن الحرة والحرفيون».
   قراءة بس من data/directory.json + data/crafts.json. مفيش أي كتابة على الموقع، ومفيش أي تعديل على بيانات قسم تاني.
   في وضع المعاينة (?demo=1) بيقرا كمان data/crafts.demo.json — بيانات تجريبية مش حقيقية، ومش موجودة في directory.json. */
(function () {
  'use strict';

  var S = { tab: 'all', craft: 'all', area: 'all', q: '', demo: false };
  var D = null, C = null, ENTRIES = [], ADMIN = '01006792727';

  var AREAS = [
    { id: 'all', label: 'كل المنطقة' },
    { id: 'abu', label: 'أبوخليفة' },
    { id: 'qantara', label: 'القنطرة غرب' },
    { id: 'villages', label: 'القرى والضواحي' }
  ];

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function digits(s) { return String(s == null ? '' : s).replace(/\D/g, ''); }
  function intl(p) { var n = digits(p); return n && n.charAt(0) === '0' ? '2' + n : n; }
  function waHref(num, text) { return 'https://wa.me/' + intl(num) + (text ? '?text=' + encodeURIComponent(text) : ''); }
  function telHref(p) { var n = digits(p); return n ? 'tel:+2' + n : 'tel:'; }
  function fmtPhone(p) { var n = digits(p); return n.length === 11 ? n.slice(0, 4) + ' ' + n.slice(4, 7) + ' ' + n.slice(7) : n; }

  /* نفس تسامح البحث في المنصة: همزات وتاء مربوطة ومدود */
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A').replace(/\u0624/g, '\u0648').replace(/\u0629/g, '\u0647')
      .replace(/[^0-9a-z\u0621-\u064A]+/g, ' ').trim();
  }

  /* المنطقة: العنوان والاسم + الحقول الجديدة (zone / coverage).
     نفس منطق area.js بالحرف، وزيادة عليه الحقلين الجديدين — ولو الحقلين مش موجودين النتيجة ما بتتغيرش. */
  function areaOf(e) {
    var t = norm([e.address || '', e.name || '', e.zone || '', e.coverage || ''].join(' '));
    if (/ابو ?خليفه|الجبسات|الجباسات/.test(t)) return 'abu';
    if (/القنطره ?غرب/.test(t)) return 'qantara';
    return 'villages';
  }
  function areaLabel(id) { for (var i = 0; i < AREAS.length; i++) if (AREAS[i].id === id) return AREAS[i].label; return AREAS[0].label; }

  function inSection(e) { return e && (e.cat === 'crafts' || (Array.isArray(e.cats) && e.cats.indexOf('crafts') !== -1)); }

  function matches(e) {
    if (S.area !== 'all' && areaOf(e) !== S.area) return false;
    if (S.tab !== 'all' && e.spec !== S.tab) return false;
    if (S.craft !== 'all' && e.craft !== S.craft) return false;
    if (!S.q) return true;
    var hay = norm([e.name, e.craft, e.spec, e.sub, e.about, e.zone, e.coverage, e.address, (e.phones || []).join(' ')].join(' '));
    return S.q.split(' ').filter(Boolean).every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function filtered() { return ENTRIES.filter(matches); }

  function groupByName(name) { for (var i = 0; i < C.groups.length; i++) if (C.groups[i].name === name) return C.groups[i]; return null; }

  function countBy(field) {
    var m = {};
    ENTRIES.forEach(function (e) { var k = e[field] || ''; m[k] = (m[k] || 0) + 1; });
    return m;
  }

  /* ---------- التابات: بس اللي فيه حرفيين (قرار: التاب الفاضي ما يظهرش) ---------- */
  function renderTabs() {
    var box = $('cr-tabs');
    if (!box) return;
    var bySpec = countBy('spec');
    var live = C.groups.filter(function (g) { return bySpec[g.name]; });
    if (!live.length) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    var html = '<button type="button" class="chip' + (S.tab === 'all' ? ' on' : '') + '" data-tab="all">كل المهن <small>' + ENTRIES.length + '</small></button>';
    html += live.map(function (g) {
      return '<button type="button" class="chip' + (S.tab === g.name ? ' on' : '') + '" data-tab="' + esc(g.name) + '">' +
        esc(g.icon || '') + ' ' + esc(g.name) + ' <small>' + bySpec[g.name] + '</small></button>';
    }).join('');
    box.innerHTML = html;
  }

  /* ---------- المهن تحت التاب: بس اللي فيه حرفيين ---------- */
  function renderCrafts() {
    var box = $('cr-crafts');
    if (!box) return;
    var g = S.tab === 'all' ? null : groupByName(S.tab);
    if (!g) { box.innerHTML = ''; box.hidden = true; return; }
    var byCraft = countBy('craft');
    var live = g.items.filter(function (p) { return byCraft[p]; });
    if (!live.length) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<button type="button" class="chip spec' + (S.craft === 'all' ? ' on' : '') + '" data-craft="all">كل المهن</button>' +
      live.map(function (p) {
        return '<button type="button" class="chip spec' + (S.craft === p ? ' on' : '') + '" data-craft="' + esc(p) + '">' + esc(p) + '</button>';
      }).join('');
  }

  function renderAreas() {
    var box = $('cr-areas');
    if (!box) return;
    var m = { all: ENTRIES.length, abu: 0, qantara: 0, villages: 0 };
    ENTRIES.forEach(function (e) { m[areaOf(e)]++; });
    /* القسم فاضي؟ نخفي شريط المناطق بدل ما نعرض ٣ أزرار كلها صفر */
    if (!ENTRIES.length) { box.style.display = 'none'; box.innerHTML = ''; return; }
    box.style.display = '';
    box.innerHTML = AREAS.map(function (a) {
      var on = S.area === a.id;
      return '<button type="button" class="area-chip' + (on ? ' on' : '') + '" data-area="' + a.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        a.label + '<small>' + m[a.id] + '</small></button>';
    }).join('');
  }

  function note(items) {
    var el = $('cr-note');
    if (!el) return;
    var bits = [];
    if (S.tab !== 'all') bits.push('التخصص: <b>' + esc(S.tab) + '</b>');
    if (S.craft !== 'all') bits.push('المهنة: <b>' + esc(S.craft) + '</b>');
    if (S.area !== 'all') bits.push('المنطقة: <b>' + esc(areaLabel(S.area)) + '</b>');
    if (S.q) bits.push('بحث: <b>' + esc(S.q) + '</b>');
    el.innerHTML = (bits.length ? bits.join(' · ') + ' — ' : '') + '<b>' + items.length + '</b> حرفي';
    el.style.display = '';
  }

  function hue(id) { var h = 0, s = String(id || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % 9; }

  function logoHtml(e) {
    var letter = String(e.name || '').trim().charAt(0) || '•';
    if (e.logo) return '<span class="biz-logo sm"><img src="' + esc(e.logo) + '" alt="' + esc('لوجو ' + e.name) + '" loading="lazy" decoding="async" onerror="this.parentNode.innerHTML=\'<span class=&quot;logo-ph&quot;>' + esc(letter) + '</span>\'"></span>';
    return '<span class="biz-logo sm"><span class="logo-ph">' + esc(letter) + '</span></span>';
  }

  function factsHtml(e) {
    var f = [];
    if (e.exp) f.push('<span class="cr-fact exp"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><rect x="3" y="7.5" width="18" height="12.5" rx="2.5"/><path d="M9 7.5V5.5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/></svg> خبرة ' + esc(e.exp) + ' سنة</span>');
    if (e.homes === true) f.push('<span class="cr-fact home"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M3 10.5 12 3.5l9 7"/><path d="M5.5 10v10h13V10"/></svg> بيجي للبيت</span>');
    if (e.coverage) f.push('<span class="cr-fact zone"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="m9 4.5 6 2 5.5-2v15l-5.5 2-6-2-5.5 2v-15z"/><path d="M9 4.5v15M15 6.5v15"/></svg> ' + esc(e.coverage) + '</span>');
    return f.length ? '<div class="cr-facts">' + f.join('') + '</div>' : '';
  }

  function actsHtml(e) {
    var out = '';
    (e.phones || []).filter(Boolean).forEach(function (p) {
      out += '<a class="call" href="' + esc(telHref(p)) + '"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M21.5 16.9v2.6a1.9 1.9 0 0 1-2.1 1.9 18.9 18.9 0 0 1-8.2-2.9 18.6 18.6 0 0 1-5.7-5.7A18.9 18.9 0 0 1 2.6 4.6 1.9 1.9 0 0 1 4.5 2.5h2.6a1.9 1.9 0 0 1 1.9 1.6c.1.9.3 1.8.7 2.7a1.9 1.9 0 0 1-.4 2L8.1 9.9a15 15 0 0 0 5.7 5.7l1.1-1.1a1.9 1.9 0 0 1 2-.4c.9.3 1.8.6 2.7.7a1.9 1.9 0 0 1 1.6 1.9Z"/></svg> <bdi dir="ltr">' + esc(fmtPhone(p)) + '</bdi></a>';
    });
    if (e.whatsapp) out += '<a class="wa" href="' + esc(waHref(e.whatsapp, 'السلام عليكم، جاي من مباشر من أبوخليفة')) + '" target="_blank" rel="noopener">واتساب</a>';
    if (e.maps) out += '<a href="' + esc(e.maps) + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> الموقع</a>';
    return out ? '<div class="acts">' + out + '</div>' : '';
  }

  function galleryHtml(e) {
    var photos = (e.photos || []).filter(Boolean);
    if (!photos.length) return '';
    var lead = '<button class="g-lead' + (e.fit === 'contain' ? ' fit-contain' : '') + '" type="button" data-gal="' + esc(photos[0]) + '">' +
      '<img src="' + esc(photos[0]) + '" alt="' + esc('صورة عمل ' + e.name) + '" loading="lazy" decoding="async"></button>';
    var strip = photos.length > 1 ? '<div class="g-strip">' + photos.slice(1).map(function (p) {
      return '<button class="g-t" type="button" data-gal="' + esc(p) + '"><img src="' + esc(p) + '" alt="' + esc('صورة عمل ' + e.name) + '" loading="lazy" decoding="async"></button>';
    }).join('') + '</div>' : '';
    return '<div class="g-gal">' + lead + strip + '</div>';
  }

  function cardHtml(e) {
    var demo = '';
    var rib = e.test ? '<div class="cr-demo-rib">عينة — بيانات تجريبية، مش حرفي حقيقي</div>' : '';
    return '<div class="entry jc-' + hue(e.id) + '" data-id="' + esc(e.id) + '">' + rib +
      '<div class="e-head" data-open="' + esc(e.id) + '">' + logoHtml(e) +
        '<div class="e-title"><h3>' + esc(e.name) + demo + '</h3>' +
        '<span class="tag">' + esc(e.craft || e.spec || 'حرفي') + '</span>' +
        (e.verified ? '<span class="v-badge">✔ متأكد من بياناته</span>' : '') + '</div></div>' +
      (e.sub ? '<div class="meta">' + esc(e.sub) + '</div>' : '') +
      factsHtml(e) +
      (e.zone ? '<div class="meta"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> ' + esc(e.zone) + (e.address ? ' — ' + esc(e.address) : '') + '</div>' : (e.address ? '<div class="meta"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> ' + esc(e.address) + '</div>' : '')) +
      (e.hours ? '<div class="meta"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 1.8"/></svg> ' + esc(e.hours) + '</div>' : '') +
      galleryHtml(e) +
      actsHtml(e) +
      '<button class="more" type="button" data-open="' + esc(e.id) + '">التفاصيل والصور ‹</button>' +
    '</div>';
  }

  function emptyHtml() {
    var trades = C.groups.map(function (g) { return '<span class="cr-trade">' + esc(g.icon || '') + ' ' + esc(g.name) + '</span>'; }).join('');
    var msg = S.q || S.tab !== 'all' || S.craft !== 'all' || S.area !== 'all'
      ? 'مفيش حرفي مطابق للفلتر ده. جرّب تشيل الفلتر أو تدور باسم تاني.'
      : 'القسم لسه جديد ومفيش حرفيين مسجلين فيه. أول ما حرفي يسجل، تاب تخصصه بيظهر لوحده.';
    return '<div class="cr-empty"><div class="big"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M15 3.5 20.5 9l-2.5 2.5-5.5-5.5z"/><path d="M12.5 6 3 15.5V21h5.5L18 11.5"/></svg></div><h3>المهن الحرة والحرفيون</h3>' +
      '<p>' + esc(msg) + '</p>' +
      (S.q || S.tab !== 'all' || S.craft !== 'all' || S.area !== 'all' ? '<p><button type="button" class="jp-btn sm ghost" id="cr-reset">✕ شيل الفلتر</button></p>' : '') +
      '<p style="margin-top:10px">التخصصات اللي القسم بيغطيها:</p><div class="cr-trades">' + trades + '</div>' +
      '<p style="margin-top:12px"><a class="jp-btn sm" href="#cr-reg"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M12 5.5v13M5.5 12h13"/></svg> سجّل مهنتك</a></p></div>';
  }

  function render() {
    var items = filtered();
    var box = $('cr-list');
    box.innerHTML = items.length ? items.map(cardHtml).join('') : emptyHtml();
    note(items);
    renderTabs();
    renderCrafts();
    renderAreas();
    var sum = $('cr-summary');
    if (sum) {
      var tabsLive = C.groups.filter(function (g) { return items.length && countBy('spec')[g.name]; }).length;
      sum.innerHTML = '<b>' + ENTRIES.length + '</b> حرفي مسجل · <b>' + tabsLive + '</b> تخصص فيه حرفيين · <b>' + C.groups.reduce(function (a, g) { return a + g.items.length; }, 0) + '</b> مهنة في الدليل';
    }
    var reset = $('cr-reset');
    if (reset) reset.addEventListener('click', function () { S.tab = 'all'; S.craft = 'all'; S.area = 'all'; S.q = ''; if ($('cr-q')) $('cr-q').value = ''; render(); });
  }

  /* ---------- التفاصيل ---------- */
  function openDetail(id) {
    var e = ENTRIES.filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    var body = $('cr-modal-body');
    body.innerHTML =
      '<div class="d-head">' + logoHtml(e).replace('biz-logo sm', 'biz-logo lg') +
        '<div><h2>' + esc(e.name) + '</h2><span class="tag">' + esc(e.craft || e.spec || 'حرفي') + '</span>' +
        (e.verified ? ' <span class="v-badge">✔ متأكد من بياناته</span>' : '') + '</div></div>' +
      factsHtml(e) +
      (e.sub ? '<p class="d-line">' + esc(e.sub) + '</p>' : '') +
      (e.about ? '<div class="d-about">' + esc(e.about) + '</div>' : '') +
      (e.zone ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> ' + esc(e.zone) + '</p>' : '') +
      (e.address ? '<p class="d-line">' + esc(e.address) + '</p>' : '') +
      (e.hours ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 1.8"/></svg> ' + esc(e.hours) + '</p>' : '') +
      (e.updated ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/></svg> آخر تحديث: ' + esc(e.updated) + '</p>' : '') +
      actsHtml(e) +
      (e.photos && e.photos.length ? '<h4>صور من الشغل</h4>' + galleryHtml(e) : '') +
      '<div class="cr-sep"></div>' +
      '<p class="d-line"><a href="' + esc(waHref(ADMIN, 'بلاغ عن بيانات في مباشر من أبوخليفة\nالحرفي: ' + e.name + '\nالكود: ' + e.id + '\nاللي محتاج تصحيح: ')) + '" target="_blank" rel="noopener">⚠️ بلّغ عن بيانات غلط</a> · <a href="remove.html">🗑️ شيل بياناتي</a></p>';
    $('cr-modal').classList.add('open');
    document.body.classList.add('noscroll');
  }
  function closeDetail() { $('cr-modal').classList.remove('open'); document.body.classList.remove('noscroll'); }

  /* ---------- نموذج التسجيل ---------- */
  function fillSelects() {
    var tabSel = $('cr-f-tab'), craftSel = $('cr-f-craft');
    if (!tabSel || !craftSel) return;
    tabSel.innerHTML = '<option value="">اختار التخصص</option>' + C.groups.map(function (g) {
      return '<option value="' + esc(g.name) + '">' + esc(g.name) + '</option>';
    }).join('');
    function paint() {
      var g = groupByName(tabSel.value);
      craftSel.innerHTML = '<option value="">' + (g ? 'اختار المهنة' : 'اختار التخصص الأول') + '</option>' +
        (g ? g.items.map(function (p) { return '<option value="' + esc(p) + '">' + esc(p) + '</option>'; }).join('') : '');
    }
    tabSel.addEventListener('change', paint);
    paint();
  }

  function regMessage(f) {
    var lines = ['تسجيل حرفي — مباشر من أبوخليفة', ''];
    lines.push('الاسم: ' + f.name);
    lines.push('التخصص: ' + f.tab + ' — ' + f.craft);
    lines.push('الموبايل: ' + f.phone);
    if (f.wa) lines.push('واتساب: ' + f.wa);
    lines.push('المنطقة: ' + f.zone);
    if (f.coverage) lines.push('نطاق العمل: ' + f.coverage);
    if (f.exp) lines.push('سنوات الخبرة: ' + f.exp);
    lines.push('بيجي للبيت: ' + (f.homes ? 'نعم' : 'لا'));
    if (f.hours) lines.push('مواعيد العمل: ' + f.hours);
    if (f.about) lines.push('عن الشغل: ' + f.about);
    lines.push('الصور: هبعتهم على واتساب');
    lines.push('');
    lines.push('أوافق إن المنصة تنشر بياناتي (الاسم، المهنة، الأرقام، المنطقة، الخبرة، الصور) بعد المراجعة، وأعرف إن ليا الحق أطلب تعديلها أو شيلها في أي وقت.');
    return lines.join('\n');
  }

  function bindForm() {
    var form = $('cr-form');
    if (!form) return;
    var err = $('cr-err'), prev = $('cr-preview'), send = $('cr-send'), done = $('cr-done');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var f = {
        name: (form.elements.name.value || '').trim(),
        tab: form.elements.tab.value,
        craft: form.elements.craft.value,
        phone: digits(form.elements.phone.value),
        wa: digits(form.elements.wa.value || ''),
        zone: (form.elements.zone.value || '').trim(),
        coverage: (form.elements.coverage.value || '').trim(),
        exp: (form.elements.exp.value || '').trim(),
        homes: form.elements.homes.checked,
        hours: (form.elements.hours.value || '').trim(),
        about: (form.elements.about.value || '').trim()
      };
      err.textContent = '';
      if (!f.name) { err.textContent = 'اكتب اسمك.'; return; }
      if (!f.tab || !f.craft) { err.textContent = 'اختار التخصص والمهنة.'; return; }
      if (f.phone.length < 8) { err.textContent = 'اكتب رقم موبايل صحيح.'; return; }
      if (!f.zone) { err.textContent = 'اكتب المنطقة (مثال: أبوخليفة — شارع القرية).'; return; }
      if (!form.elements.ok.checked) { err.textContent = 'لازم توافق على النشر قبل ما تبعت.'; return; }
      var msg = regMessage(f);
      prev.textContent = msg;
      prev.hidden = false;
      send.href = waHref(ADMIN, msg);
      send.hidden = false;
      done.classList.add('hidden');
      send.onclick = function () { setTimeout(function () { done.classList.remove('hidden'); }, 400); };
    });
  }

  /* ---------- قراءة الحالة من الرابط (بتفيد المعاينة والاختبار) ---------- */
  function readParams() {
    var p = new URLSearchParams(location.search);
    S.demo = p.get('demo') === '1';
    if (p.get('tab')) S.tab = p.get('tab');
    if (p.get('craft')) S.craft = p.get('craft');
    if (p.get('area')) S.area = p.get('area');
    if (p.get('q')) S.q = norm(p.get('q'));
    if ($('cr-q') && p.get('q')) $('cr-q').value = p.get('q');
  }

  function getJson(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  function start() {
    if (!$('cr-list')) return;
    readParams();
    if (S.demo && $('cr-demo')) $('cr-demo').hidden = false;
    var reqs = [getJson('data/directory.json'), getJson('data/crafts.json'), getJson('data/data.json')];
    if (S.demo) reqs.push(getJson('data/crafts.demo.json'));
    Promise.all(reqs).then(function (res) {
      D = res[0] || { entries: [] };
      C = res[1] || { groups: [] };
      var settings = (res[2] && res[2].settings) || {};
      ADMIN = settings.waLink || settings.phone1 || ADMIN;
      ENTRIES = (D.entries || []).filter(inSection);
      var demo = res[3];
      if (S.demo && demo && demo.entries) ENTRIES = ENTRIES.concat(demo.entries);
      fillSelects();
      bindForm();
      render();
    }).catch(function () {
      $('cr-list').innerHTML = '<p class="jp-hint">مش قادرين نجيب البيانات دلوقتي. جرّب تحدّث الصفحة.</p>';
    });

    var q = $('cr-q');
    if (q) {
      var t = null;
      q.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () { S.q = norm(q.value); S.craft = 'all'; render(); }, 120);
      });
    }
    document.addEventListener('click', function (ev) {
      var tab = ev.target.closest && ev.target.closest('[data-tab]');
      if (tab) { S.tab = tab.getAttribute('data-tab'); S.craft = 'all'; render(); return; }
      var cr = ev.target.closest && ev.target.closest('[data-craft]');
      if (cr) { S.craft = cr.getAttribute('data-craft'); render(); return; }
      var ar = ev.target.closest && ev.target.closest('[data-area]');
      if (ar) { S.area = ar.getAttribute('data-area'); render(); return; }
      var open = ev.target.closest && ev.target.closest('[data-open]');
      if (open) { openDetail(open.getAttribute('data-open')); return; }
      var gal = ev.target.closest && ev.target.closest('[data-gal]');
      if (gal) { window.open(gal.getAttribute('data-gal'), '_blank', 'noopener'); return; }
      if (ev.target.closest && ev.target.closest('[data-close]')) closeDetail();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
