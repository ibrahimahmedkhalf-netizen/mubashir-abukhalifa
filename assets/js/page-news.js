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
