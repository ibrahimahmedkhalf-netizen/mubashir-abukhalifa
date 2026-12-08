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
        try { document.dispatchEvent(new CustomEvent('mb:area-counts')); } catch (e) {}
      })
      .catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
