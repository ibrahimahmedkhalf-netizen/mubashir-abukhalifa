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

  fetch('preview/data/news.json?t=' + Date.now(), { cache: 'no-store' })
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
