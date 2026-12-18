/* bundle js: 13 files, generated 2026-12-16 */
/* ==== counter.js ==== */
/* عداد زوار مباشر من أبوخليفة — خدمة مجانية بدون تسجيل ولا حساب (abacus.jasoncameron.dev)
   بيعد الزيارة مرة واحدة في الجلسة، ولو الخدمة مش متاحة بيعرض آخر رقم معروف عند الزائر
   بدل ما يبان مكسور. لو مفيش أي رقم، العداد بيفضل مخفي. */
(function () {
  var NS = 'mubashir-abukhalifa';
  var KEY = 'visits';
  var BASE = 'https://abacus.jasoncameron.dev';

  function digits(n) {
    var ar = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(n).replace(/[0-9]/g, function (d) { return ar[+d]; });
  }

  function paint(n) {
    var el = document.getElementById('visit-count');
    var box = document.getElementById('visit-box');
    if (!el || !box || !isFinite(n) || n < 0) return;
    el.textContent = digits(n);
    box.classList.add('on');
    try { localStorage.setItem('mb_visit_last', String(n)); } catch (e) {}
  }

  function start() {
    if (!document.getElementById('visit-count')) return;
    var counted = false;
    try { counted = sessionStorage.getItem('mb_visit_counted') === '1'; } catch (e) {}
    var url = BASE + (counted ? '/get/' : '/hit/') + NS + '/' + KEY;
    fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('bad')); })
      .then(function (d) {
        var n = Number(d && d.value);
        if (!isFinite(n) || n < 0) throw new Error('bad');
        try { sessionStorage.setItem('mb_visit_counted', '1'); } catch (e) {}
        paint(n);
      })
      .catch(function () {
        var last = '';
        try { last = localStorage.getItem('mb_visit_last') || ''; } catch (e) {}
        if (last !== '' && isFinite(Number(last))) paint(Number(last));
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

;
/* ==== people.js ==== */
/* عداد الأشخاص في مباشر من أبوخليفة — غير عداد الزيارات اللي في counter.js
   الفرق: عداد الزيارات بيعد كل جلسة، وده بيعد الشخص مرة واحدة بس على كل جهاز/متصفح،
   عشان يبان عدد الأشخاص الحقيقيين اللي دخلوا المنصة فعلًا.
   نفس الخدمة المجانية (abacus) بدون تسجيل ولا حساب ولا حاجة من صاحب الموقع.
   لو الخدمة مش متاحة، بيظهر آخر رقم معروف عند الزائر بدل ما يبان مكسور، ولو مفيش رقم خالص بيتخفي. */
(function () {
  var NS = 'mubashir-abukhalifa';
  var KEY = 'people';
  var BASE = 'https://abacus.jasoncameron.dev';
  var ID = 'mb_person_id';
  var LAST = 'mb_people_last';

  function digits(n) {
    var ar = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(n).replace(/[0-9]/g, function (d) { return ar[+d]; });
  }

  function paint(n) {
    var el = document.getElementById('people-count');
    var box = document.getElementById('people-box');
    if (!el || !box || !isFinite(n) || n < 0) return;
    el.textContent = digits(n);
    box.classList.add('on');
    var hint = document.getElementById('visit-hint');
    if (hint) hint.style.display = 'block';
    try { localStorage.setItem(LAST, String(n)); } catch (e) {}
  }

  /* مكان نحفظ فيه بصمة الجهاز. لو المتصفح مش بيسمح (تصفح متخفي)، بنقرأ الرقم بس
     من غير ما نزوّد العداد — أحسن ما نعد الشخص مرتين. */
  function store() {
    try { localStorage.setItem('mb_probe', '1'); localStorage.removeItem('mb_probe'); return localStorage; } catch (e) {}
    try { sessionStorage.setItem('mb_probe', '1'); sessionStorage.removeItem('mb_probe'); return sessionStorage; } catch (e) {}
    return null;
  }

  function uid() {
    var s = '';
    try { s = String(Date.now().toString(36)); } catch (e) {}
    return 'p' + s + Math.random().toString(36).slice(2, 10);
  }

  function start() {
    if (!document.getElementById('people-count')) return;
    var st = store();
    var seen = '';
    try { seen = st ? (st.getItem(ID) || '') : ''; } catch (e) {}
    var url = BASE + (st && !seen ? '/hit/' : '/get/') + NS + '/' + KEY;
    fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('bad')); })
      .then(function (d) {
        var n = Number(d && d.value);
        if (!isFinite(n) || n < 0) throw new Error('bad');
        if (st && !seen) { try { st.setItem(ID, uid()); } catch (e) {} }
        paint(n);
      })
      .catch(function () {
        var last = '';
        try { last = localStorage.getItem(LAST) || ''; } catch (e) {}
        if (last !== '' && isFinite(Number(last))) paint(Number(last));
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

;
/* ==== joy.js ==== */
/* joy.js — بيلوّن أقسام الرئيسية ويعمل شريط اختصارات من نفس الأقسام (من غير بيانات جديدة) */
(function () {
  'use strict';
  var grid = document.getElementById('cat-grid');
  if (!grid) return;
  var N = 9, row = null, PH = null, phLoading = false;
  var BASE = 'assets/img/cat-photo/';

  function hue(id) { var h = 0, s = String(id || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % N; }
  function strip(el) { for (var i = 0; i < N; i++) el.classList.remove('jc-' + i); }


  /* صور الأقسام: من manifest.json بالـid. القسم اللي مالوش صورة بيفضل بالبطاقة الملونة */
  function loadPhotos(cb) {
    if (PH) return cb(); if (phLoading) return; phLoading = true;
    fetch(BASE + 'manifest.json').then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { PH = (j && j.photos) || {}; cb(); }).catch(function () { PH = {}; });
  }
  function phHtml(id, big) {
    var p = PH && PH[id]; if (!p) return '';
    return '<span class="ph' + (big ? ' ph-big' : '') + '"><img data-lz="' + p.file + '" width="' + p.w + '" height="' + p.h + '" alt="" decoding="async" onerror="var t=this.closest(\'.has-ph\');if(t)t.classList.remove(\'has-ph\');this.parentNode.remove()"></span>';
  }
  /* صور الأقسام بتتحمّل لما تقرب من الشاشة، مش كلها مع فتح الصفحة */
  var io = null;
  function lazyImg(im) {
    var src = im.getAttribute('data-lz');
    if (!src) return;
    if (!('IntersectionObserver' in window)) { im.src = src; im.removeAttribute('data-lz'); return; }
    if (!io) io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, s2 = el.getAttribute('data-lz');
        if (s2) { el.src = s2; el.removeAttribute('data-lz'); }
        io.unobserve(el);
      });
    }, { rootMargin: '300px 0px' });
    io.observe(im);
  }
  function applyPhotos(tiles) {
    tiles.forEach(function (t) {
      if (t.classList.contains('has-ph')) return;
      var h = phHtml(t.dataset.cat, t.classList.contains('big'));
      if (!h) return;
      t.classList.add('has-ph');
      t.insertAdjacentHTML('afterbegin', h);
      var im = t.querySelector('.ph img[data-lz]');
      if (im) lazyImg(im);
    });
  }

  function build() {
    var tiles = grid.querySelectorAll('.cat-tile[data-cat]');
    if (!tiles.length) return;
    tiles.forEach(function (t) { strip(t); t.classList.add('jc-' + hue(t.dataset.cat)); });
    if (!PH) { loadPhotos(function () { build(); }); } else { applyPhotos(tiles); }
    var card = grid.closest('.card');
    if (!card) return;
    /* شيلنا بلوك «اختصارات سريعة» اللي كان تحت الكارد: كان تكرار لنفس الأقسام اللي في #cat-grid،
       والاختصارات بقت في بلوك الرئيسية الجديدة فوق البحث. الأقسام كلها زي ما هي في #cat-grid. */
  }

  var busy = false;
  var mo = new MutationObserver(function () {
    if (busy) return; busy = true;
    setTimeout(function () { try { build(); } catch (e) {} busy = false; }, 30);
  });
  mo.observe(grid, { childList: true });
  build();

  /* كروت الدليل: لون ثابت لكل نشاط حسب نوع الـid */
  var list = document.getElementById('dir-list');
  function paint() {
    if (!list) return;
    list.querySelectorAll('.entry[data-id]').forEach(function (e) {
      if (e.className.indexOf('jc-') > -1) return;
      e.classList.add('jc-' + hue(String(e.dataset.id).replace(/-\d+$/, '')));
    });
  }
  if (list) { new MutationObserver(function () { setTimeout(paint, 20); }).observe(list, { childList: true }); paint(); }
})();

;
/* ==== news-feed.js ==== */
/* news-feed.js — عرض الأخبار المنشورة من data/news.json
   كل خبر بيظهر بلوجو «مباشر من أبوخليفة» + التوقيع + اسم المصدر الأصلي ولينكه.
   إضافة بس: مش بيلمس أي حاجة موجودة. الاستخدام: <div id="news-feed"></div> + السكربت. */
(function () {
  var LOGO = 'assets/img/brand/logo-transparent-256.webp';
  var BOX = document.getElementById('news-feed');
  if (!BOX) return;
  var LIMIT = parseInt(BOX.getAttribute('data-limit') || '12', 10);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function when(iso) {
    try {
      var d = new Date(iso), now = new Date(), mins = Math.round((now - d) / 60000);
      if (mins < 1) return 'الآن';
      if (mins < 60) return 'قبل ' + mins + ' دقيقة';
      if (mins < 1440) return 'قبل ' + Math.round(mins / 60) + ' ساعة';
      return d.toLocaleDateString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long' });
    } catch (e) { return ''; }
  }

  function card(n) {
    var badge = n.source_tier === 'official_page' || n.badge === 'official'
      ? '<span class="nf-b nf-off">من الصفحة الرسمية</span>'
      : (n.badge === 'confirmed_multi'
        ? '<span class="nf-b nf-ok">مؤكد من أكثر من مصدر</span>'
        : '<span class="nf-b">مصدر معتمد</span>');
    var img = n.image ? '<img class="nf-img" src="' + esc(n.image) + '" alt="" loading="lazy">' : '';
    var src = n.url
      ? '<a class="nf-src" href="' + esc(n.url) + '" target="_blank" rel="noopener nofollow">المصدر: ' + esc(n.source_name) + '</a>'
      : '<span class="nf-src">المصدر: ' + esc(n.source_name) + '</span>';
    var others = (n.also_reported_by || []).length
      ? '<div class="nf-others">نُقل كذلك عن: ' + n.also_reported_by.map(function (o) { return esc(o.source_name); }).join('، ') + '</div>' : '';
    return '<article class="nf-card" data-nid="' + esc(n.id || '') + '">' + img +
      '<div class="nf-top"><img class="nf-logo" src="' + LOGO + '" alt="مباشر من أبوخليفة" loading="lazy">' + badge +
      '<span class="nf-time">' + when(n.published_at) + '</span></div>' +
      '<h3 class="nf-title">' + esc(n.title) + '</h3>' +
      (n.body ? '<p class="nf-body">' + esc(n.body) + '</p>' : '') +
      '<div class="nf-byline">' + esc(n.byline || 'بقلم إبراهيم خلف · مباشر من أبوخليفة') + '</div>' +
      src + others + '</article>';
  }

  function empty() {
    BOX.innerHTML = '<div class="nf-empty">مفيش أخبار جديدة مؤكدة لحد دلوقتي. أول ما يوصل خبر من مصدر معتمد هيظهر هنا.</div>';
  }

  fetch('data/news.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (list) {
      list = (list || []).filter(function (n) { return n.status !== 'pending'; });
      // الأخبار الرسمية الأول، وبعدها الأحدث
      list.sort(function (a, b) {
        var ao = (a.source_tier === 'official_page' || a.badge === 'official') ? 1 : 0;
        var bo = (b.source_tier === 'official_page' || b.badge === 'official') ? 1 : 0;
        if (ao !== bo) return bo - ao;
        return new Date(b.published_at) - new Date(a.published_at);
      });
      list = list.slice(0, LIMIT);
      BOX.innerHTML = list.length ? list.map(card).join('') : '';
      if (!list.length) empty();
    })
    .catch(function () { empty(); });
})();

;
/* ==== page-news.js ==== */
/* page-news.js — أخبار صفحة «مباشر من أبوخليفة» على فيسبوك جوه المنصة.
   كل حاجة من data/news.json بس (نفس البوستات الحقيقية برابطها وتاريخها وصورتها).
   مفيش أي اختراع: لو مفيش صورة بنحط خلفية بلون الهوية، ولو مفيش بوستات بنقول كده. */
(function () {
  'use strict';

  var PAGE_NAME = 'مباشر من أبوخليفة';
  var PAGE_URL = 'https://www.facebook.com/qaryetabokhalifa';
  var LOGO = 'assets/img/brand/logo-transparent-256.webp';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', {
        timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric'
      });
    } catch (e) { return ''; }
  }

  /* نص البوست من غير أول سطر لو هو نفسه العنوان (عشان مفيش تكرار) ومن غير لينكات */
  function cleanBody(title, body) {
    var lines = String(body || '').split('\n');
    while (lines.length && !lines[0].trim()) lines.shift();
    var strip = function (s) { return String(s || '').replace(/^[^\u0600-\u06FFA-Za-z0-9]+/, '').trim(); };
    if (lines.length) {
      var a = strip(lines[0]);
      var b = strip(title);
      if (a && b && (a === b || a.indexOf(b) === 0 || b.indexOf(a) === 0)) lines.shift();
    }
    return lines.join(' ')
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^[^\u0600-\u06FFA-Za-z0-9«"']+/, '');
  }

  function trunc(t, n) {
    t = String(t || '');
    if (t.length <= n) return t;
    var cut = t.slice(0, n);
    var i = cut.lastIndexOf(' ');
    if (i > n * 0.6) cut = cut.slice(0, i);
    return cut.replace(/[\s،,.:;·\-]+$/, '') + '…';
  }

  function srcLine(it, cls) {
    var name = it.source_name || PAGE_NAME;
    return '<a class="' + (cls || 'pn-src') + '" href="' + esc(it.url) + '" target="_blank" rel="noopener nofollow">' +
      'المصدر: ' + esc(name) + ' ↗</a>';
  }

  function hero(it) {
    var excerpt = trunc(cleanBody(it.title, it.body), 150);
    var media = it.image
      ? '<div class="pn-hero-media"><img src="' + esc(it.image) + '" alt="" loading="lazy">' +
        '<span class="pn-badge">' + esc(fmtDate(it.published_at)) + '</span></div>'
      : '';
    return '<a class="pn-hero" data-nid="' + esc(it.id || '') + '" href="' + esc(it.url) + '" target="_blank" rel="noopener nofollow">' +
      media +
      '<div class="pn-hero-body">' + (it.image ? '' : '<span class="pn-date">' + esc(fmtDate(it.published_at)) + '</span>') +
      '<h3>' + esc(it.title) + '</h3>' +
      (excerpt ? '<p>' + esc(excerpt) + '</p>' : '') +
      '<span class="pn-src">المصدر: ' + esc(it.source_name || PAGE_NAME) + ' ↗</span></div></a>';
  }

  function row(it) {
    var excerpt = trunc(cleanBody(it.title, it.body), 90);
    var thumb = it.image
      ? '<div class="pn-row-thumb"><img src="' + esc(it.image) + '" alt="" loading="lazy"></div>'
      : '';
    return '<a class="pn-row" data-nid="' + esc(it.id || '') + '" href="' + esc(it.url) + '" target="_blank" rel="noopener nofollow">' + thumb +
      '<div class="pn-row-body"><h4>' + esc(it.title) + '</h4>' +
      (excerpt ? '<p>' + esc(excerpt) + '</p>' : '') +
      '<div class="pn-row-meta"><span>' + esc(fmtDate(it.published_at)) + '</span></div></div></a>';
  }

  function pageCard(items) {
    var latest = items.slice(0, 3);
    return '<div class="fbpage">' +
      '<div class="fbpage-head">' +
      '<div class="fbpage-ava"><img src="' + LOGO + '" alt="' + esc(PAGE_NAME) + '"></div>' +
      '<div class="fbpage-id"><b>' + esc(PAGE_NAME) + '</b>' +
      '<span>الصفحة الرسمية على فيسبوك · بوستاتها بتظهر هنا أول بأول</span></div>' +
      '</div>' +
      '<div class="fbpage-actions"><a class="btn wide fb-open" href="' + esc(PAGE_URL) +
      '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.7-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 22 12Z"/></svg> تابعنا على فيسبوك</a></div>' +
      /* مفيش صفوف أخبار هنا: نفس الأخبار بتظهر في «آخر الأخبار» تحت الكارت،
         فتكرارها في كارت فيسبوك كان بيعرض نفس الخبر مرتين. الكارت بيفضل فيه
         إطار صفحة فيسبوك وزرار المتابعة بس — مفيش حذف لأي خبر. */
      '</div>';
  }

  /* كارت البوستات بيقعد فوق إطار فيسبوك، من غير ما يلمس الإطار نفسه */
  function putCard(el, html) {
    var host = el.parentNode ? el.parentNode.querySelector('[data-page-card]') : null;
    if (!host) {
      host = document.createElement('div');
      host.setAttribute('data-page-card', '1');
      el.parentNode.insertBefore(host, el);
    }
    host.innerHTML = html;
  }

  function mount(items) {
    if (!items.length) return;

    // 1) كارت الأخبار في الرئيسية: البوست الأحدث كبير + 3 بعده
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      var feat = document.getElementById('news-feature');
      var posts = document.getElementById('posts');
      var ready = feat && posts && feat.getAttribute('data-pn') !== '1' &&
        feat.innerHTML.indexOf('جاري التحميل') < 0 && posts.innerHTML.indexOf('جاري التحميل') < 0;
      if (!ready && tries < 40) return;
      clearInterval(iv);
      if (!feat || !posts) return;

      feat.setAttribute('data-pn', '1');
      feat.innerHTML = hero(items[0]);
      var homeList = document.getElementById('pn-home-list');
      if (homeList && items.length > 1) {
        homeList.innerHTML = items.slice(1, 4).map(row).join('');
      }

      // 2) تبويب الأخبار: البوستات كلها ككروت مرتبة فوق أخبار المنصة
      if (!posts.querySelector('[data-page-posts]')) {
        var wrap = document.createElement('div');
        wrap.setAttribute('data-page-posts', '1');
        wrap.innerHTML = '<h3 class="sub-h">من صفحة مباشر من أبوخليفة</h3><div class="pn-list">' +
          items.map(row).join('') + '</div>';
        posts.insertBefore(wrap, posts.firstChild);
      }

      // 3) كارت البوستات فوق إطار صفحة فيسبوك — الإطار نفسه بيتحمّل من app.js
      document.querySelectorAll('.fb-embed').forEach(function (el) {
        putCard(el, pageCard(items));
      });
    }, 200);
  }

  function fail() {
    document.querySelectorAll('.fb-embed').forEach(function (el) {
      putCard(el, '<div class="fbpage"><div class="fbpage-actions">' +
        '<a class="btn wide fb-open" href="' + PAGE_URL + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.7-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 22 12Z"/></svg> صفحتنا على فيسبوك</a></div>' +
        '<p class="pn-note">تعذّر تحميل بوستات الصفحة دلوقتي. جرّب تحدّث الصفحة بعد شوية.</p></div>');
    });
  }

  fetch('data/news.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (list) {
      var items = (list || []).filter(function (n) {
        return n && n.status !== 'pending' && n.title && n.url;
      }).sort(function (a, b) { return new Date(b.published_at) - new Date(a.published_at); });
      if (!items.length) { fail(); return; }
      mount(items);
    })
    .catch(fail);
})();

;
/* ==== news-jobs.js ==== */
/* news-jobs.js — قسم «وظائف» جوّه تبويب الأخبار.
   بيقرأ data/news.json وبيعرض الأخبار اللي category = "jobs" بنصها الكامل.
   إضافة بس: مفيش أي حاجة موجودة بتتغيّر، ولو مفيش وظائف الكارت بيفضل مخفي. */
(function () {
  'use strict';
  var CARD = document.getElementById('jobs-card');
  var BOX = document.getElementById('jobs-list');
  if (!CARD || !BOX) return;

  var CSS = '#jobs-card .jn-card{background:#0b1a3a;border:1px solid rgba(255,255,255,.07);border-radius:14px;padding:12px;margin-top:12px}'
    + '#jobs-card .jn-img{width:100%;border-radius:12px;display:block;margin:0 0 10px}'
    + '#jobs-card .jn-meta{display:flex;gap:8px;align-items:center;font-size:11.5px;color:#8fa1c2;margin-bottom:6px}'
    + '#jobs-card .jn-tag{background:rgba(246,197,20,.14);color:#f6c514;border:1px solid rgba(246,197,20,.45);border-radius:999px;padding:1px 9px;font-weight:700}'
    + '#jobs-card .jn-title{margin:0 0 8px;font-size:17px;line-height:1.6;color:#e6edfb}'
    + '#jobs-card .jn-body{margin:0;font-size:14px;line-height:1.95;color:#c3d0e8;white-space:pre-line}'
    + '#jobs-card .jn-src{display:inline-block;margin-top:10px;font-size:12.5px;color:#f6c514;text-decoration:none}';
  var st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', {
        timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric'
      });
    } catch (e) { return ''; }
  }

  function card(it) {
    var img = it.image ? '<img class="jn-img" src="' + esc(it.image) + '" alt="" loading="lazy">' : '';
    var src = it.url
      ? '<a class="jn-src" href="' + esc(it.url) + '" target="_blank" rel="noopener nofollow">صفحة الجهة على فيسبوك ↗</a>'
      : '';
    return '<article class="jn-card">' + img +
      '<div class="jn-meta"><span class="jn-tag">وظائف</span><span>' + esc(fmtDate(it.published_at)) + '</span></div>' +
      '<h3 class="jn-title">' + esc(it.title) + '</h3>' +
      (it.body ? '<p class="jn-body">' + esc(it.body) + '</p>' : '') +
      src + '</article>';
  }

  fetch('data/news.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (list) {
      var jobs = (list || []).filter(function (n) {
        return n && n.category === 'jobs' && n.status !== 'pending' && n.title;
      }).sort(function (a, b) { return new Date(b.published_at) - new Date(a.published_at); });
      if (!jobs.length) return;
      BOX.innerHTML = jobs.map(card).join('');
      CARD.hidden = false;
    })
    .catch(function () { /* لو فشل التحميل الكارت يفضل مخفي، ومفيش أي حاجة تانية بتتأثر */ });
})();

;
/* ==== search-log.js ==== */
/* search-log.js — بيسجل كلمات البحث على الجهاز نفسه (مفيش سيرفر).
   الهدف: «الأكثر بحثًا» تتبني بعدين من بحث حقيقي مش من تخمين. */
(function () {
  'use strict';
  var KEY = 'mb_search_log', MAX = 300;

  function read() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); return (o && typeof o === 'object') ? o : {}; }
    catch (e) { return {}; }
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }

  function log(q) {
    q = String(q || '').replace(/\s+/g, ' ').trim();
    if (q.length < 3) return;
    var k = q.toLowerCase(), o = read();
    var r = o[k] || { q: q, n: 0, last: 0 };
    r.q = q; r.n = (r.n || 0) + 1; r.last = Date.now();
    o[k] = r;
    var keys = Object.keys(o);
    if (keys.length > MAX) {
      keys.sort(function (a, b) { return (o[a].last || 0) - (o[b].last || 0); });
      for (var i = 0; i < keys.length - MAX; i++) delete o[keys[i]];
    }
    save(o);
  }

  window.MBLogSearch = log;
  window.MBTopSearches = function (n) {
    var o = read();
    return Object.keys(o).map(function (k) { return o[k]; })
      .sort(function (a, b) { return (b.n || 0) - (a.n || 0); }).slice(0, n || 10);
  };
  window.MBSearchLogCount = function () { return Object.keys(read()).length; };

  function wire() {
    var f = document.getElementById('hero-search');
    if (f) f.addEventListener('submit', function () {
      var i = document.getElementById('hero-q');
      if (i) log(i.value);
    }, true);
    var d = document.getElementById('dir-q');
    if (d) {
      d.addEventListener('change', function () { log(d.value); });
      d.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') log(d.value); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();

;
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
/* ==== home2.js ==== */
/* home2.js — الرئيسية الجديدة (B2)
   اختيار المنطقة من نص العنوان، اختصارات بصور حقيقية من الأنشطة المسجلة،
   وأقسام بتعرض بيانات فعلية بس. مفيش أي بيانات وهمية. */
(function () {
  'use strict';
  var root = document.getElementById('h2-home');
  if (!root) return;
  var more = document.getElementById('h2-more');

  /* الترتيب المطلوب (٩ ديسمبر 2026): زرار «سجل الآن» في المقدمة، وبعده أسعار الذهب والفراخ
     والطقس والدولار، وبعدهم الإعلانات المتحركة — وبعد كده بلوكات الرئيسية.
     الكروت مرتّبة بالترتيب ده في الـHTML؛ السطر ده بيثبّت الإعلانات بعد كارت الدولار لو أي حاجة حرّكتها. */
  /* 2026-12-18: الترتيب بقى في الـHTML — شيلنا نقل كارت الإعلانات بعد كارت الدولار
     لأنه كان بيحطّه جوه رفّ الجو والأسعار ويكسر تخطيط الديسكتوب. */

  var AREAS = [
    { id: 'all', label: 'كل المنطقة' },
    { id: 'abu', label: 'أبوخليفة' },
    { id: 'qantara', label: 'القنطرة غرب' },
    { id: 'villages', label: 'القرى والضواحي' }
  ];

  var SHORTCUTS = [
    { label: 'مكاتب العقارات', cats: ['realestate', 'propertyads'] },
    { label: 'معامل تحاليل وأشعة', cats: ['labs'] },
    { label: 'صيدليات', cats: ['pharmacy'] },
    { label: 'محلات وتجارة', cats: ['shops', 'market', 'textiles', 'fashion', 'accessories', 'mobiles'] },
    { label: 'مطاعم وكافيهات', cats: ['food'] },
    { label: 'أطباء وعيادات', cats: ['health'] },
    { label: 'سيارات وصيانة', cats: ['cars', 'transport'] },
    { label: 'خدمات ومهن', cats: ['other', 'build', 'designers', 'engineers', 'lawyers'] }
  ];

  var MED_CATS = ['health', 'labs', 'pharmacy'];
  var SHOP_CATS = ['shops', 'market', 'textiles', 'fashion', 'accessories', 'mobiles', 'other', 'build', 'designers'];

  var state = { area: (window.MB_AREA ? window.MB_AREA.get() : 'all') };
  var CATS = [], ENTRIES = [], NEWS = [];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function catName(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i].name || id;
    return id || '';
  }
  function catIcon(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i].icon || '•';
    return '•';
  }
  function thumb(e) {
    var p = (e && e.photos && e.photos[0]) || e.logo || '';
    if (!p) return '';
    p = String(p);
    /* صور الأنشطة الجديدة متخزنة باسم المجلد بس (assets/img/biz/<id>/..)، مش في uploads */
    if (!/^(https?:|assets\/)/.test(p)) return 'assets/img/biz/' + p;
    return p.indexOf('assets/uploads/') === 0
      ? p.replace('assets/uploads/', 'assets/thumbs/').replace(/\.(jpe?g|png)$/i, '.webp')
      : p;
  }
  function norm(t) {
    return String(t || '')
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ');
  }
  function areaOf(e) {
    if (window.MB_AREA && window.MB_AREA.of) return window.MB_AREA.of(e);
    var t = norm(((e && e.address) || '') + ' ' + ((e && e.name) || ''));
    if (/ابو ?خليفه|الجبسات|الجباسات/.test(t)) return 'abu';
    if (/القنطره ?غرب/.test(t)) return 'qantara';
    return 'villages';
  }
  function inArea(e) { return state.area === 'all' || areaOf(e) === state.area; }
  function catSet(e) {
    var s = [e.cat].concat(e.cats || []);
    return s.filter(Boolean);
  }
  function inCats(e, cats) {
    var s = catSet(e);
    for (var i = 0; i < s.length; i++) if (cats.indexOf(s[i]) !== -1) return true;
    return false;
  }
  function list(cats) {
    return ENTRIES.filter(function (e) { return inArea(e) && (!cats || inCats(e, cats)); });
  }
  function byNewest(arr) {
    return arr.slice().sort(function (a, b) {
      var da = String(a.updated || ''), db = String(b.updated || '');
      if (da === db) return String(a.name || '').localeCompare(String(b.name || ''), 'ar');
      return db.localeCompare(da);
    });
  }
  function goTab(id) {
    var b = document.querySelector('.tabbar [data-tab="' + id + '"]');
    if (b) b.click();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function hidePhoto(img) { img.classList.add('h2-img-off'); }
  function guardPhotos(scope) {
    var imgs = scope.querySelectorAll('img.h2-photo');
    for (var i = 0; i < imgs.length; i++) checkOne(imgs[i]);
    function checkOne(img) {
      if (img.getAttribute('data-guard') === '1') return;
      img.setAttribute('data-guard', '1');
      img.addEventListener('error', function () { hidePhoto(img); });
      var run = function () {
        try {
          var c = document.createElement('canvas'); c.width = 12; c.height = 12;
          var x = c.getContext('2d'); x.drawImage(img, 0, 0, 12, 12);
          var d = x.getImageData(0, 0, 12, 12).data, n = 0, sum = 0;
          for (var k = 0; k < d.length; k += 4) { sum += (d[k] + d[k + 1] + d[k + 2]) / 3; n++; }
          if (n && (sum / n) > 240) hidePhoto(img);
        } catch (e) {}
      };
      if (img.complete && img.naturalWidth) run();
      else img.addEventListener('load', run);
    }
  }

  function iconImg(id, cls) {
    return '<img class="' + cls + '" src="assets/img/cat/' + esc(id) + '.svg" alt="" loading="lazy">';
  }


  function renderAreas() {
    var counts = { all: 0, abu: 0, qantara: 0, villages: 0 };
    ENTRIES.forEach(function (e) { counts.all++; counts[areaOf(e)]++; });
    return '<div class="h2-areas" role="group" aria-label="اختار المنطقة">' +
      AREAS.map(function (a) {
        return '<button type="button" class="h2-area' + (state.area === a.id ? ' on' : '') + '" data-area="' + a.id + '"' +
          (state.area === a.id ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' +
          esc(a.label) + '<small>' + counts[a.id] + '</small></button>';
      }).join('') + '</div>' +
      '<p class="h2-note">الاختيار بيمشي على نص العنوان اللي صاحب النشاط كتبه.</p>';
  }

  function renderShortcuts() {
    var tiles = SHORTCUTS.map(function (s) {
      var arr = list(s.cats);
      var withPhoto = arr.filter(function (e) { return thumb(e); });
      var pic = withPhoto.length ? thumb(withPhoto[0]) : '';
      var cat = s.cats[0];
      var empty = !arr.length;
      return '<button type="button" class="h2-tile' + (empty ? ' empty' : '') + '" data-sc="' + esc(s.cats.join(',')) + '"' +
        (empty ? ' data-go="tab-reg"' : ' data-go="tab-dir"') + ' aria-label="' + esc(s.label) + '">' +
        '<span class="h2-im"><span class="h2-fb">' + iconImg(cat, 'h2-svg') + '</span>' + (pic ? '<img class="h2-photo" src="' + esc(pic) + '" alt="">' : '') +
        (arr.length ? '<span class="h2-cnt">' + arr.length + '</span>' : '<span class="h2-soon">لسه مفيش نشاط</span>') +
        '</span><b>' + esc(s.label) + '</b></button>';
    }).join('');
    return '<div class="h2-sc-head"><h2>بتدور على إيه؟</h2><button type="button" class="h2-more" data-go="tab-dir">كل الأقسام ‹</button></div>' +
      '<div class="h2-sc">' + tiles + '</div>';
  }

  function card(e, eager) {
    var t = thumb(e);
    var meta = catName(e.cat) + (e.address ? ' · ' + e.address : '');
    var fb = '<span class="h2-fb">' + iconImg(e.cat || 'other', 'h2-svg') + '</span>';
    return '<a class="h2-card" href="?shop=' + encodeURIComponent(e.id) + '#dir">' +
      '<span class="h2-th">' + fb + (t ? '<img class="h2-photo" src="' + esc(t) + '" alt=""' + (eager ? '' : ' loading="lazy"') + '>' : '') + '</span>' +
      '<b>' + esc(e.name) + '</b><small>' + esc(meta) + '</small></a>';
  }

  function section(title, arr, emptyLine, poolCount) {
    if (poolCount && !arr.length) return '';
    var body;
    if (arr.length) {
      body = '<div class="h2-row">' + arr.slice(0, 12).map(function (e, i) { return card(e, i < 4); }).join('') + '</div>';
    } else {
      body = '<p class="h2-empty">' + emptyLine + '</p>';
    }
    return '<div class="h2-sec"><div class="h2-sec-h"><h2><i></i>' + esc(title) + '</h2>' +
      (arr.length ? '<button type="button" class="h2-more" data-go="tab-dir">الكل ‹</button>' : '') + '</div>' + body + '</div>';
  }

  function renderNews() {
    var arr = (NEWS || []).filter(function (n) { return n && (n.title || n.body); }).slice(0, 4);
    if (!arr.length) return '';
    var rows = arr.map(function (n) {
      var d = String(n.published_at || n.date || n.added_at || '');
      var parts = d.slice(0, 10).split('-');
      var day = parts[2] || '', mon = parts[1] || '';
      return '<button type="button" class="h2-nitem" data-go="tab-news">' +
        '<span class="h2-nd"><span>' + esc(day) + '</span>' + esc(mon) + '</span>' +
        '<span><b>' + esc(n.title || n.body) + '</b>' +
        '<small>' + esc(n.source || 'مباشر من أبوخليفة') + '</small></span></button>';
    }).join('');
    return '<div class="h2-sec"><div class="h2-sec-h"><h2><i></i>أحدث الأخبار</h2>' +
      '<button type="button" class="h2-more" data-go="tab-news">كل الأخبار ‹</button></div>' +
      '<div class="h2-news">' + rows + '</div></div>';
  }

  function render() {
    var pool = byNewest(list(null));
    var used = {};
    function take(arr, n) {
      var out = [];
      for (var i = 0; i < arr.length && out.length < n; i++) {
        if (used[arr[i].id]) continue;
        used[arr[i].id] = 1; out.push(arr[i]);
      }
      return out;
    }
    var newest = take(pool, 6);
    var medPool = byNewest(list(MED_CATS));
    var med = take(medPool, 12);
    var shopPool = byNewest(list(SHOP_CATS));
    var shop = take(shopPool, 12);
    var areaLabel = (AREAS.filter(function (a) { return a.id === state.area; })[0] || AREAS[0]).label;
    var where = state.area === 'all' ? '' : ' في ' + areaLabel;

    var areaNow = (AREAS.filter(function (a) { return a.id === state.area; })[0] || AREAS[0]).label;
    var cntNow = list().length;
    root.innerHTML =
      renderAreas() +
      '<p class="h2-sum">' + (state.area === 'all'
        ? 'بتشوف كل الأنشطة: <b>' + cntNow + ' نشاط</b>'
        : 'بتشوف <b>' + cntNow + ' نشاط</b> في ' + esc(areaNow)) + '</p>' +
      renderShortcuts();

    if (!more) return;
    more.innerHTML =
      section('أحدث ما اتضاف', newest, 'لسه مفيش نشاط مسجل' + where + ' — <b>كن أول واحد</b>.<br><button type="button" class="h2-go" data-go="tab-reg">سجّل نشاطك</button>', pool.length) +
      section('أطباء ومعامل وصيدليات', med, 'لسه مفيش أطباء أو معامل أو صيدليات مسجلة' + where + '.<br><button type="button" class="h2-go" data-go="tab-reg">سجّل نشاطك</button>', medPool.length) +
      section('محلات وخدمات', shop, 'لسه مفيش محلات أو خدمات مسجلة' + where + '.<br><button type="button" class="h2-go" data-go="tab-reg">سجّل نشاطك</button>', shopPool.length) +
      renderNews() +
      '<div class="h2-cta"><span><b>عندك نشاط في المنطقة؟</b><span>التسجيل مجاني — ابعت بياناتك وهنراجعها وننزلها.</span></span>' +
      '<button type="button" data-go="tab-reg">أضف نشاطك</button></div>';

    guardPhotos(root);
    guardPhotos(more);
    var on = root.querySelector('.h2-area.on');
    var wrap = root.querySelector('.h2-areas');
    if (on && wrap && wrap.scrollWidth > wrap.clientWidth + 4) {
      /* بنوسّط الشريحة أفقيًا بس لو الشريط ظاهر في الشاشة — من غير كده
         scrollIntoView كان بيزوّد سكرول الصفحة لوحدها أول ما الصفحة تفتح. */
      var wr = wrap.getBoundingClientRect();
      if (wr.top < (window.innerHeight || 800) && wr.bottom > 0) {
        try { on.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {}
      }
    }
  }

  function onClick(ev) {
    var b = ev.target.closest('[data-go]');
    if (!b) return;
    ev.preventDefault();
    var target = b.getAttribute('data-go');
    if (b.hasAttribute('data-sc')) {
      var cats = (b.getAttribute('data-sc') || '').split(',');
      var scLbl = b.getAttribute('aria-label') || '';
      if (window.MB && MB.dirQuick) { MB.dirQuick(cats, scLbl); return; }
      goTab('tab-dir');
      setTimeout(function () {
        var chip = document.querySelector('#dir-chips [data-cat="' + cats[0] + '"]');
        if (chip) chip.click();
      }, 120);
      return;
    }
    goTab(target);
  }

  function boot() {
    try {
      var q = new URLSearchParams(location.search).get('area');
      if (q && AREAS.some(function (a) { return a.id === q; })) state.area = q;
    } catch (e) {}
    Promise.all([
      fetch('data/directory.json').then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch('data/news.json').then(function (r) { return r.json(); }).catch(function () { return null; })
    ]).then(function (res) {
      var d = res[0] || {};
      CATS = d.categories || [];
      /* الإخفاء بيحترم علامة hidden زي الدليل: النشاط المخفي مبيظهرش في الرئيسية كمان */
      ENTRIES = (d.entries || d.items || []).filter(function (e) { return !e.hidden; });
      NEWS = res[1] || [];
      root.addEventListener('click', onClick);
      if (more) more.addEventListener('click', onClick);
      if (window.MB_AREA && state.area !== 'all') { try { MB_AREA.set(state.area); } catch (e) {} }
      render();
    });
  }

  document.addEventListener('mb:area', function () {
    if (window.MB_AREA) state.area = MB_AREA.get();
    if (ENTRIES.length) render();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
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
/* ==== ux-nav.js ==== */
/* ux-nav.js — تنقّل أسهل في المنصة (إضافة بس، مفيش أي تغيير في أي حاجة موجودة)
   ١) أول ما تختار قسم/تصنيف، الصفحة تنزل على النتايج نفسها بدل ما الترويسة تاخد الشاشة.
   ٢) زرار الرجوع في المتصفح يرجّعك لنفس التاب اللي كنت فيه بنفس موضع السكرول.

   مابيلمسش أي محتوى: بيقرا الحالة من الـDOM بس، وبيستخدم نفس دالة goTab الموجودة.
   الذاكرة في sessionStorage لكل تاب، مش في history.state، لأن goTab نفسه بيعمل
   replaceState للرابط وده بيمسح أي حالة محفوظة. */
(function () {
  'use strict';

  var OFFSET = 56;      /* مسافة صغيرة فوق النتايج عشان سطر العنوان يبان */
  var MEM = 'mbScroll:';
  var lastSave = 0;

  function tabOf() {
    var el = document.querySelector('.tab.active');
    return el ? el.id : '';
  }

  function slug(id) { return String(id || '').replace(/^tab-/, ''); }

  function listY() {
    var list = document.getElementById('dir-list');
    if (!list) return -1;
    var r = list.getBoundingClientRect();
    return Math.max(0, Math.round(r.top + window.pageYOffset - OFFSET));
  }

  /* الموقع فيه html{scroll-behavior:smooth}، فبنقصّها لحظة القفزة عشان
     مايحصلش تعارض بين أكتر من تمرير في نفس الوقت */
  function jumpTo(y) {
    if (typeof y !== 'number' || y < 0) return;
    var de = document.documentElement;
    var prev = de.style.scrollBehavior;
    de.style.scrollBehavior = 'auto';
    try { window.scrollTo(0, y); } catch (e) {}
    de.style.scrollBehavior = prev;
  }

  function nudgeTo(y) {
    [0, 120, 300, 600, 950].forEach(function (d) {
      setTimeout(function () {
        if (Math.abs(window.pageYOffset - y) > 4) jumpTo(y);
      }, d);
    });
  }

  /* ---------- الذاكرة: سكرول كل تاب ---------- */

  var mem = {};
  var settlingUntil = 0;

  function saveScroll(tab) {
    var t = tab || tabOf();
    if (!t) return;
    mem[t] = Math.round(window.pageYOffset);
    try { sessionStorage.setItem(MEM + t, String(mem[t])); } catch (e) {}
  }

  function savedScroll(tab) {
    if (typeof mem[tab] === 'number') return mem[tab];
    var v = 0;
    try { v = parseInt(sessionStorage.getItem(MEM + tab) || '0', 10) || 0; } catch (e) { v = 0; }
    mem[tab] = v;
    return v;
  }

  /* بنوقف التسجيل لحظة تغيير التاب، لأن التطبيق بينقل التاب وبعدين بيرجّع
     السكرول لأول الصفحة بحركة، فممكن نسجّل رقم غلط في اللحظة دي */
  function settle(ms) { settlingUntil = Date.now() + (ms || 900); }

  window.addEventListener('pagehide', function () { settle(0); saveScroll(tabOf()); });

  /* ---------- ١) القسم يفتح على النتايج ---------- */

  function landOnResults() {
    [90, 300, 650, 1000].forEach(function (d) {
      setTimeout(function () {
        /* لو المستخدم ساب تاب الأقسام قبل ما التمرير ينفّذ، مانلمسش الصفحة */
        if (tabOf() !== 'tab-dir') return;
        var y = listY();
        if (y < 0) return;
        if (Math.abs(window.pageYOffset - y) > 8) jumpTo(y);
      }, d);
    });
  }

  /* شيب قسم/تخصص، إعادة ضبط، أو شيل بحث سريع (capture عشان الشيب بيتعاد رسمه فورًا) */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('#dir-chips [data-cat], #dir-specs [data-spec], #dir-reset, [data-clear-quick]')) landOnResults();
  }, true);

  /* اختصارات الأقسام في الرئيسية */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-sc]')) {
      setTimeout(landOnResults, 120);
      setTimeout(landOnResults, 560);
    }
  }, true);

  /* لينك قسم جاي من صفحة تانية: ?cat= أو ?cats= */
  function landOnSection() {
    var p;
    try { p = new URLSearchParams(location.search); } catch (e) { return false; }
    if (!p.get('cat') && !p.get('cats')) return false;
    setTimeout(landOnResults, 60);
    setTimeout(landOnResults, 500);
    return true;
  }

  /* ---------- ٢) الرجوع لنفس المكان ---------- */

  /* كل تنقّل بين التابات بيبقى له سجل في المتصفح، عشان «باك» يرجّع التاب
     اللي قبله بدل ما يخرج من الموقع */
  var lastPush = { id: '', at: 0 };
  function pushTab(id) {
    if (!id) return;
    /* نفس التاب بيتنادى عليه مرتين (كليك + goTab جوه التطبيق)، فبنمنع التكرار */
    var now = Date.now();
    if (lastPush.id === id && now - lastPush.at < 600) return;
    lastPush = { id: id, at: now };
    try {
      var url = location.pathname + location.search + '#' + slug(id);
      if (location.hash === '#' + slug(id)) return;
      history.pushState(null, '', url);
    } catch (e) {}
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var go = t.closest('[data-tab], [data-go]');
    if (!go) return;
    var target = go.getAttribute('data-tab') || go.getAttribute('data-go') || '';
    if (!target || target === tabOf()) return;
    saveScroll();
    settle();
    pushTab(target);
  }, true);

  function wrapGoTab() {
    if (!window.MB || typeof window.MB.goTab !== 'function' || window.MB.goTab.__mbWrapped) return;
    var orig = window.MB.goTab;
    var wrapped = function (id) {
      if (id && tabOf() && id !== tabOf()) {
        saveScroll();
        settle();
        pushTab(id);
      }
      return orig.apply(this, arguments);
    };
    wrapped.__mbWrapped = true;
    window.MB.goTab = wrapped;
  }

  /* الرجوع/التقدّم: التطبيق بيغيّر التاب من الهاش، فبنسيب له لحظة وبعدين
     نرجّع سكرول التاب اللي وصلنا له */
  function restoreHere() {
    settle(1200);
    setTimeout(function () {
      var tab = tabOf();
      var y = savedScroll(tab);
      settle(900);
      if (y > 0) nudgeTo(y);
    }, 220);
  }
  window.addEventListener('popstate', restoreHere);
  window.addEventListener('hashchange', restoreHere);

  function boot() {
    wrapGoTab();
    /* أول تحميل: نخلي للصفحة الحالية هاش بتاعها، عشان «باك» يلاقي تاب يرجّع له */
    try {
      var cur = tabOf();
      if (cur && !location.hash) history.replaceState(history.state, '', '#' + slug(cur));
    } catch (e) {}
    if (!landOnSection()) {
      var y = savedScroll(tabOf());
      if (y > 40) nudgeTo(y);
    }
    setTimeout(wrapGoTab, 400);
    setTimeout(wrapGoTab, 1200);
  }

  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);
})();

;
/* ==== talents.js ==== */
/* talents.js — قسم «مواهب بلدنا»: تجميع بيانات الموهبة وفتح واتساب الإدارة.
   مفيش أي تخزين: البيانات مش بتتحفظ على الموقع ولا في الملفات العامة،
   بتروح رسالة واتساب على رقم إدارة مباشر من أبوخليفة بس.
   النوعين: مواهب فنية / مواهب دينية. الحرفيين والمهن الحرة ليهم قسمهم: craftsmen.html */
(function () {
  'use strict';

  var ADMIN_FALLBACK = '201006792727';
  var admin = ADMIN_FALLBACK;

  function intl(p) {
    var n = String(p || '').replace(/\D/g, '');
    if (!n) return '';
    if (n.indexOf('00') === 0) n = n.slice(2);
    if (n.charAt(0) === '0') n = '2' + n;
    return n;
  }

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? String(el.value || '').trim() : ''; }
  function typeVal() {
    var el = document.querySelector('#tab-talents input[name="tl-type"]:checked');
    return el ? el.value : '';
  }
  function isHttp(u) { return /^https?:\/\/[^\s]+\.[^\s]+$/i.test(u); }

  /* رقم الإدارة من نفس مصدر بيانات الموقع (data/data.json → settings.phone1) */
  function loadAdmin() {
    try {
      fetch('data/data.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var p = d && d.settings && d.settings.phone1;
          if (intl(p)) { admin = intl(p); refresh(); }
        })
        .catch(function () { });
    } catch (e) { }
  }

  /* ---------- الرسالة اللي بتتبعت على واتساب ---------- */
  function buildMsg() {
    var name = val('tl-name');
    var talent = val('tl-talent');
    var desc = val('tl-desc');
    var phone = val('tl-phone');
    var area = val('tl-area');
    var video = val('tl-video');
    var page = val('tl-page');
    var kind = typeVal() || 'مواهب فنية';
    var lines = [kind === 'مواهب دينية' ? 'تسجيل موهبة دينية — مواهب بلدنا' : 'تسجيل موهبة فنية — مواهب بلدنا'];
    lines.push('النوع: ' + kind);
    lines.push('الاسم: ' + (name || '—'));
    lines.push('الموهبة: ' + (talent || '—'));
    lines.push('الوصف: ' + (desc || '—'));
    if (phone) lines.push('الموبايل: ' + phone);
    if (area) lines.push('المنطقة: ' + area);
    if (video) lines.push('رابط الفيديو: ' + video);
    if (page) lines.push('رابط الصفحة الشخصية: ' + page);
    lines.push('');
    lines.push('الصور: هبعت صور الموهبة على واتساب إدارة مباشر من أبوخليفة بعد الرسالة دي، واسمي مكتوب معاها.');
    return lines.join('\n');
  }

  function waUrl(msg) {
    return 'https://wa.me/' + admin + '?text=' + encodeURIComponent(msg);
  }

  function refresh() {
    var box = $('tl-prev');
    var btn = $('tl-wa');
    if (!box || !btn) return;
    var msg = buildMsg();
    box.textContent = msg;
    btn.href = waUrl(msg);
  }

  function fail(msg) {
    var e = $('tl-err');
    if (!e) return;
    e.textContent = msg;
    e.classList.add('on');
  }
  function clearFail() {
    var e = $('tl-err');
    if (!e) return;
    e.classList.remove('on');
    e.textContent = '';
  }

  function init() {
    if (!$('tab-talents')) return;
    loadAdmin();
    refresh();

    ['tl-name', 'tl-talent', 'tl-desc', 'tl-phone', 'tl-area', 'tl-video', 'tl-page'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', function () { clearFail(); refresh(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#tab-talents input[name="tl-type"]'), function (r) {
      r.addEventListener('change', function () { clearFail(); refresh(); });
    });

    /* أزرار «سجّل» جنب كل نوع: بتختار النوع وتنزّل على الفورم */
    Array.prototype.forEach.call(document.querySelectorAll('#tab-talents .tl-go'), function (b) {
      b.addEventListener('click', function () {
        var kind = b.getAttribute('data-kind') || '';
        Array.prototype.forEach.call(document.querySelectorAll('#tab-talents input[name="tl-type"]'), function (r) {
          r.checked = (r.value === kind);
        });
        clearFail();
        refresh();
        var card = $('tl-form-card');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var n = $('tl-name');
        if (n) setTimeout(function () { n.focus({ preventScroll: true }); }, 400);
      });
    });

    var btn = $('tl-wa');
    if (btn) btn.addEventListener('click', function (ev) {
      var missing = null;
      if (!val('tl-name')) missing = ['tl-name', 'اكتب اسمك الأول.'];
      else if (!val('tl-talent')) missing = ['tl-talent', 'اكتب اسم الموهبة (مثال: تلاوة، رسم، إنشاد).'];
      else if (!val('tl-desc')) missing = ['tl-desc', 'اكتب وصف بسيط للموهبة.'];
      else if (val('tl-video') && !isHttp(val('tl-video'))) missing = ['tl-video', 'رابط الفيديو لازم يبدأ بـ https:// (يوتيوب أو فيسبوك).'];
      else if (val('tl-page') && !isHttp(val('tl-page'))) missing = ['tl-page', 'رابط الصفحة الشخصية لازم يبدأ بـ https://'];
      if (missing) {
        ev.preventDefault();
        fail(missing[1]);
        var f = $(missing[0]);
        if (f) { f.focus(); f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        return;
      }
      clearFail();
      refresh();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

;
/* ==== talents-cards.js ==== */
/* talents-cards.js — كروت «مواهب بلدنا» بنفس شكل كارت النشاطات بالظبط.
   بيقرا data/talents.json ويرسم كروت بنفس أصناف CSS بتاعة الدليل (.entry و.g-gal)،
   كارت تعريفي: مفيش أزرار اتصال ولا واتساب.
   وبيعرض الصور المتعددة (صورة كبيرة + شريط مصغرات + تكبير ملء الشاشة زي الأنشطة)،
   وكمان فيديو الموهبة (يوتيوب/فيسبوك — مفيش تحميل ولا تشغيل تلقائي، بيشتغل بالدوس بس)
   وزرار لصفحة الموهبة الشخصية.
   التفاصيل بتفتح في نفس نافذة الدليل (#dir-modal) عشان الشكل والتكبير يبقوا واحد. */
(function () {
  'use strict';
  var box = document.getElementById('tl-cards');
  if (!box) return;

  var IMG_DIR = 'assets/uploads/';
  var DATA_URL = 'data/talents.json';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function imgSrc(p) { return /^(https?:|assets\/|data:)/.test(p) ? p : IMG_DIR + p; }
  function thumbSrc(p) {
    var s = imgSrc(p);
    return /^assets\/uploads\//.test(s)
      ? s.replace('assets/uploads/', 'assets/thumbs/').replace(/\.(jpe?g|png)$/i, '.webp')
      : s;
  }
  function fmtDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? m[3] + '/' + m[2] + '/' + m[1] : String(s || '');
  }

  /* ---------- الفيديو: يوتيوب/فيسبوك (تشغيل بالدوس) وأي لينك تاني يفتح برة ---------- */
  function ytId(u) {
    var m = /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(String(u || ''));
    return m ? m[1] : '';
  }
  function isFb(u) { return /^https?:\/\/(?:[a-z0-9-]+\.)?(?:facebook\.com|fb\.watch)\//i.test(String(u || '')); }
  function playIcon() {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8.5 5.4c0-.9 1-1.5 1.8-1l8 5.6c.7.5.7 1.5 0 2l-8 5.6c-.8.5-1.8-.1-1.8-1z"/></svg>';
  }
  function videoHtml(e, big) {
    var u = String(e.video || '').trim();
    if (!/^https?:\/\//i.test(u)) return '';
    var cls = 'tl-vid' + (big ? ' lg' : '');
    var yt = ytId(u);
    if (yt) {
      return '<div class="' + cls + '" data-yt="' + esc(yt) + '">' +
        '<img class="tl-vid-poster" src="https://i.ytimg.com/vi/' + esc(yt) + '/hqdefault.jpg" alt="فيديو ' + esc(e.name) + '" loading="lazy" decoding="async" onerror="this.remove()">' +
        '<button type="button" class="tl-vid-play" aria-label="شغّل فيديو ' + esc(e.name) + '">' + playIcon() + '<span>شوف الفيديو</span></button>' +
        '</div>';
    }
    if (isFb(u)) {
      return '<div class="' + cls + ' fb" data-fb="' + esc(u) + '">' +
        '<button type="button" class="tl-vid-play" aria-label="شغّل فيديو ' + esc(e.name) + ' على فيسبوك">' + playIcon() + '<span>شوف الفيديو على فيسبوك</span></button>' +
        '</div>';
    }
    return '<a class="tl-vid-link" href="' + esc(u) + '" target="_blank" rel="noopener nofollow">' + playIcon() + '<span>افتح الفيديو</span></a>';
  }
  /* بيستبدل الغلاف بمشغل حقيقي وقت الدوس بس — مفيش أي طلب للفيديو قبل كده */
  function playVideo(el) {
    if (!el || el.getAttribute('data-playing') === '1') return;
    var yt = el.getAttribute('data-yt');
    var fb = el.getAttribute('data-fb');
    var src = yt
      ? 'https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=1&rel=0&modestbranding=1&playsinline=1'
      : 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(fb || '') + '&show_text=false&autoplay=1';
    el.setAttribute('data-playing', '1');
    el.classList.add('playing');
    el.innerHTML = '<iframe src="' + esc(src) + '" title="فيديو الموهبة" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('.tl-vid-play') : null;
    if (!b) return;
    ev.preventDefault();
    playVideo(b.parentNode);
  }, false);

  /* ---------- زرار الصفحة الشخصية ---------- */
  function pageBtn(e, extra) {
    var u = String(e.page || '').trim();
    if (!/^https?:\/\//i.test(u)) return '';
    var host = u.replace(/^https?:\/\//i, '').split('/')[0].replace(/^www\./i, '');
    return '<a class="tl-page-btn' + (extra ? ' ' + extra : '') + '" href="' + esc(u) + '" target="_blank" rel="noopener nofollow">' +
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/><path d="M19 14.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6.5A1.5 1.5 0 0 1 5 5h4.5"/></svg>' +
      '<span>صفحته الشخصية' + (host ? ' · ' + esc(host) : '') + '</span></a>';
  }

  /* ---------- اللوجو (نفس شكل كارت النشاط) ---------- */
  /* أيقونة الموهبة: قلم ريشة بدل الحرف الأول.
     الحرف الأول كان بيطلع ملتبس في المربع الصغير (همزة «إ» بتتقري علامة تعجب)،
     والأيقونة أوضح وثابتة مع أي اسم. */
  function icon(size) {
    return '<span class="logo-ph"><svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M4.2 19.8c0-5.6 2.6-11.4 8.4-13.6 2.9-1.1 5.9-1.1 6.9 0 1 1 1 3.9-.1 6.8-2.2 5.7-7.9 8.3-13.5 8.3z"/>' +
    '<path d="M4.4 19.6l6.8-6.8"/></svg></span>';
  }
  function logoHtml(e, cls) {
    var ph = icon(cls === 'lg' ? 42 : 26);
    if (e.logo) {
      var src = imgSrc(e.logo);
      return '<span class="biz-logo ' + cls + '" data-ph="' + esc(ph) + '">' +
        '<img src="' + esc(cls === 'lg' ? src : thumbSrc(e.logo)) + '" data-full="' + esc(src) + '" alt="' +
        esc('صورة ' + e.name) + '" loading="lazy" decoding="async" ' +
        'onerror="if(this.dataset.full&&this.src.indexOf(this.dataset.full)<0){this.onerror=null;this.src=this.dataset.full}else{this.parentNode.innerHTML=this.parentNode.dataset.ph}">' +
        '</span>';
    }
    return '<span class="biz-logo ' + cls + '">' + ph + '</span>';
  }

  /* ---------- المعرض: صورة كبيرة + شريط مصغرات (نفس أصناف الأنشطة) ---------- */
  function galBtn(e, p, i, cls, label) {
    var th = (e.thumbs && e.thumbs[i]) || thumbSrc(p);
    var fit = e.fit === 'contain' ? ' fit-contain' : '';
    return '<button class="' + cls + fit + '" type="button" data-gal="' + i + '" data-full="' + esc(imgSrc(p)) + '" aria-label="' + esc(label) + '">' +
      '<img src="' + esc(th) + '" data-full="' + esc(imgSrc(p)) + '" alt="' + esc(e.name + ' — صورة ' + (i + 1)) +
      '" loading="lazy" decoding="async" onerror="if(this.dataset.full){this.onerror=null;this.src=this.dataset.full}">' +
      '</button>';
  }
  function galleryHtml(e) {
    var photos = (e.photos || []).filter(Boolean);
    if (!photos.length) return '';
    var lead = galBtn(e, photos[0], 0, 'g-lead', 'تكبير صورة ' + e.name);
    var strip = photos.length > 1
      ? '<div class="g-strip">' + photos.map(function (p, i) {
          return galBtn(e, p, i, 'g-t', 'صورة ' + (i + 1) + ' من ' + photos.length);
        }).join('') + '</div>'
      : '';
    return '<div class="g-gal">' + lead + strip + '</div>';
  }

  /* ---------- الكارت ---------- */
  function cardHtml(e) {
    var page = pageBtn(e);
    return '<div class="entry tl-entry" data-id="' + esc(e.id) + '">' +
      '<div class="e-head" data-open="' + esc(e.id) + '">' + logoHtml(e, 'sm') +
        '<div class="e-title"><h3>' + esc(e.name) + '</h3>' +
          '<span class="tag">' + esc(e.talent || e.kind || 'موهبة') + '</span>' +
          (e.verified ? '<span class="v-badge">✔ معتمد</span>' : '') +
        '</div></div>' +
      (e.area ? '<div class="meta"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> ' + esc(e.area) + '</div>' : '') +
      (e.sub ? '<div class="meta">' + esc(e.sub) + '</div>' : '') +
      galleryHtml(e) +
      videoHtml(e) +
      '<div class="tl-cta">' +
        page +
        '<button class="more" data-open="' + esc(e.id) + '">التفاصيل والصور ‹</button>' +
      '</div>' +
      '</div>';
  }

  /* ---------- نافذة التفاصيل: نفس نافذة الدليل ---------- */
  var items = [];
  function openDetail(id) {
    var e = items.filter(function (x) { return x.id === id; })[0];
    var body = document.getElementById('dir-modal-body');
    var modal = document.getElementById('dir-modal');
    if (!e || !body || !modal) return;
    var photos = (e.photos || []).filter(Boolean);
    var gallery = photos.length
      ? '<h4>الصور</h4><div class="gallery">' + photos.map(function (p) {
          return '<img class="' + (e.fit === 'contain' ? 'fit-contain' : '') + '" src="' + esc(imgSrc(p)) + '" alt="' + esc(e.name) + '" loading="lazy" decoding="async" data-zoom="' + esc(imgSrc(p)) + '">';
        }).join('') + '</div>'
      : '<div class="no-photos"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M4 8.5h3.2l1.8-2.5h6l1.8 2.5H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.2"/></svg> لسه مفيش صور لـ ' + esc(e.name) + '.</div>';
    var page = pageBtn(e, 'lg');
    body.innerHTML =
      '<div class="d-head">' + logoHtml(e, 'lg') + '<div><h2>' + esc(e.name) + '</h2>' +
        '<span class="tag">' + esc(e.talent || e.kind || 'موهبة') + '</span></div></div>' +
      (e.about ? '<div class="d-about">' + esc(e.about) + '</div>' : '') +
      (e.area ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> ' + esc(e.area) + '</p>' : '') +
      (page ? '<p class="d-line">' + page + '</p>' : '') +
      videoHtml(e, true) +
      (e.updated ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/></svg> آخر تحديث: ' + esc(fmtDate(e.updated)) + '</p>' : '') +
      gallery;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  box.addEventListener('click', function (ev) {
    if (ev.target.closest('.g-gal [data-gal]')) return;
    if (ev.target.closest('.tl-vid-play') || ev.target.closest('.tl-page-btn')) return;
    var b = ev.target.closest('[data-open]');
    if (b) { ev.preventDefault(); openDetail(b.getAttribute('data-open')); }
  });

  fetch(DATA_URL, { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      items = ((d && d.items) || []).filter(function (x) { return x && x.id; });
      var wrap = box.closest('.card');
      if (!items.length) { box.hidden = true; if (wrap) wrap.hidden = true; return; }
      box.innerHTML = items.map(cardHtml).join('');
      box.hidden = false; if (wrap) wrap.hidden = false;
    })
    .catch(function () { box.hidden = true; var w = box.closest('.card'); if (w) w.hidden = true; });
})();

;
