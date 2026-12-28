/* talents-page-20261222.js — صفحة «مواهب بلدنا» (المرحلة ١).
   بتقرا data/talents.json وترسم: الإحصائيات الحقيقية، التصنيفات، البحث والفلاتر،
   الكروت، وصفحة الموهبة (?t=<id>) بصورها وروابطها.
   مفيش أي أرقام موبايل للمواهب ولا أزرار اتصال (قرار إبراهيم، ١٦ ديسمبر):
   «اطلب التواصل» بيروح لواتساب إدارة المنصة بس. */
(function () {
  'use strict';

  var DATA_URL = 'data/talents.json';
  var ADMIN_FALLBACK = '201287796297';
  var NL = String.fromCharCode(10);
  var DIAC = new RegExp('[' + String.fromCharCode(0x064B) + '-' + String.fromCharCode(0x065F) + String.fromCharCode(0x0670) + ']', 'g');
  var SPACES = new RegExp('[ ' + String.fromCharCode(9, 10, 13) + ']+', 'g');
  var admin = ADMIN_FALLBACK;
  var DATA = null;
  var CATS = [];
  var state = { q: '', cat: 'all', area: 'all', level: 'all', flags: {}, sort: 'new' };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s || '')
      .replace(DIAC, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ـ/g, '').replace(SPACES, ' ')
      .toLowerCase().trim();
  }
  function isHttp(u) { return u.indexOf('http://') === 0 || u.indexOf('https://') === 0; }
  function catName(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i].name;
    return '';
  }
  function itemCat(e) {
    if (e.category) return e.category;
    if (e.kind === 'دينية') return 'religious';
    return '';
  }
  function photoOf(e) {
    return (e.thumbs && e.thumbs[0]) || (e.photos && e.photos[0]) || '';
  }
  function waUrl(msg) { return 'https://wa.me/' + admin + '?text=' + encodeURIComponent(msg); }

  function loadAdmin() {
    try {
      fetch('data/data.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var p = d && d.settings && (d.settings.waLink || d.settings.phone1);
          var n = String(p || '').replace(/[^0-9]/g, '');
          if (n) { if (n.indexOf('00') === 0) n = n.slice(2); if (n.charAt(0) === '0') n = '2' + n; admin = n; }
        })
        .catch(function () { });
    } catch (e) { }
  }

  function matches(e) {
    if (state.cat !== 'all' && itemCat(e) !== state.cat) return false;
    if (state.area !== 'all' && (e.area || '') !== state.area) return false;
    if (state.level !== 'all' && (e.level || '') !== state.level) return false;
    if (state.flags.work && !e.work) return false;
    if (state.flags.training && !e.training) return false;
    if (state.flags.events && !e.events) return false;
    if (state.q) {
      var hay = norm([e.name, e.talent, e.about, e.area, catName(itemCat(e)), e.sub, e.kind].join(' '));
      var words = norm(state.q).split(' ');
      for (var i = 0; i < words.length; i++) if (words[i] && hay.indexOf(words[i]) < 0) return false;
    }
    return true;
  }

  function sorted(list) {
    var out = list.slice();
    out.sort(function (a, b) {
      if (state.sort === 'featured') {
        var f = (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
        if (f) return f;
      }
      var da = String(a.updated || ''), db = String(b.updated || '');
      return db > da ? 1 : (db < da ? -1 : 0);
    });
    return out;
  }

  function renderStats(items) {
    var box = $('tp-stats');
    if (!box) return;
    var cats = {}, areas = {};
    items.forEach(function (e) {
      var c = itemCat(e); if (c) cats[c] = 1;
      if (e.area) areas[norm(e.area)] = 1;
    });
    box.innerHTML =
      '<div class="tp-stat"><b>' + items.length + '</b><span>موهبة منشورة</span></div>' +
      '<div class="tp-stat"><b>' + Object.keys(cats).length + '</b><span>تصنيف فيه مواهب</span></div>' +
      '<div class="tp-stat"><b>' + Object.keys(areas).length + '</b><span>قرية ومنطقة</span></div>';
    box.hidden = false;
  }

  function renderChips(items) {
    var box = $('tp-cats');
    if (!box) return;
    var used = {};
    items.forEach(function (e) { var c = itemCat(e); if (c) used[c] = (used[c] || 0) + 1; });
    var html = '<button class="tp-chip" type="button" data-cat="all" aria-pressed="' + (state.cat === 'all') + '">كل المواهب</button>';
    CATS.forEach(function (c) {
      if (!used[c.id]) return;
      html += '<button class="tp-chip" type="button" data-cat="' + esc(c.id) + '" aria-pressed="' + (state.cat === c.id) + '">' +
        esc(c.name) + ' (' + used[c.id] + ')</button>';
    });
    box.innerHTML = html;
    Array.prototype.forEach.call(box.querySelectorAll('.tp-chip'), function (b) {
      b.addEventListener('click', function () { state.cat = b.getAttribute('data-cat'); renderChips(items); renderList(); });
    });
  }

  function renderAreas(items) {
    var sel = $('tp-area');
    if (!sel) return;
    var seen = {}, list = [];
    items.forEach(function (e) { var a = (e.area || '').trim(); if (a && !seen[norm(a)]) { seen[norm(a)] = 1; list.push(a); } });
    list.sort();
    var html = '<option value="all">كل القرى والمناطق</option>';
    list.forEach(function (a) { html += '<option value="' + esc(a) + '">' + esc(a) + '</option>'; });
    sel.innerHTML = html;
    sel.value = state.area;
  }

  function renderLevels(items) {
    var sel = $('tp-level');
    if (!sel) return;
    var levels = (DATA && DATA.levels) || ['مبتدئ', 'متوسط', 'متقدم', 'محترف'];
    var used = {};
    items.forEach(function (e) { if (e.level) used[e.level] = 1; });
    var html = '<option value="all">كل المستويات</option>';
    levels.forEach(function (l) { if (used[l]) html += '<option value="' + esc(l) + '">' + esc(l) + '</option>'; });
    sel.innerHTML = html;
    sel.value = state.level;
  }

  function cardHtml(e) {
    var id = e.id;
    var ph = photoOf(e);
    var img = ph
      ? '<img src="' + esc(ph) + '" alt="' + esc(e.name) + '" loading="lazy" decoding="async">'
      : '<div class="tp-ph-letter">' + esc((e.name || '؟').charAt(0)) + '</div>';
    var tags = '';
    if (e.verified) tags += '<span class="tp-tag ok">✓ معتمد</span>';
    if (e.age_group === 'أطفال') tags += '<span class="tp-tag soft">موهبة صغيرة</span>';
    var meta = [];
    if (e.area) meta.push('<span>' + esc(e.area) + '</span>');
    if (e.level) meta.push('<i>' + esc(e.level) + '</i>');
    return '<article class="tp-card">' +
      '<a class="tp-ph' + (e.fit === 'contain' ? ' fit' : '') + '" href="?t=' + encodeURIComponent(id) + '" aria-label="' + esc(e.name) + '">' + img + '</a>' +
      '<div class="tp-tx"><div class="tp-tags">' + tags + '</div>' +
      '<h3><a href="?t=' + encodeURIComponent(id) + '">' + esc(e.name) + '</a></h3>' +
      (meta.length ? '<div class="tp-meta">' + meta.join(' · ') + '</div>' : '') +
      (e.about ? '<p>' + esc(e.about) + '</p>' : '') +
      '<a class="tp-open" href="?t=' + encodeURIComponent(id) + '">الملف كامل ‹</a>' +
      '</div></article>';
  }

  function renderList() {
    var items = (DATA && DATA.items) || [];
    var out = sorted(items.filter(matches));
    var grid = $('tp-grid');
    var empty = $('tp-empty');
    var count = $('tp-count');
    if (!grid) return;
    if (count) {
      var anyFilter = state.q || state.cat !== 'all' || state.area !== 'all' || state.level !== 'all' ||
        state.flags.work || state.flags.training || state.flags.events;
      count.innerHTML = out.length === items.length
        ? 'كل المواهب المنشورة: ' + items.length
        : 'النتايج: ' + out.length + ' من ' + items.length +
          (anyFilter ? ' <button class="tp-reset" type="button" id="tp-reset">مسح الفلاتر</button>' : '');
      var rb = $('tp-reset');
      if (rb) rb.addEventListener('click', resetFilters);
    }
    if (!items.length) {
      grid.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        empty.innerHTML = '<b>لسه مفيش مواهب منشورة</b><span>أول موهبة تنشر هتظهر هنا. تقدر تضيف موهبتك دلوقتي.</span>' +
          '<a class="btn btn-gold" href="register-talent.html">أضف موهبتك</a>';
      }
      return;
    }
    if (!out.length) {
      grid.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        empty.innerHTML = '<b>مفيش نتايج بالمواصفات دي</b><span>جرّب كلمة تانية أو امسح الفلاتر.</span>' +
          '<a class="btn btn-gold" href="register-talent.html">أضف موهبتك</a>';
      }
      return;
    }
    if (empty) empty.hidden = true;
    grid.innerHTML = out.map(cardHtml).join('');
  }

  function resetFilters() {
    state.q = ''; state.cat = 'all'; state.area = 'all'; state.level = 'all';
    state.flags = {}; state.sort = 'new';
    var q = $('tp-q'); if (q) q.value = '';
    var s = $('tp-sort'); if (s) s.value = 'new';
    var a = $('tp-area'); if (a) a.value = 'all';
    var l = $('tp-level'); if (l) l.value = 'all';
    Array.prototype.forEach.call(document.querySelectorAll('.tp-flag'), function (b) { b.setAttribute('aria-pressed', 'false'); });
    renderChips((DATA && DATA.items) || []);
    renderList();
  }

  var LB = { list: [], i: 0 };
  function lbShow() {
    var ov = $('tp-lb');
    if (!ov) return;
    ov.querySelector('.tp-lb-img').src = LB.list[LB.i];
    var c = ov.querySelector('.tp-lb-count');
    if (c) c.textContent = (LB.i + 1) + ' / ' + LB.list.length;
  }
  function lbOpen(list, i) {
    LB.list = list; LB.i = i;
    var ov = $('tp-lb');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'tp-lb';
      ov.className = 'tp-lb';
      ov.innerHTML = '<button class="tp-lb-x" type="button">اقفل</button>' +
        '<button class="tp-lb-prev" type="button">‹</button>' +
        '<img class="tp-lb-img" alt="صورة الموهبة">' +
        '<button class="tp-lb-next" type="button">›</button>' +
        '<span class="tp-lb-count"></span>';
      document.body.appendChild(ov);
      ov.querySelector('.tp-lb-x').addEventListener('click', function () { ov.hidden = true; });
      ov.querySelector('.tp-lb-prev').addEventListener('click', function () { LB.i = (LB.i - 1 + LB.list.length) % LB.list.length; lbShow(); });
      ov.querySelector('.tp-lb-next').addEventListener('click', function () { LB.i = (LB.i + 1) % LB.list.length; lbShow(); });
      ov.addEventListener('click', function (e) { if (e.target === ov) ov.hidden = true; });
    }
    ov.hidden = false;
    lbShow();
  }

  function worksTitle(cat) {
    if (cat === 'writing' || cat === 'science' || cat === 'teach') return 'نماذج من أعماله';
    if (cat === 'media' || cat === 'art' || cat === 'crafts' || cat === 'pro') return 'معرض أعماله';
    return 'أعماله';
  }
  function worksHtml(e, gal) {
    var cat = itemCat(e);
    var textFirst = (cat === 'writing' || cat === 'science' || cat === 'teach');
    var vid = '';
    if (isHttp(e.video || '')) {
      var vurl = e.video;
      var vposter = (e.thumbs && e.thumbs[0]) || (e.photos && e.photos[0]) || '';
      if (/\.(mp4|webm|m4v)(\?|#|$)/i.test(vurl)) {
        vid = '<video controls playsinline preload="metadata"' + (vposter ? ' poster="' + esc(vposter) + '"' : '') +
          ' style="width:100%;max-width:560px;border-radius:14px;display:block;margin:0 0 14px;background:#000">' +
          '<source src="' + esc(vurl) + '" type="video/mp4">' +
          '<a class="tp-video-btn" href="' + esc(vurl) + '" target="_blank" rel="noopener nofollow">▶ شاهد الفيديو</a></video>';
      } else {
        vid = '<a class="tp-video-btn" href="' + esc(vurl) + '" target="_blank" rel="noopener nofollow">▶ شاهد الفيديو</a>';
      }
    }
    var smp = samplesHtml(e);
    var h = vid ? '<div class="tp-works"><h3>فيديو</h3>' + vid + '</div>' : '';
    var title, body;
    if (smp) { title = worksTitle(cat); body = textFirst ? (smp + gal) : (gal + smp); }
    else if (gal) { title = 'معرض الصور'; body = gal; }
    else { title = worksTitle(cat); body = ''; }
    if (body) h += '<div class="tp-works"><h3>' + title + '</h3>' + body + '</div>';
    return h;
  }

  function samplesHtml(e) {
    var arr = (e.samples || []).filter(function (x) { return x && x.text; });
    if (!arr.length) return '';
    var h = '';
    arr.forEach(function (x, i) {
      var id = 'smp-' + i;
      h += '<article class="tp-sample"><h4>' + esc(x.title || ('نموذج ' + (i + 1))) + '</h4>';
      h += '<p class="tp-sample-tx" id="' + id + '">' + esc(x.text) + '</p>';
      h += '<button class="tp-more" type="button" data-target="' + id + '">اقرأ الباقي</button></article>';
    });
    return h;
  }

  function arDate(v) {
    var m = String(v || '').split('-');
    if (m.length !== 3) return v || '';
    var months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    var mi = parseInt(m[1], 10) - 1;
    if (mi < 0 || mi > 11) return v;
    return parseInt(m[2], 10) + ' ' + months[mi] + ' ' + m[0];
  }
  function findItem(id) {
    var items = (DATA && DATA.items) || [];
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }

  function shareRow(e, url) {
    var msg = (e.name || '') + ' — ' + (e.talent || '') + NL + url;
    return '<div class="tp-share">' +
      '<a href="https://wa.me/?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">واتساب</a>' +
      '<a href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '" target="_blank" rel="noopener">فيسبوك</a>' +
      '<a href="https://t.me/share/url?url=' + encodeURIComponent(url) + '" target="_blank" rel="noopener">تيليجرام</a>' +
      '<button type="button" id="tp-copy" data-url="' + esc(url) + '">انسخ اللينك</button>' +
      '</div>';
  }

  function renderDetail(e) {
    var box = $('tp-detail');
    var list = $('tp-list');
    if (!box) return;
    if (list) list.hidden = true;
    var hero = $('tp-hero'); if (hero) hero.hidden = true;
    var url = location.origin + location.pathname + '?t=' + encodeURIComponent(e.id);
    var photos = (e.photos || []).filter(Boolean);
    var thumbs = (e.thumbs || []);
    var gal = '';
    if (photos.length) {
      gal = '<div class="tp-gal' + (e.fit === 'contain' ? ' fit' : '') + (photos.length === 1 ? ' single' : '') + '">';
      photos.forEach(function (p, i) {
        var t = thumbs[i] || p;
        gal += '<a href="' + esc(p) + '" target="_blank" rel="noopener"><img src="' + esc(t) + '" alt="' + esc(e.name) + ' ' + (i + 1) + '" loading="lazy" decoding="async"></a>';
      });
      gal += '</div>';
    }
    var tags = '';
    if (e.talent) tags += '<span class="tp-tag">' + esc(e.talent) + '</span>';
    if (e.verified) tags += '<span class="tp-tag ok">✓ معتمد</span>';
    if (e.age_group === 'أطفال') tags += '<span class="tp-tag soft">موهبة صغيرة</span>';
    if (e.featured) tags += '<span class="tp-tag soft">موهبة مختارة</span>';

    var rows = '';
    function row(k, v) { if (v) rows += '<div class="tp-row"><b>' + k + '</b><span>' + esc(v) + '</span></div>'; }
    row('التصنيف', catName(itemCat(e)));
    row('التخصص', e.sub);
    row('المنطقة', e.area);
    row('المستوى', e.level);
    row('سنين الخبرة', e.years ? (e.years + ' سنة') : '');
    row('متاحة للعمل', e.work ? 'أيوه' : '');
    row('بتقدم تدريب', e.training ? 'أيوه' : '');
    row('بتقبل فعاليات', e.events ? 'أيوه' : '');
    row('نطاق العمل', e.scope);
    row('آخر تحديث', arDate(e.updated));

    var links = '';
    function link(u, label) {
      if (!u || !isHttp(u)) return;
      links += '<a href="' + esc(u) + '" target="_blank" rel="noopener nofollow">' + label + '</a>';
    }
    link(e.video, '▶ الفيديو');
    link(e.page, 'الصفحة الشخصية');
    link(e.facebook, 'فيسبوك');
    link(e.instagram, 'إنستجرام');
    link(e.youtube, 'يوتيوب');
    link(e.tiktok, 'تيك توك');

    var contact = 'طلب تواصل مع موهبة — مواهب بلدنا' + NL + 'الموهبة: ' + (e.name || '') + NL + 'التخصص: ' + (e.talent || '') + NL + 'الرابط: ' + url;
    box.innerHTML = '<a class="tp-back" href="talents.html">‹ كل المواهب</a>' +
      '<div class="tp-profile">' +
      '<div class="tp-tags">' + tags + '</div>' +
      '<h1 class="tp-pname">' + esc(e.name) + '</h1>' +
      '<div class="tp-ptalent">' + esc(e.talent || '') + '</div>' +
      '<div class="tp-pmeta">' + (e.area ? '<span>' + esc(e.area) + '</span>' : '') + (e.level ? '<span>' + esc(e.level) + '</span>' : '') + '</div>' +
      (e.about ? '<p class="tp-about">' + esc(e.about) + '</p>' : '') +
      worksHtml(e, gal) +
      (rows ? '<div class="tp-rows">' + rows + '</div>' : '') +
      (links ? '<div class="tp-links">' + links + '</div>' : '') +
      shareRow(e, url) +
      '<div class="tp-cta-box"><b>عايز تتواصل مع الموهبة؟</b>' +
      '<span>المنصة بتوصّل الطلب للإدارة، والإدارة بتتواصل مع صاحب الموهبة. مفيش أرقام بتتنشر على المنصة.</span>' +
      '<a class="btn btn-gold" target="_blank" rel="noopener" href="' + esc(waUrl(contact)) + '">اطلب التواصل</a></div>' +
      '</div>';
    box.hidden = false;
    document.title = (e.name || 'موهبة') + ' | مواهب بلدنا';
    var cp = $('tp-copy');
    if (cp) cp.addEventListener('click', function () {
      var u = cp.getAttribute('data-url') || '';
      function done() { cp.textContent = 'اتنسخ ✓'; setTimeout(function () { cp.textContent = 'انسخ اللينك'; }, 1800); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, done);
      else {
        var ta = document.createElement('textarea');
        ta.value = u; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (err) { }
        document.body.removeChild(ta); done();
      }
    });
    Array.prototype.forEach.call(box.querySelectorAll('.tp-gal a'), function (a, i) {
      a.addEventListener('click', function (ev) { ev.preventDefault(); lbOpen(photos, i); });
    });
    Array.prototype.forEach.call(box.querySelectorAll('.tp-more'), function (b) {
      b.addEventListener('click', function () {
        var p2 = $(b.getAttribute('data-target'));
        if (!p2) return;
        var open = p2.className.indexOf('open') >= 0;
        p2.className = 'tp-sample-tx' + (open ? '' : ' open');
        b.textContent = open ? 'اقرأ الباقي' : 'اقفل';
      });
    });
    window.scrollTo(0, 0);
  }

  function bindControls() {
    var q = $('tp-q');
    if (q) {
      var t = null;
      q.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () { state.q = q.value; renderList(); }, 140);
      });
    }
    var area = $('tp-area');
    if (area) area.addEventListener('change', function () { state.area = area.value; renderList(); });
    var lvl = $('tp-level');
    if (lvl) lvl.addEventListener('change', function () { state.level = lvl.value; renderList(); });
    var srt = $('tp-sort');
    if (srt) srt.addEventListener('change', function () { state.sort = srt.value; renderList(); });
    Array.prototype.forEach.call(document.querySelectorAll('.tp-flag'), function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-flag');
        state.flags[k] = !state.flags[k];
        b.setAttribute('aria-pressed', state.flags[k] ? 'true' : 'false');
        renderList();
      });
    });
  }

  function init() {
    if (!$('tp-grid')) return;
    loadAdmin();
    bindControls();
    fetch(DATA_URL, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('data'); return r.json(); })
      .then(function (d) {
        DATA = d || {};
        CATS = DATA.categories || [];
        var items = DATA.items || [];
        renderStats(items);
        renderChips(items);
        renderAreas(items);
        renderLevels(items);
        renderList();
        var m = location.search.match(/[?&]t=([^&]+)/);
        if (m) {
          var e = findItem(decodeURIComponent(m[1]));
          if (e) renderDetail(e);
        }
      })
      .catch(function () {
        var box = $('tp-empty');
        if (box) {
          box.hidden = false;
          box.innerHTML = '<b>تعذّر تحميل بيانات المواهب</b><span>جرّب تحديث الصفحة. لو المشكلة مستمرة، الكروت المنشورة تحت لسه ظاهرة.</span>';
        }
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
