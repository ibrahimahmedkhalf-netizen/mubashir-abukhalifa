/* أسعار وطقس مباشر — بيقرا data/prices.json (بيتحدث يوميًا من نفس مصدر الحي)
   والطقس من open-meteo لنفس إحداثيات الحي. لو النت قطع، الأرقام المكتوبة في الصفحة تفضل زي ما هي. */
(function () {
  'use strict';
  var fmt = function (n) { try { return Number(n).toLocaleString('ar-EG'); } catch (e) { return String(n); } };

  function set(id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; }

  fetch(new URL('../data/prices.json', document.currentScript.src).href + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (p) {
      if (p.gold && p.gold.k21) set('v-gold', fmt(p.gold.k21) + ' ج');
      if (p.usd) {
        var rate = p.usd.sell || p.usd.buy;
        if (rate) set('v-usd', Number(rate).toFixed(2) + ' ج');
      }
      if (p.poultry && p.poultry.consumer_low) {
        set('v-poultry', fmt(p.poultry.consumer_low) + '–' + fmt(p.poultry.consumer_high) + ' ج');
      }
      var stamp = document.getElementById('prices-updated');
      if (stamp && p.updated) stamp.textContent = 'آخر تحديث: ' + p.updated;
    })
    .catch(function () {});

  fetch('https://api.open-meteo.com/v1/forecast?latitude=30.762065&longitude=32.253147&current=temperature_2m,weather_code&timezone=Africa%2FCairo', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      var c = j && j.current;
      if (!c) return;
      var codes = { 0: 'صحو', 1: 'صحو غالبًا', 2: 'غيوم متفرقة', 3: 'غائم', 45: 'شبورة', 48: 'شبورة', 51: 'رذاذ', 61: 'مطر خفيف', 63: 'مطر', 65: 'مطر غزير', 80: 'زخات مطر', 95: 'عاصفة رعدية' };
      var label = codes[c.weather_code] || 'طقس';
      set('v-weather', label + ' ' + Math.round(c.temperature_2m) + '°');
    })
    .catch(function () {});
})();

/* فيديوهات: مش بيتحمّل أي فيديو غير لما الزائر يدوس */
document.addEventListener('click', function (ev) {
  var b = ev.target.closest ? ev.target.closest('.vid-play') : null;
  if (!b) return;
  var box = b.closest('.vid-box'); if (!box) return;
  var v = box.querySelector('video'); if (!v) return;
  if (!v.getAttribute('src')) v.setAttribute('src', box.getAttribute('data-src') || '');
  b.style.display = 'none';
  var p = box.querySelector('.vid-poster'); if (p) p.style.display = 'none';
  v.hidden = false;
  var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
});

/* الثيم: فاتح/غامق — الافتراضي غامق، والاختيار محفوظ في المتصفح */
(function () {
  var K = 'mb_theme';
  function get() { try { return localStorage.getItem(K) || 'dark'; } catch (e) { return 'dark'; } }
  function paint() {
    var b = document.getElementById('theme-btn');
    if (b) b.setAttribute('aria-pressed', get() === 'light' ? 'true' : 'false');
  }
  function wire() {
    paint();
    var b = document.getElementById('theme-btn');
    if (!b || b.dataset.wired) return;
    b.dataset.wired = '1';
    b.addEventListener('click', function () {
      var next = get() === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(K, next); } catch (e) {}
      document.documentElement.setAttribute('data-theme', next);
      paint();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();

/* إطار فيسبوك: عرض ثابت 340 (أقل من 500 اللي فيسبوك بتحسبه) عشان مايتقصّش على الموبايل */
(function () {
  var W = 340, H = 560;
  function fit() {
    var f = document.querySelector('.fb-frame');
    if (!f) return;
    var wrap = f.parentNode;
    var avail = Math.max(300, Math.round(wrap.clientWidth));
    var w = Math.min(500, avail);
    if (!f.getAttribute('src') && f.dataset.fb) {
      f.setAttribute('src', 'https://www.facebook.com/plugins/page.php?href=' + f.dataset.fb +
        '&tabs=timeline&width=' + w + '&height=' + H + '&small_header=true&adapt_container_width=false&hide_cover=false&show_facepile=false');
    }
    f.style.width = w + 'px';
    f.style.height = H + 'px';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fit); else fit();
  window.addEventListener('resize', function () { setTimeout(fit, 250); });
})();

/* محتوى بيتقرا من JSON وقت التحميل: أرقام الطوارئ، الخطط، الفيديوهات
   (لو الملف مش موجود بيفضل المحتوى المطبوع في الصفحة زي ما هو) */
(function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function getJSON(u) { return fetch(u + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  var hot = document.querySelector('[data-hot]');
  if (hot) getJSON('data/hotlines.json').then(function (j) {
    if (!j || !j.items || !j.items.length) return;
    var order = [], groups = {};
    j.items.forEach(function (h) {
      var g = h.group || 'خدمات';
      if (!groups[g]) { groups[g] = []; order.push(g); }
      groups[g].push(h);
    });
    hot.innerHTML = order.map(function (g) {
      return '<div class="hot-group"><h3>' + esc(g) + '</h3><div class="hot-row">' +
        groups[g].map(function (h) {
          return '<a class="hot" href="tel:' + esc(h.num) + '"><b>' + esc(h.num) + '</b><span>' + esc(h.label) + '</span></a>';
        }).join('') + '</div></div>';
    }).join('');
  });

  var plans = document.querySelector('[data-plans]');
  if (plans) getJSON('data/plans.json').then(function (j) {
    if (!j || !j.items || !j.items.length) return;
    plans.innerHTML = j.items.map(function (p) {
      var feats = (p.features || []).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
      return '<article class="card plan"><h3>' + esc(p.name) + '</h3>' +
        '<div class="plan-price">' + esc(p.price) + ' <small>/ ' + esc(p.unit) + '</small></div>' +
        '<ul class="plan-feats">' + feats + '</ul>' +
        '<a class="btn btn-ghost" href="https://wa.me/201287796297?text=' + encodeURIComponent('استفسار عن ' + (p.name || '')) + '" target="_blank" rel="noopener">استفسر على واتساب</a></article>';
    }).join('');
  });

  var vids = document.querySelector('[data-videos]');
  if (vids) getJSON('data/videos.json').then(function (j) {
    if (!j || !j.items || !j.items.length) return;
    vids.innerHTML = j.items.map(function (v) {
      var k = esc(v.key), t = esc(v.title);
      return '<div class="vid-card"><div class="vid-box" data-src="assets/video/' + k + '.mp4">' +
        '<img class="vid-poster" src="assets/video/' + k + '.jpg" alt="' + t + '" loading="lazy" decoding="async">' +
        '<button class="vid-play" type="button" aria-label="تشغيل ' + t + '"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></button>' +
        '<video class="vid-el" controls playsinline preload="none" hidden></video></div><p class="vid-tt">' + t + '</p></div>';
    }).join('');
  });
})();

/* التقييمات: بتتقري من data/reviews.json وقت التحميل — اللي حالته pending أو rejected مابيظهرش */
(function () {
  var box = document.querySelector('.rv-box[data-reviews]');
  if (!box) return;
  var BASE = (function () {
    var sc = document.currentScript;
    try { return sc ? new URL('../', sc.src).href : ''; } catch (e) { return ''; }
  })();
  var id = box.getAttribute('data-reviews');
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function stars(n) { n = Math.max(0, Math.min(5, Math.round(+n || 0))); return new Array(n + 1).join('\u2605') + new Array(6 - n).join('\u2606'); }
  fetch(BASE + 'data/reviews.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !j.reviews) return;
    var list = j.reviews.filter(function (r) { return r.entry === id && r.status !== 'pending' && r.status !== 'rejected'; });
    var live = box.querySelector('.rv-live');
    if (!live) return;
    if (!list.length) { live.innerHTML = '<p class="muted">لسه مفيش تقييمات منشورة للنشاط ده.</p>'; return; }
    var sum = list.reduce(function (a, r) { return a + (+r.stars || 0); }, 0), avg = sum / list.length;
    live.innerHTML = '<div class="rv-avg"><b>' + avg.toFixed(1) + '</b><span class="rv-stars-txt">' + stars(avg) + '</span>' +
      '<i>' + list.length + ' تقييم منشور</i></div><div class="rv-list">' + list.map(function (r) {
        return '<div class="rv-item">' + (r.name ? '<b class="rv-n">' + esc(r.name) + '</b>' : '') +
          '<span class="rv-s">' + stars(r.stars) + '</span>' +
          (r.text ? '<p>' + esc(r.text) + '</p>' : '') +
          (r.date ? '<i>' + esc(r.date) + '</i>' : '') + '</div>';
      }).join('') + '</div>';
  }).catch(function () {});
})();

/* منيو الموبايل: فتح/قفل قائمة التنقل */
(function () {
  var btn = document.getElementById('nav-toggle');
  var nav = document.getElementById('mb-nav') || document.querySelector('.navrow');
  if (!btn || !nav) return;
  function setOpen(open) {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  btn.addEventListener('click', function (e) {
    e.preventDefault();
    setOpen(!nav.classList.contains('open'));
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.navlink')) setOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setOpen(false);
  });
  /* النقر خارج القائمة يقفلها (كان ناقص) */
  document.addEventListener('click', function (e) {
    if (!nav.classList.contains('open')) return;
    if (nav.contains(e.target) || btn.contains(e.target)) return;
    setOpen(false);
  });
})();

/* المواهب: بتتقرا من data/talents.json — الصفحة المستقلة بتتحدث لوحدها */
(function () {
  var box = document.querySelector('[data-talents]');
  if (!box) return;
  fetch('data/talents.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !j.items || !j.items.length) return;
    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    box.innerHTML = j.items.map(function (it) {
      var img = (it.photos && it.photos[0]) || (it.thumbs && it.thumbs[0]) || '';
      return '<article class="card tal-card"><div class="tal-ph"><img src="' + esc(img) + '" alt="' + esc(it.name) + '" loading="lazy" decoding="async"></div>' +
        '<div class="tal-tx"><span class="dtag">' + esc(it.kind) + '</span><h3>' + esc(it.name) + '</h3>' +
        '<div class="tal-talent">' + esc(it.talent) + '</div><div class="tal-area">' + esc(it.area) + '</div><p>' + esc(it.about) + '</p></div></article>';
    }).join('');
  }).catch(function () {});
})();

/* زر «رجوع» — فوق تحت الهيدر في كل صفحة داخلية (مش الرئيسية).
   بيرجع للصفحة اللي قبلها، ولو مفيش تاريخ بيرجع للرئيسية. في RTL السهم ناحية اليمين. */
(function () {
  var path = location.pathname;
  if (/\/$/.test(path) || /\/index\.html$/.test(path)) return;
  if (document.querySelector('.mb-backbar')) return;

  var style = document.createElement('style');
  style.textContent =
    '.mb-backbar{position:sticky;z-index:40;padding:8px 12px 2px;display:flex;justify-content:flex-end;pointer-events:none;background:transparent}' +
    '.mb-back{pointer-events:auto;display:inline-flex;align-items:center;gap:6px;background:rgba(10,30,71,.94);color:#fff;' +
    'border:1px solid rgba(212,175,55,.6);border-radius:999px;padding:7px 14px;font:800 .9rem/1 "Cairo",system-ui,sans-serif;' +
    'cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.35);-webkit-tap-highlight-color:transparent}' +
    '.mb-back:hover,.mb-back:focus-visible{background:rgba(18,46,100,.98);outline:2px solid rgba(212,175,55,.55);outline-offset:2px}' +
    '.mb-back svg{width:16px;height:16px;flex:0 0 auto}' +
    '@media(max-width:520px){.mb-back{padding:6px 12px;font-size:.86rem}}' +
    '@media print{.mb-backbar{display:none!important}}';
  document.head.appendChild(style);

  var bar = document.createElement('div');
  bar.className = 'mb-backbar';
  bar.innerHTML = '<button type="button" class="mb-back" aria-label="رجوع للصفحة السابقة">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M9 5l7 7-7 7"/></svg><span>رجوع</span></button>';

  var header = document.querySelector('header');
  var main = document.querySelector('main');
  if (main && main.parentNode) main.parentNode.insertBefore(bar, main);
  else if (header && header.parentNode) header.parentNode.insertBefore(bar, header.nextSibling);
  else document.body.insertBefore(bar, document.body.firstChild);

  function place() {
    var h = header ? Math.round(header.getBoundingClientRect().height) : 56;
    var sticky = false;
    try { sticky = header && getComputedStyle(header).position === 'sticky'; } catch (e) { }
    bar.style.top = (sticky ? h : 0) + 'px';
  }
  place();
  window.addEventListener('resize', place);
  window.addEventListener('orientationchange', place);

  function home() {
    var a = document.querySelector('.hd-logo');
    var href = a && a.getAttribute('href');
    if (href) return href;
    return /\/project\//.test(path) ? '../index.html' : 'index.html';
  }

  bar.querySelector('.mb-back').addEventListener('click', function () {
    var same = false;
    try { same = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) { same = false; }
    if (same && history.length > 1) { history.back(); return; }
    location.href = home();
  });
})();
