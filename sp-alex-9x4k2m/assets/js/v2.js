/* v2.js — إضافات المرحلة 2 و3: شريط الأخبار العاجلة، شريط تنقّل مع النزول،
   بحث الواجهة، وتذييل الصفحة. كل حاجة هنا زيادة على الموجود، ومفيش وظيفة قديمة اتلمست. */
(function () {
  'use strict';

  var NAV = [
    { tab: 'tab-home', label: 'الرئيسية' },
    { tab: 'tab-news', label: 'الأخبار' },
    { tab: 'tab-dir', label: 'الأقسام' },
    { tab: 'tab-reg', label: 'سجّل' },
    { tab: 'tab-studio', label: 'التصميم' },
    { tab: 'tab-ai', label: 'المساعد' },
    { tab: 'tab-contact', label: 'تواصل' }
  ];

  function goTab(id) {
    var b = document.querySelector('.tabbar [data-tab="' + id + '"]');
    if (b) b.click();
    else if (window.MB && window.MB.goTab) window.MB.goTab(id);
  }

  /* ---------- شريط الأخبار العاجلة ---------- */
  function initTicker(s) {
    var box = document.getElementById('mb-ticker');
    var txt = document.getElementById('mb-ticker-text');
    if (!box || !txt) return;
    var t = (s && (s.breaking || s.urgent)) || '';
    if (typeof t === 'string') t = t.trim();
    else t = '';
    if (!t) { box.hidden = true; return; }
    txt.textContent = t;
    box.hidden = false;
  }

  /* ---------- شريط التنقّل اللي بيظهر مع النزول ---------- */
  function initNav() {
    if (document.querySelector('.mb-nav')) return;
    var bar = document.createElement('div');
    bar.className = 'mb-nav';
    bar.setAttribute('role', 'navigation');
    bar.setAttribute('aria-label', 'تنقّل سريع');
    var links = NAV.map(function (n) {
      return '<button type="button" data-tab="' + n.tab + '">' + n.label + '</button>';
    }).join('');
    bar.innerHTML =
      '<a class="nv-brand" href="#"><picture style="display:contents"><source srcset="assets/img/brand/logo-transparent-256.webp" type="image/webp"><img src="assets/img/brand/logo-transparent-256.webp" alt=""></picture><span>مباشر من أبوخليفة</span></a>' +
      '<div class="nv-links">' + links + '</div>' +
      '<button class="nv-search" type="button" aria-label="بحث">🔍</button>';
    document.body.appendChild(bar);

    bar.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        goTab(b.dataset.tab);
        markActive(b.dataset.tab);
      });
    });
    var sb = bar.querySelector('.nv-search');
    if (sb) sb.addEventListener('click', function () { searchNow(''); });
    var brand = bar.querySelector('.nv-brand');
    if (brand) brand.addEventListener('click', function (ev) { ev.preventDefault(); goTab('tab-home'); window.scrollTo({ top: 0 }); });

    var last = 0;
    function onScroll() {
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      if (y > 340) bar.classList.add('on'); else bar.classList.remove('on');
      last = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function markActive(tab) {
    document.querySelectorAll('.mb-nav [data-tab]').forEach(function (b) {
      b.classList.toggle('on', b.dataset.tab === tab);
    });
  }

  /* ---------- البحث ---------- */
  function searchNow(q) {
    goTab('tab-dir');
    var input = document.getElementById('dir-q');
    if (input) {
      if (q) {
        input.value = q;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      setTimeout(function () {
        try { input.scrollIntoView({ behavior: 'smooth', block: 'center' }); input.focus({ preventScroll: true }); } catch (e) {}
      }, 320);
    }
  }

  function initHeroSearch() {
    var form = document.getElementById('hero-search');
    var input = document.getElementById('hero-q');
    if (!form || !input) return;
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      searchNow(input.value.trim());
    });
  }

  /* ---------- تذييل ---------- */
  function initFooter() {
    var y = document.getElementById('sf-year');
    if (y) y.textContent = String(new Date().getFullYear());
    document.querySelectorAll('.site-footer [data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { goTab(b.dataset.tab); });
    });
  }

  window.MBV2 = {
    init: function (settings, data) {
      initTicker(settings || {});
      initNav();
      initHeroSearch();
      initFooter();
    }
  };

  if (document.readyState !== 'loading') { initNav(); initHeroSearch(); initFooter(); }
  else document.addEventListener('DOMContentLoaded', function () { initNav(); initHeroSearch(); initFooter(); });
})();
