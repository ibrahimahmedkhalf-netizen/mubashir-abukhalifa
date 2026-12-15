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
  var adsCard = document.getElementById('ads-marquee-card');
  var usdCard = document.getElementById('usd-card');
  if (adsCard && usdCard && usdCard.parentNode && usdCard.nextElementSibling !== adsCard) {
    try { usdCard.parentNode.insertBefore(adsCard, usdCard.nextSibling); } catch (e) {}
  }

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
      try { on.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {}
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
