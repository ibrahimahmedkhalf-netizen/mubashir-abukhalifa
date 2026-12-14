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
    fetch('preview/data/directory.json')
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
