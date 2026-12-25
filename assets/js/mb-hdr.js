/* mb-hdr.js — component الترويسة الداخلية الموحّدة.
   الاستخدام: أول حاجة جوه <body>:
   <script src="assets/js/mb-hdr.js?v=20261261" data-title="الأخبار" data-sub="..." data-pill="..."></script>
   والصفحات اللي بتحمّل عنوانها بعدين تنادي: window.mbHdr.set({title:'...', pill:'...'}) */
(function () {
  'use strict';
  var cs = document.currentScript;
  var d = (cs && cs.dataset) || {};
  var LOGO = 'assets/img/royal/logo-final-600.webp?v=20261297';
  var state = { title: d.title || '', sub: d.sub || '', pill: d.pill || '' };

  /* div مش header: صفحات الأخبار عندها ستايل عام على header بيكسر الترويسة */
  var hdr = document.createElement('div');
  hdr.className = 'mb-h';
  hdr.setAttribute('role', 'banner');
  hdr.innerHTML =
    '<div class="mb-row1">' +
      '<a class="mb-back" href="index.html" aria-label="رجوع">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>' +
        'الرئيسية</a>' +
      '<a class="mb-logo" href="index.html" aria-label="مباشر من أبوخليفة — الرئيسية">' +
        '<img src="' + LOGO + '" width="600" height="429" alt="مباشر من أبوخليفة" decoding="async">' +
      '</a>' +
    '</div>' +
    '<div class="mb-row2"><h1 class="mb-ttl"></h1><span class="mb-pill" hidden></span><span class="mb-sub" hidden></span></div>';

  var ttlEl = hdr.querySelector('.mb-ttl');
  var subEl = hdr.querySelector('.mb-sub');
  var pillEl = hdr.querySelector('.mb-pill');

  function render() {
    ttlEl.textContent = state.title || (document.title || '').split('—')[0].trim();
    if (state.pill) {
      pillEl.textContent = state.pill; pillEl.hidden = false; subEl.hidden = true;
    } else if (state.sub) {
      subEl.textContent = state.sub; subEl.hidden = false; pillEl.hidden = true;
    } else {
      pillEl.hidden = true; subEl.hidden = true;
    }
  }

  /* الرجوع: يرجع للمكان اللي جيت منه جوه المنصة، ولو مفيش تاريخ يروح للرئيسية */
  var prevNav = 0;
  try {
    prevNav = parseInt(sessionStorage.getItem('mbNav') || '0', 10) || 0;
    sessionStorage.setItem('mbNav', String(prevNav + 1));
  } catch (e) { prevNav = 0; }

  hdr.querySelector('.mb-back').addEventListener('click', function (ev) {
    var ref = document.referrer || '', same = false;
    try { same = !!ref && new URL(ref).origin === location.origin; } catch (e2) { same = false; }
    if ((same || prevNav >= 1) && history.length > 1) { ev.preventDefault(); history.back(); }
  });

  /* الترويسة بتاخد عرض الشاشة كله حتى لو الصفحة فيها padding على body */
  function fullBleed() {
    var b = document.body;
    if (!b) return;
    var s = getComputedStyle(b);
    var pl = parseFloat(s.paddingLeft) || 0, pr = parseFloat(s.paddingRight) || 0, pt = parseFloat(s.paddingTop) || 0;
    if (s.display === 'flex' || s.display === 'grid') { hdr.style.alignSelf = 'stretch'; hdr.style.width = '100%'; }
    if (!pl && !pr && !pt) return;
    hdr.style.boxSizing = 'border-box';
    if (pl) { hdr.style.marginLeft = (-pl) + 'px'; hdr.style.width = 'calc(100% + ' + (pl + pr) + 'px)'; }
    if (pr) hdr.style.marginRight = (-pr) + 'px';
    if (pt) hdr.style.marginTop = (-pt) + 'px';
  }

  function mount() {
    document.body.insertBefore(hdr, document.body.firstChild);
    fullBleed();
    render();
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  window.mbHdr = {
    set: function (o) {
      o = o || {};
      if ('title' in o) state.title = o.title;
      if ('sub' in o) state.sub = o.sub;
      if ('pill' in o) state.pill = o.pill;
      render();
    }
  };
})();
