/* bundle js: 3 files, generated 2026-12-16 */
/* ==== area.js ==== */
/* area.js — فلترة المناطق: حالة واحدة مشتركة بين الرئيسية وتبويب الأقسام وصفحة البحث.
   ملف إضافي بالكامل: بيضيف شرائح منطقة وسطر عدد، ومابيشيلش ومابيغيّرش أي عنصر موجود.
   المنطقة بتتحدد من نص العنوان اللي صاحب النشاط كتبه — مفيش أي بيانات مخترعة. */
(function () {
  'use strict';
  var KEY = 'mb-area';
  var AREAS = [
    { id: 'all', label: 'كل المنطقة' },
    { id: 'abu', label: 'أبوخليفة' },
    { id: 'qantara', label: 'القنطرة غرب' },
    { id: 'villages', label: 'القرى والضواحي' }
  ];
  var COUNTS = null;

  function norm(t) {
    return String(t || '')
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ');
  }
  function of(e) {
    var t = norm(((e && e.address) || '') + ' ' + ((e && e.name) || ''));
    if (/ابو ?خليفه|الجبسات|الجباسات/.test(t)) return 'abu';
    if (/القنطره ?غرب/.test(t)) return 'qantara';
    return 'villages';
  }
  function label(id) {
    for (var i = 0; i < AREAS.length; i++) if (AREAS[i].id === id) return AREAS[i].label;
    return AREAS[0].label;
  }
  function valid(id) {
    for (var i = 0; i < AREAS.length; i++) if (AREAS[i].id === id) return true;
    return false;
  }
  function get() {
    try { var v = sessionStorage.getItem(KEY); if (v && valid(v)) return v; } catch (e) {}
    return 'all';
  }
  function set(id) {
    if (!valid(id)) return;
    try { sessionStorage.setItem(KEY, id); } catch (e) {}
    paint();
    try { document.dispatchEvent(new CustomEvent('mb:area', { detail: { area: id } })); } catch (e) {}
  }
  function match(e) { var a = get(); return a === 'all' || of(e) === a; }

  /* الشرائح اللي زرعناها إحنا (تبويب الأقسام وصفحة البحث) */
  function chipsHtml() {
    return AREAS.map(function (a) {
      var on = get() === a.id;
      return '<button type="button" class="area-chip' + (on ? ' on' : '') + '" data-area="' + a.id + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + a.label +
        (COUNTS ? '<small>' + COUNTS[a.id] + '</small>' : '') + '</button>';
    }).join('');
  }
  function paint() {
    var a = get();
    var els = document.querySelectorAll('.h2-area[data-area], .area-chip[data-area]');
    for (var i = 0; i < els.length; i++) {
      var on = els[i].getAttribute('data-area') === a;
      els[i].classList.toggle('on', on);
      els[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    renderCats();
  }
  function fillCounts() {
    if (!COUNTS) return;
    var els = document.querySelectorAll('.area-chip[data-area]');
    for (var i = 0; i < els.length; i++) {
      var id = els[i].getAttribute('data-area');
      if (!els[i].querySelector('small')) {
        var s = document.createElement('small');
        s.textContent = COUNTS[id];
        els[i].appendChild(s);
      }
    }
  }
  /* ==== بلوك «أقسام المنطقة»: يبان أول ما تختار منطقة، وفيه كل قسم وعدد أنشطته ==== */
  var CATS = {};
  var BYAREA = null;

  function buildIndex(d) {
    CATS = {};
    (d.categories || []).forEach(function (c) { CATS[c.id] = c.name; });
    var m = { all: {}, abu: {}, qantara: {}, villages: {} };
    (d.entries || []).forEach(function (e) {
      var a = of(e), c = e.cat || 'other';
      m.all[c] = (m.all[c] || 0) + 1;
      m[a][c] = (m[a][c] || 0) + 1;
    });
    BYAREA = {};
    Object.keys(m).forEach(function (a) {
      BYAREA[a] = Object.keys(m[a]).map(function (c) { return { cat: c, count: m[a][c] }; })
        .sort(function (x, y) { return y.count - x.count; });
    });
  }

  function catsHtml() {
    var a = get();
    var rows = (BYAREA && BYAREA[a]) || [];
    if (!rows.length) return '';
    var total = 0;
    for (var i = 0; i < rows.length; i++) total += rows[i].count;
    var title = a === 'all' ? 'أقسام كل المنطقة' : 'أقسام ' + label(a);
    var items = rows.map(function (r) {
      var nm = CATS[r.cat] || r.cat;
      return '<button type="button" class="ac-item" data-cat="' + r.cat + '" aria-label="' + nm + ' — ' + r.count + ' نشاط">' +
        '<b>' + nm + '</b><small>' + r.count + '</small></button>';
    }).join('');
    return '<div class="ac-head"><h3>' + title + '</h3>' +
      '<span class="ac-sum">' + rows.length + ' قسم · ' + total + ' نشاط</span></div>' +
      '<div class="ac-grid">' + items + '</div>';
  }

  function renderCats() {
    var html = catsHtml();
    var ids = ['area-cats-home', 'area-cats-dir'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el) continue;
      if (el.innerHTML !== html) el.innerHTML = html;
      el.hidden = !html;
    }
  }

  function ensureCats() {
    var list = document.getElementById('dir-list');
    if (list && list.parentNode && !document.getElementById('area-cats-dir')) {
      var d = document.createElement('div');
      d.id = 'area-cats-dir';
      d.className = 'area-cats';
      list.parentNode.insertBefore(d, list);
    }
    var home = document.getElementById('h2-home');
    if (home && !document.getElementById('area-cats-home')) {
      var chip = home.querySelector('.h2-area[data-area]');
      var anchor = chip ? chip.parentNode : home.lastElementChild;
      var h = document.createElement('div');
      h.id = 'area-cats-home';
      h.className = 'area-cats';
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(h, anchor.nextSibling);
      else home.appendChild(h);
    }
    renderCats();
  }

  function mount() {
    if (document.querySelector('.area-row')) return;
    var row = document.createElement('div');
    row.className = 'area-row';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'اختار المنطقة');
    row.innerHTML = chipsHtml();
    var anchor = document.getElementById('dir-chips') || document.getElementById('jp-res-info');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(row, anchor);
  }

  /* ضغطة على أي شريحة منطقة في أي صفحة */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.h2-area[data-area], .area-chip[data-area]');
    if (!b) return;
    ev.preventDefault();
    set(b.getAttribute('data-area'));
  }, false);

  /* ضغطة على قسم جوه بلوك «أقسام المنطقة»: تفتح نفس القسم في تبويب الأقسام */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.ac-item[data-cat]');
    if (!b) return;
    ev.preventDefault();
    var id = b.getAttribute('data-cat');
    if (window.MB && MB.goTab) { try { MB.goTab('tab-dir'); } catch (e) {} }
    setTimeout(function () {
      var chip = document.querySelector('#dir-chips .chip[data-cat="' + id + '"]');
      if (chip) chip.click();
      var q = document.getElementById('dir-q');
      if (q) { q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); }
    }, 60);
  }, false);

  /* لو الرئيسية أعادت رسم نفسها بعد اختيار منطقة، نرجّع البلوك مكانه */
  document.addEventListener('mb:area', function () {
    setTimeout(ensureCats, 0);
    setTimeout(ensureCats, 120);
    setTimeout(ensureCats, 500);
  }, false);
  (function () {
    var home = document.getElementById('h2-home');
    if (!home || !window.MutationObserver) return;
    var t = null;
    new MutationObserver(function () {
      if (t) clearTimeout(t);
      t = setTimeout(function () { if (!document.getElementById('area-cats-home')) ensureCats(); }, 60);
    }).observe(home, { childList: true });
  })();

  window.MB_AREA = {
    AREAS: AREAS, of: of, label: label, get: get, set: set, match: match,
    paint: paint, counts: function () { return COUNTS; }
  };

  function boot() {
    mount();
    paint();
    fetch('data/directory.json')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var c = { all: 0, abu: 0, qantara: 0, villages: 0 };
        (d.entries || []).forEach(function (e) { c.all++; c[of(e)]++; });
        COUNTS = c;
        fillCounts();
        buildIndex(d);
        ensureCats();
        setTimeout(ensureCats, 700);
        setTimeout(ensureCats, 2200);
        try { document.dispatchEvent(new CustomEvent('mb:area-counts')); } catch (e) {}
      })
      .catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

;
/* ==== joy-pages.js ==== */
/* joy-pages.js — كل الأقسام + البحث + تعديل/شيل بيانات النشاط.
   قراءة واحدة لملفات البيانات، بحث محلي من غير أي طلب شبكة لكل حرف، ومفيش أي كتابة على الموقع. */
(function () {
  'use strict';

  var state = { data: null, promise: null, admin: '01006792727' };

  /* 17 قسم رئيسي فوق الـ30 قسم الحاليين. مفيش قسم بيتغير اسمه ولا نشاط بيتنقل. */
  var SECTIONS = [
    { id: 's1',  name: 'السوق التجاري',                cats: ['shops', 'market', 'mobiles', 'fashion', 'accessories', 'buysell', 'ads'] },
    { id: 's2',  name: 'العقارات',                     cats: ['propertyads', 'realestate'] },
    { id: 's3',  name: 'الوظائف وفرص العمل',            cats: [], note: 'القسم ده جديد ولسه مفيش فيه فئات. أول ما يوصل طلب وظيفة حقيقي بيتفتح.' },
    { id: 's4',  name: 'الصحة والطب',                  cats: ['health', 'pharmacy', 'labs'] },
    { id: 's5',  name: 'السيارات والمركبات',            cats: ['cars', 'industry'] },
    { id: 's6',  name: 'التعليم والتدريب',              cats: [], note: 'المدارس والحضانات مسجلة حاليًا في قسم «جهات ومؤسسات» اللي تحت.', links: [{ t: 'جهات ومؤسسات', h: '#s9' }] },
    { id: 's7',  name: 'الحرف والخدمات المهنية',        cats: ['build', 'crafts', 'personal', 'other', 'engineers', 'lawyers', 'designers'] },
    { id: 's8',  name: 'المطاعم والأطعمة',              cats: ['food'] },
    { id: 's9',  name: 'الخدمات الحكومية',              cats: ['gov', 'unions'], hotlines: true },
    { id: 's10', name: 'المواصلات والتنقل',             cats: ['transport'] },
    { id: 's11', name: 'الزراعة والثروة الحيوانية',      cats: ['agri'] },
    { id: 's12', name: 'الأسرة والمرأة والطفل',         cats: ['salon', 'hair', 'makeup', 'skincare'] },
    { id: 's13', name: 'المفقودات والمعثورات',          cats: [], note: 'قسم جديد. المفقودات بتتنشر هنا أول ما يبدأ العمل بيه، وبتتشال بعد ما ترجع لصاحبها.' },
    { id: 's14', name: 'الأماكن والخروجات',             cats: [], note: 'الأماكن والصور مسجلة حاليًا في المعرض.', links: [{ t: 'المعرض', h: 'gallery.html' }] },
    { id: 's15', name: 'الرياضة والشباب والمواهب',      cats: ['sport'] },
    { id: 's16', name: 'المناسبات',                     cats: [], note: 'قسم جديد: قاعات وتصوير وخدمات أفراح. لسه مفيش حد مسجل فيه.' },
    { id: 's17', name: 'الأخبار والإعلام',              cats: [], note: 'تاب الأخبار في الرئيسية بيجيب بوستات صفحة المنصة على فيسبوك.', links: [{ t: 'تاب الأخبار', h: 'index.html#news' }] }
  ];

  var CONSENT = 'أوافق إن منصة مباشر من أبوخليفة تنشر بيانات نشاطي اللي كتبتها (الاسم، الأرقام، العنوان، المواعيد، الصور واللوجو)، وإن أي زائر يقدر يشوفها ويتصل بيا. وأوافق إنكم تحتفظوا برسالة التسجيل دي كإثبات إني موافق. وأعرف إن ليا الحق أطلب تعديل بياناتي أو شيلها في أي وقت، وتتنفذ في مدة أقصاها 3 أيام عمل.';
  var CONSENT_REMOVE = 'أنا صاحب النشاط أو المسؤول عنه، وأطلب شيل بياناته من مباشر من أبوخليفة. أوافق إنكم تتأكدوا من الطلب بالاتصال على الرقم اللي كتبته. وأعرف إن الشيل بيتم في مدة أقصاها 3 أيام عمل.';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function digits(s) { return String(s == null ? '' : s).replace(/\D/g, ''); }
  function intl(p) { var n = digits(p); return n && n.charAt(0) === '0' ? '2' + n : n; }
  function wa(num, text) { return 'https://wa.me/' + intl(num) + (text ? '?text=' + encodeURIComponent(text) : ''); }
  /* أرقام الخدمات القصيرة (إسعاف 123، مطافئ 180…) بتتطلب زي ما هي من غير كود دولة */
  function tel(p) { var n = digits(p); if (!n) return 'tel:'; return 'tel:' + (n.length <= 5 ? n : '+2' + n); }
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A').replace(/\u0624/g, '\u0648').replace(/\u0629/g, '\u0647')
      .replace(/[^0-9a-z\u0621-\u064A]+/g, ' ').trim();
  }
  function hue(id) { var h = 0, s = String(id || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % 9; }
  function fetchJson(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  function load() {
    if (state.promise) return state.promise;
    state.promise = Promise.all([fetchJson('data/directory.json'), fetchJson('data/data.json')]).then(function (res) {
      var d = res[0] || {};
      d.categories = d.categories || []; d.entries = (d.entries || []).filter(function (e) { return !e.hidden; }); d.subs = d.subs || {}; d.hotlines = d.hotlines || [];
      var st = (res[1] && res[1].settings) || {};
      if (st.phone1) state.admin = digits(st.phone1) || state.admin;
      d.settings = st;
      state.data = d;
      return d;
    });
    return state.promise;
  }
  function catOf(d, id) { var c = (d.categories || []).filter(function (x) { return x.id === id; })[0]; return c || { id: id, name: id, icon: '' }; }
  function counts(d) { var m = {}; (d.entries || []).forEach(function (e) { m[e.cat] = (m[e.cat] || 0) + 1; }); return m; }

  /* ---------------- كل الأقسام ---------------- */
  function renderSections(d) {
    var host = $('jp-sections'), jump = $('jp-jump'), bar = $('jp-summary');
    if (!host) return;
    var n = counts(d), total = (d.entries || []).length;
    var html = '', jmp = '';
    SECTIONS.forEach(function (sec, i) {
      var cats = sec.cats.map(function (id) { return catOf(d, id); }).filter(function (c) { return c && c.name; });
      var sum = cats.reduce(function (k, c) { return k + (n[c.id] || 0); }, 0);
      jmp += '<a href="#' + sec.id + '">' + esc(sec.name) + '</a>';
      html += '<section class="jp-sec" id="' + sec.id + '">' +
        '<div class="jp-sec-h"><span class="jp-num">' + (i + 1) + '</span><h2>' + esc(sec.name) + '</h2>' +
        '<span class="jp-total">' + (sum ? sum + ' نشاط' : 'لسه فاضي') + '</span></div>';
      /* لينك القسم الرئيسي: يفتح الدليل على أقسام القسم ده بس */
      if (sec.cats.length > 1) {
        html += '<a class="jp-sec-go" href="index.html?cats=' + sec.cats.map(encodeURIComponent).join(',') +
          '&label=' + encodeURIComponent(sec.name) + '#dir">اعرض اللي في القسم ده بس ‹</a>';
      }
      if (sec.note) html += '<p class="jp-note">' + esc(sec.note) + '</p>';
      if (cats.length) {
        html += '<div class="jp-cats">';
        cats.forEach(function (c) {
          var k = n[c.id] || 0;
          html += '<div class="jp-cat' + (k ? '' : ' is-empty') + '">' +
            '<a class="jp-cat-h" href="' + (c.page ? esc(c.page) : 'index.html?cat=' + encodeURIComponent(c.id) + '#dir') + '"><span class="jp-ic"><span class="jp-em">' + esc(c.icon || '•') + '</span>' +
            '<img src="assets/img/cat/' + encodeURIComponent(c.id) + '.svg" width="26" height="26" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>' +
            '<b>' + esc(c.name) + '</b>' + (c.sub ? '<small class="jp-cat-sub">' + esc(c.sub) + '</small>' : '') + '</a>' +
            (k ? '<span class="jp-badge">' + k + (k === 1 ? ' نشاط' : ' أنشطة') + '</span>'
               : '<span class="jp-badge empty">لسه مفيش حد مسجل هنا</span><a class="jp-btn sm" href="index.html#reg">سجّل نشاطك</a>') +
            '</div>';
        });
        html += '</div>';
      } else {
        html += '<p class="jp-empty">القسم ده لسه مفيش فيه فئات. عايز تسجل فيه أو تقترحه؟ ' +
          '<a href="' + wa(state.admin, 'عايز أسجل في قسم: ' + sec.name) + '" target="_blank" rel="noopener">كلمنا على واتساب</a></p>';
      }
      if (sec.hotlines && (d.hotlines || []).length) {
        html += '<div class="jp-hot-row">' + d.hotlines.map(function (h) {
          return '<a class="jp-hot" href="' + tel(h.num) + '"><b>' + esc(h.label) + '</b><span>' + esc(h.num) + '</span></a>';
        }).join('') + '</div>';
      }
      if (sec.links) {
        html += '<p class="jp-note" style="margin-top:10px">شوف كمان: ' + sec.links.map(function (l) {
          return '<a href="' + esc(l.h) + '">' + esc(l.t) + '</a>';
        }).join(' · ') + '</p>';
      }
      html += '</section>';
    });
    host.innerHTML = html;
    if (jump) jump.innerHTML = jmp;
    if (bar) bar.innerHTML = 'المقاس: <b>' + total + '</b> نشاط مسجل في <b>' + (d.categories || []).length +
      '</b> قسم فرعي، تحت <b>' + SECTIONS.length + '</b> قسم رئيسي. كل قسم فاضي مكتوب عليه بصراحة إنه فاضي.';
  }

  /* ---------------- البحث ---------------- */
  function entryCard(d, e) {
    var c = catOf(d, e.cat);
    var ph = (e.phones || []).filter(Boolean);
    var acts = '';
    if (ph.length) acts += '<a class="jp-btn sm wa" href="' + wa(ph[0], 'السلام عليكم، جاي من مباشر من أبوخليفة') + '" target="_blank" rel="noopener">واتساب</a>';
    if (ph.length) acts += '<a class="jp-btn sm ghost" href="' + tel(ph[0]) + '">اتصل ' + esc(ph[0]) + '</a>';
    acts += '<a class="jp-btn sm ghost" href="index.html#dir">الدليل</a>';
    var line = [e.sub, e.address, e.hours].filter(Boolean).map(esc).join(' · ');
    return '<article data-id="' + esc(e.id) + '" class="jp-card jc-' + hue(String(e.id).replace(/-\d+$/, '')) + '" style="--jc:var(--j-' + ['blue', 'teal', 'orange', 'pink', 'green', 'purple', 'sky', 'red', 'gold'][hue(String(e.id).replace(/-\d+$/, ''))] + ')">' +
      '<span class="jp-tag">' + esc(e.spec || c.name) + '</span>' +
      '<h3>' + esc(e.name) + '</h3>' +
      (line ? '<p>' + line + '</p>' : '') +
      (e.about ? '<p>' + esc(String(e.about).slice(0, 140)) + (String(e.about).length > 140 ? '…' : '') + '</p>' : '') +
      '<div class="jp-acts">' + acts + '</div></article>';
  }

  function doSearch(d, q) {
    var host = $('jp-results'), info = $('jp-res-info');
    if (!host) return;
    var nq = norm(q);
    if (!nq) {
      host.innerHTML = '<p class="jp-hint">اكتب اسم نشاط أو خدمة أو رقم تليفون.<br>البحث بيسامح في الهمزات والتاء المربوطة والمدود، فـ«ابو خليفه» بتلاقي «أبوخليفة».</p>';
      if (info) info.textContent = '';
      return;
    }
    var tokens = nq.split(' ').filter(Boolean), out = [];
    (d.entries || []).forEach(function (e) {
      if (window.MB_AREA && !MB_AREA.match(e)) return;
      var hay = norm([e.name, e.sub, e.spec, e.about, e.address, e.hours, catOf(d, e.cat).name, (e.phones || []).join(' '), e.whatsapp, e.price, e.area, e.rooms].join(' '));
      if (!tokens.every(function (t) { return hay.indexOf(t) > -1; })) return;
      var nn = norm(e.name);
      out.push({ e: e, s: nn.indexOf(nq) === 0 ? 0 : (nn.indexOf(nq) > -1 ? 1 : 2) });
    });
    out.sort(function (a, b) { return a.s - b.s || String(a.e.name).localeCompare(String(b.e.name), 'ar'); });
    var areaNow = (window.MB_AREA ? MB_AREA.get() : 'all');
    var areaPre = (areaNow !== 'all' && window.MB_AREA) ? MB_AREA.label(areaNow) + ' — ' : '';
    if (info) info.textContent = out.length ? (areaPre + (out.length === 1 ? 'نتيجة واحدة' : out.length + ' نتيجة')) : '';
    host.innerHTML = out.length
      ? out.slice(0, 80).map(function (x) { return entryCard(d, x.e); }).join('')
      : '<p class="jp-hint">مفيش نشاط بالاسم ده في الدليل.<br>لو انت صاحب النشاط، <a href="index.html#reg" style="color:#ffd75e">سجّله من هنا</a> وممكن نضيفه في نفس اليوم.</p>';
  }

  /* ---------------- الفورم ---------------- */
  function fillSelect(d, sel, placeholder) {
    if (!sel) return;
    var byCat = {};
    (d.entries || []).forEach(function (e) { (byCat[e.cat] = byCat[e.cat] || []).push(e); });
    var html = '<option value="">' + placeholder + '</option>';
    (d.categories || []).forEach(function (c) {
      var list = (byCat[c.id] || []).slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
      if (!list.length) return;
      html += '<optgroup label="' + esc(c.name) + '">' + list.map(function (e) {
        return '<option value="' + esc(e.id) + '">' + esc(e.name) + '</option>';
      }).join('') + '</optgroup>';
    });
    sel.innerHTML = html;
  }
  function entryById(d, id) { return (d.entries || []).filter(function (e) { return e.id === id; })[0] || null; }

  function currentBlock(d, e) {
    if (!e) return '';
    var rows = [
      ['الاسم', e.name], ['القسم', catOf(d, e.cat).name], ['الكود', e.id],
      ['الموبايل', (e.phones || []).join(' / ')], ['واتساب', e.whatsapp],
      ['العنوان', e.address], ['المواعيد', e.hours], ['نبذة', e.about]
    ].filter(function (r) { return r[1]; });
    return '<div class="jp-now">البيانات الحالية:<br>' + rows.map(function (r) {
      return '<b>' + esc(r[0]) + ':</b> ' + esc(r[1]);
    }).join('<br>') + '</div>';
  }

  function showPreview(msg) {
    var prev = $('jp-preview'), st = $('jp-status');
    if (prev) { prev.textContent = msg; prev.classList.add('on'); }
    if (st) st.textContent = '';
    return msg;
  }

  function bindEdit(d) {
    var form = $('jp-edit-form'); if (!form) return;
    var sel = $('jp-shop'), now = $('jp-now');
    fillSelect(d, sel, 'اختار النشاط بتاعك من القائمة');
    sel.addEventListener('change', function () {
      var e = entryById(d, sel.value);
      if (now) now.innerHTML = currentBlock(d, e);
      if (e) {
        var f = form.elements;
        if (f['phone1'] && !f['phone1'].value) f['phone1'].placeholder = (e.phones || [])[0] ? 'الحالي: ' + e.phones[0] : 'اكتب الرقم الجديد';
        if (f['hours'] && !f['hours'].value) f['hours'].placeholder = e.hours ? 'الحالي: ' + e.hours : 'مثال: من 9 ص لـ 10 م';
      }
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var err = $('jp-err'); if (err) err.textContent = '';
      var e = entryById(d, sel.value);
      if (!e) { if (err) err.textContent = 'اختار النشاط الأول من القائمة.'; return; }
      var f = form.elements, map = [
        ['name', 'الاسم'], ['phone1', 'الموبايل'], ['phone2', 'رقم تاني'], ['whatsapp', 'واتساب'],
        ['address', 'العنوان'], ['hours', 'المواعيد'], ['about', 'نبذة'], ['notes', 'ملاحظات']
      ], changes = [];
      map.forEach(function (m) {
        var v = f[m[0]] ? String(f[m[0]].value || '').trim() : '';
        if (v) changes.push(m[1] + ': ' + v);
      });
      if (!changes.length) { if (err) err.textContent = 'اكتب حاجة واحدة على الأقل محتاج تعدّلها.'; return; }
      if (!f['ok'] || !f['ok'].checked) { if (err) err.textContent = 'لازم توافق على الجملة تحت قبل ما تبعت.'; return; }
      var msg = ['طلب تعديل بيانات نشاط في مباشر من أبوخليفة', '',
        'النشاط: ' + e.name, 'الكود: ' + e.id, 'القسم: ' + catOf(d, e.cat).name, '',
        'التعديلات المطلوبة:', changes.map(function (c) { return '- ' + c; }).join('\n'),
        '', CONSENT].join('\n');
      showPreview(msg);
      var link = $('jp-send');
      if (link) { link.href = wa(state.admin, msg); link.hidden = false; }
      var prev = $('jp-preview'); if (prev) prev.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    var copy = $('jp-copy');
    if (copy) copy.addEventListener('click', function () {
      var t = ($('jp-preview') || {}).textContent || '';
      if (!t) return;
      var done = function () { var s = $('jp-status'); if (s) s.textContent = 'اتنسخت. الصقها في أي مكان تحبه.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done).catch(done);
      else done();
    });
  }

  function bindRemove(d) {
    var form = $('jp-remove-form'); if (!form) return;
    var sel = $('jp-shop'), now = $('jp-now');
    fillSelect(d, sel, 'اختار النشاط من القائمة (أو اكتب اسمه تحت لو مش موجود)');
    sel.addEventListener('change', function () {
      var e = entryById(d, sel.value);
      if (now) now.innerHTML = currentBlock(d, e);
      var f = form.elements;
      if (e && f['phone'] && !f['phone'].value && (e.phones || [])[0]) f['phone'].value = e.phones[0];
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var err = $('jp-err'); if (err) err.textContent = '';
      var f = form.elements, e = entryById(d, sel.value);
      var name = e ? e.name : String((f['name'] && f['name'].value) || '').trim();
      if (!name) { if (err) err.textContent = 'اختار النشاط من القائمة أو اكتب اسمه.'; return; }
      var phone = digits(f['phone'] && f['phone'].value);
      if (phone.length < 8) { if (err) err.textContent = 'اكتب رقم الموبايل اللي نقدر نتأكد منه.'; return; }
      if (!f['ok'] || !f['ok'].checked) { if (err) err.textContent = 'لازم توافق على الجملة تحت قبل ما تبعت.'; return; }
      var reason = f['reason'] ? f['reason'].value : '';
      var notes = String((f['notes'] && f['notes'].value) || '').trim();
      var msg = ['طلب شيل بيانات من مباشر من أبوخليفة', '',
        'النشاط: ' + name,
        (e ? 'الكود: ' + e.id + '\nالقسم: ' + catOf(d, e.cat).name : 'الكود: مش في الدليل'),
        'السبب: ' + reason];
      if (notes) msg.push('ملاحظات: ' + notes);
      msg.push('رقم أأكد منه الطلب: ' + phone, '', CONSENT_REMOVE);
      msg = msg.join('\n');
      showPreview(msg);
      var link = $('jp-send');
      if (link) { link.href = wa(state.admin, msg); link.hidden = false; }
      var prev = $('jp-preview'); if (prev) prev.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    var copy = $('jp-copy');
    if (copy) copy.addEventListener('click', function () {
      var t = ($('jp-preview') || {}).textContent || '';
      if (!t) return;
      var done = function () { var s = $('jp-status'); if (s) s.textContent = 'اتنسخت. الصقها في أي مكان تحبه.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done).catch(done);
      else done();
    });
  }

  function bindSearch(d) {
    var input = $('jp-q'); if (!input) return;
    var t = null;
    var run = function () { doSearch(d, input.value); };
    input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 110); });
    input.addEventListener('search', run);
    var params = new URLSearchParams(location.search);
    var q = params.get('q');
    if (q) { input.value = q; }
    doSearch(d, input.value);
    input.focus({ preventScroll: true });
  }

  function start() {
    var want = $('jp-sections') || $('jp-q') || $('jp-edit-form') || $('jp-remove-form');
    if (!want) return;
    load().then(function (d) {
      if ($('jp-sections')) renderSections(d);
      if ($('jp-q')) bindSearch(d);
      if ($('jp-edit-form')) bindEdit(d);
      if ($('jp-remove-form')) bindRemove(d);
    }).catch(function () {
      var host = $('jp-sections') || $('jp-results');
      if (host) host.innerHTML = '<p class="jp-hint">مش قادرين نجيب البيانات دلوقتي. جرّب تحدّث الصفحة، أو <a href="index.html" style="color:#ffd75e">ارجع للرئيسية</a>.</p>';
    });
  }

  document.addEventListener('mb:area', function () {
    var q = document.getElementById('jp-q');
    if (q) q.dispatchEvent(new Event('input', { bubbles: true }));
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

;
/* ==== share.js ==== */
/* share.js — زرار مشاركة + صف أيقونات تواصل (واتساب / فيسبوك / تليجرام / نسخ الرابط)
   على كل خبر وكل كارت نشاط وكل إعلان، وعلى صفحة كل خبر.
   ملف إضافي بالكامل: بيضيف زراير بس، ومابيشيلش ولا بيغيّر أي عنصر أو محتوى موجود.
   على الموبايل: لو المتصفح بيدعم Web Share API بنستخدم مشاركة الموبايل الأصلية الأول. */
(function () {
  'use strict';
  var doc = document;
  var PATH = location.pathname;
  var ROOT = location.origin + PATH.replace(/[^\/]*$/, '');
  var PAGE = location.origin + PATH;
  var SITE = 'مباشر من أبوخليفة';

  var IC = {
    share: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="18" cy="5" r="2.7"/><circle cx="6" cy="12" r="2.7"/><circle cx="18" cy="19" r="2.7"/></g><path d="M8.4 10.7 15.6 6.4M8.4 13.3l7.2 4.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    wa: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.7.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41"/></svg>',
    fb: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path fill="currentColor" d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.52 1.5-3.92 3.78-3.92 1.1 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.87h2.78l-.44 2.9h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94z"/></svg>',
    tg: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path fill="currentColor" d="M9.04 15.31l-.38 5.36c.54 0 .78-.23 1.06-.5l2.55-2.44 5.28 3.87c.97.53 1.66.25 1.92-.9L21.9 4.2c.31-1.43-.52-1.99-1.46-1.64L2.4 9.6c-1.4.54-1.38 1.32-.24 1.67l4.6 1.43L17.4 6.4c.5-.33.96-.15.58.18L9.04 15.3z"/></svg>',
    link: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10.2 13.3a4.6 4.6 0 0 0 6.5 0l1.9-1.9a4.6 4.6 0 0 0-6.5-6.5l-1.1 1.1"/><path d="M13.8 10.7a4.6 4.6 0 0 0-6.5 0l-1.9 1.9a4.6 4.6 0 0 0 6.5 6.5l1.1-1.1"/></g></svg>',
    ok: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M20 6 9 17l-5-5"/></svg>'
  };

  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function txt(el) { return el ? clean(el.textContent) : ''; }
  function native() { return typeof navigator !== 'undefined' && typeof navigator.share === 'function'; }
  function entryUrl(id) { return ROOT + '?shop=' + encodeURIComponent(id) + '#dir'; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function slug(s) {
    var h = 0, i, t = clean(s);
    for (i = 0; i < t.length; i++) { h = (h * 31 + t.charCodeAt(i)) | 0; }
    return 'p' + (h >>> 0).toString(36);
  }
  function absUrl(raw) {
    if (!raw || /^#/.test(raw)) return '';
    try { return new URL(raw, location.href).href; } catch (e) { return ''; }
  }
  function isLocal(u) { return /^https?:/i.test(u) && u.indexOf(location.origin) === 0; }

  /* ---------------- نسخ الرابط + رسالة قصيرة ---------------- */
  var toastEl = null, toastT = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = doc.createElement('div');
      toastEl.className = 'shr-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      doc.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { if (toastEl) toastEl.classList.remove('on'); }, 2200);
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = doc.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy') ? res() : rej(new Error('copy')); } catch (err) { rej(err); } finally { doc.body.removeChild(ta); }
    });
  }

  /* ---------------- القائمة البديلة (لما مشاركة الموبايل مش متاحة) ---------------- */
  var menu = null, back = null;
  function closeMenu() {
    if (menu) { menu.remove(); menu = null; }
    if (back) { back.remove(); back = null; }
    doc.removeEventListener('keydown', onKey, true);
  }
  function onKey(e) { if (e.key === 'Escape') closeMenu(); }

  function openMenu(data) {
    closeMenu();
    var enc = encodeURIComponent;
    var text = clean(data.text || data.title || '');
    var wa = 'https://wa.me/?text=' + enc((text ? text + '\n' : '') + data.url);
    var fb = 'https://www.facebook.com/sharer/sharer.php?u=' + enc(data.url);
    var tg = 'https://t.me/share/url?url=' + enc(data.url) + (text ? '&text=' + enc(text) : '');
    back = doc.createElement('div');
    back.className = 'shr-back';
    back.addEventListener('click', closeMenu);
    menu = doc.createElement('div');
    menu.className = 'shr-menu';
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-modal', 'true');
    menu.setAttribute('aria-label', 'مشاركة');
    menu.innerHTML =
      '<div class="shr-mh"><b>شارك</b><button type="button" class="shr-x" aria-label="إغلاق">✕</button></div>' +
      '<a class="shr-mi shr-wa" href="' + esc(wa) + '" target="_blank" rel="noopener nofollow">واتساب</a>' +
      '<a class="shr-mi shr-fb" href="' + esc(fb) + '" target="_blank" rel="noopener nofollow">فيسبوك</a>' +
      '<a class="shr-mi shr-tg" href="' + esc(tg) + '" target="_blank" rel="noopener nofollow">تليجرام</a>' +
      '<button type="button" class="shr-mi shr-cp">نسخ الرابط</button>' +
      '<div class="shr-url" dir="ltr">' + esc(data.url) + '</div>';
    doc.body.appendChild(back);
    doc.body.appendChild(menu);
    menu.querySelector('.shr-x').addEventListener('click', closeMenu);
    menu.querySelector('.shr-wa').addEventListener('click', function () { setTimeout(closeMenu, 500); });
    menu.querySelector('.shr-fb').addEventListener('click', function () { setTimeout(closeMenu, 500); });
    menu.querySelector('.shr-tg').addEventListener('click', function () { setTimeout(closeMenu, 500); });
    var cp = menu.querySelector('.shr-cp');
    cp.addEventListener('click', function () {
      copy(data.url).then(function () {
        cp.textContent = 'اتنسخ ✓';
        cp.classList.add('on');
        toast('اتنسخ الرابط ✓');
        setTimeout(function () { if (cp) { cp.textContent = 'نسخ الرابط'; cp.classList.remove('on'); } }, 1800);
      }).catch(function () { cp.textContent = 'مقدرتش أنسخ — علّم على الرابط وانسخه'; });
    });
    doc.addEventListener('keydown', onKey, true);
    var first = menu.querySelector('.shr-mi');
    if (first && first.focus) first.focus();
  }

  function share(data) {
    if (native()) {
      try {
        var p = navigator.share({ title: data.title || '', text: data.text || '', url: data.url });
        if (p && p.catch) p.catch(function () {});
      } catch (e) { openMenu(data); }
      return;
    }
    openMenu(data);
  }

  /* ---------------- صف أيقونات التواصل ---------------- */
  function rowFor(d) {
    var el = doc.createElement('div');
    el.className = 'shr-row';
    el.setAttribute('data-shr', '1');
    var enc = encodeURIComponent;
    var text = clean(d.text || d.title || '');
    var wa = 'https://wa.me/?text=' + enc((text ? text + '\n' : '') + d.url);
    var fb = 'https://www.facebook.com/sharer/sharer.php?u=' + enc(d.url);
    var tg = 'https://t.me/share/url?url=' + enc(d.url) + (text ? '&text=' + enc(text) : '');
    el.innerHTML =
      (native() ? '<button type="button" class="shr-i shr-i-nat" data-shr-native aria-label="مشاركة من الموبايل" title="مشاركة">' + IC.share + '</button>' : '') +
      '<a class="shr-i shr-i-wa" href="' + esc(wa) + '" target="_blank" rel="noopener nofollow" aria-label="مشاركة على واتساب" title="واتساب">' + IC.wa + '</a>' +
      '<a class="shr-i shr-i-fb" href="' + esc(fb) + '" target="_blank" rel="noopener nofollow" aria-label="مشاركة على فيسبوك" title="فيسبوك">' + IC.fb + '</a>' +
      '<a class="shr-i shr-i-tg" href="' + esc(tg) + '" target="_blank" rel="noopener nofollow" aria-label="مشاركة على تليجرام" title="تليجرام">' + IC.tg + '</a>' +
      '<button type="button" class="shr-i shr-i-cp" data-shr-copy aria-label="نسخ الرابط" title="نسخ الرابط">' + IC.link + '</button>';
    el.addEventListener('click', function (ev) { ev.stopPropagation(); });
    var nat = el.querySelector('[data-shr-native]');
    if (nat) nat.addEventListener('click', function (ev) { ev.preventDefault(); share(d); });
    var cp = el.querySelector('[data-shr-copy]');
    cp.addEventListener('click', function (ev) {
      ev.preventDefault();
      copy(d.url).then(function () {
        cp.classList.add('on');
        cp.innerHTML = IC.ok;
        toast('اتنسخ الرابط ✓');
        setTimeout(function () { cp.classList.remove('on'); cp.innerHTML = IC.link; }, 2000);
      }).catch(function () { toast('مقدرتش أنسخ — علّم على الرابط وانسخه'); });
    });
    return el;
  }

  /* ---------------- زرار المشاركة المختصر ---------------- */
  function makeBtn(data, label) {
    var b = doc.createElement('span');
    b.className = 'shr-btn' + (label ? ' shr-inline' : '');
    b.setAttribute('role', 'button');
    b.setAttribute('tabindex', '0');
    b.setAttribute('title', 'مشاركة');
    b.setAttribute('aria-label', label ? label : 'مشاركة');
    b.innerHTML = IC.share + (label ? '<span>' + label + '</span>' : '');
    b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); share(data); });
    b.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') { ev.preventDefault(); ev.stopPropagation(); share(data); }
    });
    return b;
  }

  function entryData(el) {
    var id = el.getAttribute('data-id') || '';
    if (!id) {
      var a = (el.matches && el.matches('a[href*="shop="]')) ? el : el.querySelector('a[href*="shop="]');
      if (a) { var m = /[?&]shop=([\w\-]+)/.exec(a.getAttribute('href') || ''); if (m) id = m[1]; }
    }
    if (!id) return null;
    var name = txt(el.querySelector('h3')) || txt(el.querySelector('b')) || txt(el.querySelector('.e-title h3'));
    if (!name) return null;
    return { title: name, text: name + ' — من دليل مباشر من أبوخليفة', url: entryUrl(id) };
  }

  /* بيانات خبر: رابط صفحة الخبر نفسه لو موجودة، وإلا لينك المنصة اللي بيفتح الخبر جوه تبويب الأخبار */
  function newsData(el) {
    var id = el.getAttribute('data-nid') || '';
    var a = (el.tagName === 'A') ? el : el.querySelector('a[href]');
    var abs = a ? absUrl(a.getAttribute('href')) : '';
    var title = txt(el.querySelector('h3')) || txt(el.querySelector('h4')) || txt(el.querySelector('.nf-title')) || '';
    if (!title) return null;
    var url = isLocal(abs) ? abs : (id ? ROOT + '?n=' + encodeURIComponent(id) + '#news' : PAGE + '#news');
    return { title: title, text: title + ' — ' + SITE, url: url };
  }

  /* لف كارت لينك (a) في حاوية عشان صف الأيقونات ييجي تحته من غير لينكات جوه لينكات */
  function wrapCard(a, d) {
    if (!a || !a.parentNode || a.getAttribute('data-shr-wrapped')) return;
    var w = doc.createElement('div');
    w.className = 'shr-wrap';
    a.parentNode.insertBefore(w, a);
    w.appendChild(a);
    a.setAttribute('data-shr-wrapped', '1');
    w.appendChild(rowFor(d));
  }

  /* ---------------- التركيب ---------------- */
  function decorate() {
    var i, el, d, b, more, row;

    /* كروت الأنشطة في تبويب الأقسام */
    var entries = doc.querySelectorAll('#dir-list .entry[data-id]');
    for (i = 0; i < entries.length; i++) {
      el = entries[i];
      d = entryData(el);
      if (!d) continue;
      if (!el.querySelector('.shr-btn')) {
        b = makeBtn(d, 'مشاركة');
        more = el.querySelector('.more');
        if (more) more.insertAdjacentElement('afterend', b); else el.appendChild(b);
      }
      if (!el.querySelector('.shr-row')) el.appendChild(rowFor(d));
    }

    /* كروت الأنشطة في الرئيسية */
    var cards = doc.querySelectorAll('a.h2-card[href*="shop="]');
    for (i = 0; i < cards.length; i++) {
      el = cards[i];
      if (el.querySelector('.shr-btn')) continue;
      d = entryData(el);
      if (!d) continue;
      el.appendChild(makeBtn(d));
    }

    /* كروت الأخبار الحقيقية في تبويب الأخبار والرئيسية (من data/news.json) */
    var pns = doc.querySelectorAll('.pn-row, .pn-hero');
    for (i = 0; i < pns.length; i++) {
      el = pns[i];
      if (el.getAttribute('data-shr-wrapped')) continue;
      d = newsData(el);
      if (!d) continue;
      wrapCard(el, d);
    }

    /* كروت الأخبار في بلوك «الأخبار» */
    var nfs = doc.querySelectorAll('.nf-card');
    for (i = 0; i < nfs.length; i++) {
      el = nfs[i];
      if (el.querySelector('.shr-row')) continue;
      d = newsData(el);
      if (!d) continue;
      el.appendChild(rowFor(d));
    }

    /* كارت الخبر الكبير (أحدث بوست من المنصة) */
    var bigs = doc.querySelectorAll('.news-big');
    for (i = 0; i < bigs.length; i++) {
      el = bigs[i];
      if (el.querySelector('.shr-row')) continue;
      var bt = txt(el.querySelector('h3'));
      if (!bt) continue;
      d = { title: bt, text: bt + ' — ' + SITE, url: PAGE + '#news' };
      if (!el.querySelector('.shr-btn')) el.appendChild(makeBtn(d, 'مشاركة'));
      el.appendChild(rowFor(d));
    }

    /* بوستات المنصة القديمة في تبويب الأخبار */
    var posts = doc.querySelectorAll('#posts .post');
    for (i = 0; i < posts.length; i++) {
      el = posts[i];
      if (el.querySelector('.shr-row')) continue;
      var t = txt(el.querySelector('h3'));
      if (!t) continue;
      if (!el.id) el.id = 'post-' + slug(t);
      d = { title: t, text: t + ' — ' + SITE, url: PAGE + '#' + el.id };
      if (!el.querySelector('.shr-btn')) el.appendChild(makeBtn(d, 'مشاركة'));
      el.appendChild(rowFor(d));
    }

    /* بنود الأخبار في الرئيسية (بتفتح تبويب الأخبار) */
    var nits = doc.querySelectorAll('button.h2-nitem');
    for (i = 0; i < nits.length; i++) {
      el = nits[i];
      if (el.querySelector('.shr-btn')) continue;
      var h = txt(el.querySelector('b'));
      if (!h) continue;
      el.appendChild(makeBtn({ title: h, text: h + ' — ' + SITE, url: PAGE + '#news' }));
    }

    /* كروت نتائج البحث */
    var jp = doc.querySelectorAll('article.jp-card[data-id]');
    for (i = 0; i < jp.length; i++) {
      el = jp[i];
      if (el.querySelector('.shr-row')) continue;
      d = entryData(el);
      if (!d) continue;
      row = rowFor(d);
      var acts = el.querySelector('.jp-acts');
      if (acts) acts.appendChild(row); else el.appendChild(row);
    }

    /* الإعلانات في مساحة الإعلانات */
    var ads = doc.querySelectorAll('#ads .ad');
    for (i = 0; i < ads.length; i++) {
      el = ads[i];
      if (el.querySelector('.shr-row')) continue;
      var at = txt(el.querySelector('h3'));
      if (!at) continue;
      var link = el.querySelector('.ad-body a[href]');
      var lu = link ? absUrl(link.getAttribute('href')) : '';
      d = { title: at, text: at + ' — ' + SITE, url: isLocal(lu) ? lu : (lu || PAGE + '#ads-space-card') };
      var body = el.querySelector('.ad-body') || el;
      body.appendChild(rowFor(d));
    }
  }

  /* صفحة الخبر: صف الأيقونات مكتوب جوه الصفحة نفسها، هنا بنوصّله بس */
  function wireStatic() {
    var rows = doc.querySelectorAll('.shr-row[data-shr-url]');
    for (var i = 0; i < rows.length; i++) {
      var el = rows[i];
      if (el.getAttribute('data-shr-wired')) continue;
      el.setAttribute('data-shr-wired', '1');
      var url = el.getAttribute('data-shr-url') || PAGE;
      var title = el.getAttribute('data-shr-title') || clean(doc.title);
      var d = { title: title, text: title, url: url };
      var cp = el.querySelector('[data-shr-copy]');
      if (cp) {
        (function (btn, data) {
          btn.addEventListener('click', function (ev) {
            ev.preventDefault();
            copy(data.url).then(function () {
              btn.classList.add('on');
              btn.innerHTML = IC.ok;
              toast('اتنسخ الرابط ✓');
              setTimeout(function () { btn.classList.remove('on'); btn.innerHTML = IC.link; }, 2000);
            }).catch(function () { toast('مقدرتش أنسخ — علّم على الرابط وانسخه'); });
          });
        })(cp, d);
      }
      if (native() && !el.querySelector('[data-shr-native]')) {
        var nat = doc.createElement('button');
        nat.type = 'button';
        nat.className = 'shr-i shr-i-nat';
        nat.setAttribute('data-shr-native', '');
        nat.setAttribute('aria-label', 'مشاركة من الموبايل');
        nat.setAttribute('title', 'مشاركة');
        nat.innerHTML = IC.share;
        nat.addEventListener('click', function (ev) { ev.preventDefault(); share(d); });
        el.insertBefore(nat, el.firstChild);
      }
    }
  }

  /* زرار مشاركة التطبيق نفسه — تالت زرار في صف الزراير جنب «حمّل التطبيق» و«جروب القرية» */
  function mountApp() {
    if (doc.getElementById('shr-app')) return;
    var b = doc.createElement('button');
    b.type = 'button';
    b.id = 'shr-app';
    b.className = 'shr-app';
    b.innerHTML = IC.share + '<span>شارك التطبيق</span>';
    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      share({
        title: 'مباشر من أبوخليفة',
        text: 'دليلك الشامل لمركز القنطرة غرب وضواحيها — كل اللي بتدور عليه في منطقتك.. بين إيديك!',
        url: ROOT
      });
    });
    var row = doc.getElementById('hdr-ic-row');
    if (row) {
      b.className = 'hdr-ic hdr-ic-shr';
      b.setAttribute('aria-label', 'شارك التطبيق');
      b.setAttribute('title', 'شارك التطبيق');
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5 15.4 17.4"/><path d="M15.4 6.6 8.6 10.5"/></svg><small>شارك التطبيق</small>';
      row.appendChild(b);
      return;
    }
    /* احتياط: لو الصف مش موجود، الزرار يرجع تحت خانة البحث زي الأول */
    var form = doc.getElementById('hero-search');
    if (!form || !form.parentNode) return;
    form.parentNode.insertBefore(b, form.nextSibling);
  }

  /* لينك مشاركة لخبر: يفتح تبويب الأخبار ويودّي على الخبر نفسه */
  function flash(el) {
    if (!el) return;
    try { el.scrollIntoView({ block: 'center' }); } catch (e) { el.scrollIntoView(); }
    el.classList.add('shr-flash');
    setTimeout(function () { el.classList.remove('shr-flash'); }, 2400);
  }

  function openFromHash() {
    var h = (location.hash || '').replace('#', '');
    if (h.indexOf('post-') !== 0) return;
    var tries = 0;
    (function tick() {
      var el = doc.getElementById(h);
      if (!el) { if (++tries < 30) setTimeout(tick, 150); return; }
      if (window.MB && window.MB.goTab) window.MB.goTab('tab-news');
      setTimeout(function () { flash(doc.getElementById(h)); }, 300);
    })();
  }

  /* لينك خبر جوه المنصة: ?n=<id>#news */
  function openFromParam() {
    var m = /[?&]n=([^&#]+)/.exec(location.search || '');
    if (!m) return;
    var id = decodeURIComponent(m[1]);
    var tries = 0;
    (function tick() {
      var list = doc.querySelectorAll('[data-nid]');
      var hit = null;
      for (var i = 0; i < list.length; i++) { if (list[i].getAttribute('data-nid') === id) { hit = list[i]; break; } }
      if (!hit) { if (++tries < 40) setTimeout(tick, 200); return; }
      if (window.MB && window.MB.goTab) window.MB.goTab('tab-news');
      setTimeout(function () { flash(hit); }, 350);
    })();
  }

  function start() {
    mountApp();
    wireStatic();
    decorate();
    openFromHash();
    openFromParam();
    var timer = null;
    var mo = new MutationObserver(function () {
      if (timer) return;
      timer = setTimeout(function () { timer = null; decorate(); }, 140);
    });
    mo.observe(doc.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', openFromHash);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
  else start();
})();

;
