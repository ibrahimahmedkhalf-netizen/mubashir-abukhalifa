/* ux-nav.js — تنقّل أسهل في المنصة (إضافة بس، مفيش أي تغيير في أي حاجة موجودة)
   ١) أول ما تختار قسم/تصنيف، الصفحة تنزل على النتايج نفسها بدل ما الترويسة تاخد الشاشة.
   ٢) زرار الرجوع في المتصفح يرجّعك لنفس التاب اللي كنت فيه بنفس موضع السكرول.

   مابيلمسش أي محتوى: بيقرا الحالة من الـDOM بس، وبيستخدم نفس دالة goTab الموجودة.
   الذاكرة في sessionStorage لكل تاب، مش في history.state، لأن goTab نفسه بيعمل
   replaceState للرابط وده بيمسح أي حالة محفوظة. */
(function () {
  'use strict';

  var OFFSET = 56;      /* مسافة صغيرة فوق النتايج عشان سطر العنوان يبان */
  var MEM = 'mbScroll:';
  var lastSave = 0;

  function tabOf() {
    var el = document.querySelector('.tab.active');
    return el ? el.id : '';
  }

  function slug(id) { return String(id || '').replace(/^tab-/, ''); }

  function listY() {
    var list = document.getElementById('dir-list');
    if (!list) return -1;
    var r = list.getBoundingClientRect();
    return Math.max(0, Math.round(r.top + window.pageYOffset - OFFSET));
  }

  /* الموقع فيه html{scroll-behavior:smooth}، فبنقصّها لحظة القفزة عشان
     مايحصلش تعارض بين أكتر من تمرير في نفس الوقت */
  function jumpTo(y) {
    if (typeof y !== 'number' || y < 0) return;
    var de = document.documentElement;
    var prev = de.style.scrollBehavior;
    de.style.scrollBehavior = 'auto';
    try { window.scrollTo(0, y); } catch (e) {}
    de.style.scrollBehavior = prev;
  }

  function nudgeTo(y) {
    [0, 120, 300, 600, 950].forEach(function (d) {
      setTimeout(function () {
        if (Math.abs(window.pageYOffset - y) > 4) jumpTo(y);
      }, d);
    });
  }

  /* ---------- الذاكرة: سكرول كل تاب ---------- */

  var mem = {};
  var settlingUntil = 0;

  function saveScroll(tab) {
    var t = tab || tabOf();
    if (!t) return;
    mem[t] = Math.round(window.pageYOffset);
    try { sessionStorage.setItem(MEM + t, String(mem[t])); } catch (e) {}
  }

  function savedScroll(tab) {
    if (typeof mem[tab] === 'number') return mem[tab];
    var v = 0;
    try { v = parseInt(sessionStorage.getItem(MEM + tab) || '0', 10) || 0; } catch (e) { v = 0; }
    mem[tab] = v;
    return v;
  }

  /* بنوقف التسجيل لحظة تغيير التاب، لأن التطبيق بينقل التاب وبعدين بيرجّع
     السكرول لأول الصفحة بحركة، فممكن نسجّل رقم غلط في اللحظة دي */
  function settle(ms) { settlingUntil = Date.now() + (ms || 900); }

  window.addEventListener('pagehide', function () { settle(0); saveScroll(tabOf()); });

  /* ---------- ١) القسم يفتح على النتايج ---------- */

  function landOnResults() {
    [90, 300, 650, 1000].forEach(function (d) {
      setTimeout(function () {
        /* لو المستخدم ساب تاب الأقسام قبل ما التمرير ينفّذ، مانلمسش الصفحة */
        if (tabOf() !== 'tab-dir') return;
        var y = listY();
        if (y < 0) return;
        if (Math.abs(window.pageYOffset - y) > 8) jumpTo(y);
      }, d);
    });
  }

  /* شيب قسم/تخصص، إعادة ضبط، أو شيل بحث سريع (capture عشان الشيب بيتعاد رسمه فورًا) */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('#dir-chips [data-cat], #dir-specs [data-spec], #dir-reset, [data-clear-quick]')) landOnResults();
  }, true);

  /* اختصارات الأقسام في الرئيسية */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-sc]')) {
      setTimeout(landOnResults, 120);
      setTimeout(landOnResults, 560);
    }
  }, true);

  /* لينك قسم جاي من صفحة تانية: ?cat= أو ?cats= */
  function landOnSection() {
    var p;
    try { p = new URLSearchParams(location.search); } catch (e) { return false; }
    if (!p.get('cat') && !p.get('cats')) return false;
    setTimeout(landOnResults, 60);
    setTimeout(landOnResults, 500);
    return true;
  }

  /* ---------- ٢) الرجوع لنفس المكان ---------- */

  /* كل تنقّل بين التابات بيبقى له سجل في المتصفح، عشان «باك» يرجّع التاب
     اللي قبله بدل ما يخرج من الموقع */
  var lastPush = { id: '', at: 0 };
  function pushTab(id) {
    if (!id) return;
    /* نفس التاب بيتنادى عليه مرتين (كليك + goTab جوه التطبيق)، فبنمنع التكرار */
    var now = Date.now();
    if (lastPush.id === id && now - lastPush.at < 600) return;
    lastPush = { id: id, at: now };
    try {
      var url = location.pathname + location.search + '#' + slug(id);
      if (location.hash === '#' + slug(id)) return;
      history.pushState(null, '', url);
    } catch (e) {}
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var go = t.closest('[data-tab], [data-go]');
    if (!go) return;
    var target = go.getAttribute('data-tab') || go.getAttribute('data-go') || '';
    if (!target || target === tabOf()) return;
    saveScroll();
    settle();
    pushTab(target);
  }, true);

  function wrapGoTab() {
    if (!window.MB || typeof window.MB.goTab !== 'function' || window.MB.goTab.__mbWrapped) return;
    var orig = window.MB.goTab;
    var wrapped = function (id) {
      if (id && tabOf() && id !== tabOf()) {
        saveScroll();
        settle();
        pushTab(id);
      }
      return orig.apply(this, arguments);
    };
    wrapped.__mbWrapped = true;
    window.MB.goTab = wrapped;
  }

  /* الرجوع/التقدّم: التطبيق بيغيّر التاب من الهاش، فبنسيب له لحظة وبعدين
     نرجّع سكرول التاب اللي وصلنا له */
  function restoreHere() {
    settle(1200);
    setTimeout(function () {
      var tab = tabOf();
      var y = savedScroll(tab);
      settle(900);
      if (y > 0) nudgeTo(y);
    }, 220);
  }
  window.addEventListener('popstate', restoreHere);
  window.addEventListener('hashchange', restoreHere);

  function boot() {
    wrapGoTab();
    /* أول تحميل: نخلي للصفحة الحالية هاش بتاعها، عشان «باك» يلاقي تاب يرجّع له */
    try {
      var cur = tabOf();
      if (cur && !location.hash) history.replaceState(history.state, '', '#' + slug(cur));
    } catch (e) {}
    if (!landOnSection()) {
      var y = savedScroll(tabOf());
      if (y > 40) nudgeTo(y);
    }
    setTimeout(wrapGoTab, 400);
    setTimeout(wrapGoTab, 1200);
  }

  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);
})();
