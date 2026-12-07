/* news-mount.js — بيحط منشورات صفحة «مباشر من أبوخليفة» على فيسبوك (data/news.json)
   فوق قسم الأخبار في الرئيسية وفي تبويب الأخبار. إضافة بس: مبيشيلش أي خبر موجود
   ومبيغيّرش data.json. المصدر ولينك البوست وتاريخه ظاهرين مع كل منشور. */
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function day(iso) {
    try { return new Date(iso).toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return ''; }
  }
  function src(n) {
    return '<span class="nb-src">المصدر: ' + (n.url ? '<a href="' + esc(n.url) + '" target="_blank" rel="noopener nofollow">' + esc(n.source_name) + '</a>' : esc(n.source_name)) + '</span>';
  }
  function big(n) {
    return '<article class="news-big">' +
      (n.image ? '<div class="nb-img"><img src="' + esc(n.image) + '" alt="" loading="lazy"></div>' : '') +
      '<div class="nb-body"><span class="nb-date">' + esc(day(n.published_at)) + '</span>' +
      '<h3>' + esc(n.title) + '</h3><p>' + esc(n.body).replace(/\n/g, '<br>') + '</p>' + src(n) + '</div></article>';
  }
  function small(n) {
    return '<div class="post"><div class="date">' + esc(day(n.published_at)) + '</div><h3>' + esc(n.title) + '</h3><p>' +
      esc(n.body).replace(/\n/g, '<br>') + '</p>' + (n.image ? '<img src="' + esc(n.image) + '" alt="" loading="lazy">' : '') + src(n) + '</div>';
  }
  fetch('data/news.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (list) {
      list = (list || []).filter(function (n) { return n && n.status !== 'pending' && n.title && n.url; });
      if (!list.length) return;
      list.sort(function (a, b) { return new Date(b.published_at) - new Date(a.published_at); });
      var tries = 0;
      var iv = setInterval(function () {
        tries++;
        var box = document.getElementById('posts');
        if (box && !box.querySelector('[data-page-posts]') && box.innerHTML.indexOf('جاري التحميل') < 0) {
          clearInterval(iv);
          var wrap = document.createElement('div');
          wrap.setAttribute('data-page-posts', '1');
          wrap.innerHTML = '<h3 class="sub-h">من صفحة مباشر من أبوخليفة</h3>' + list.map(small).join('');
          box.insertBefore(wrap, box.firstChild);
          var feat = document.getElementById('news-feature');
          if (feat && !feat.querySelector('[data-page-posts]')) {
            var f = document.createElement('div');
            f.setAttribute('data-page-posts', '1');
            f.innerHTML = big(list[0]);
            feat.insertBefore(f, feat.firstChild);
          }
        }
        if (tries > 40) clearInterval(iv);
      }, 150);
    })
    .catch(function () {});
})();
