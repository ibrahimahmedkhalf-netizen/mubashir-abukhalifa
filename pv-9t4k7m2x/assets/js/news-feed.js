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

  fetch('preview/data/news.json?t=' + Date.now(), { cache: 'no-store' })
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
