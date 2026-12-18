/* هيدر صغير: اللوجو ثابت + اسم القسم اللي إنت فيه دلوقتي.
   في الرئيسية بيظهر بعد ما تعدّي الترويسة الكبيرة، وفي أي قسم/تاب تاني بيظهر على طول. */
(function () {
  'use strict';
  var bar = document.getElementById('minihead');
  var name = document.getElementById('mh-name');
  if (!bar || !name) return;

  function tabLabel(id) {
    var btn = document.querySelector('[data-tab="' + id + '"]');
    var t = btn ? (btn.textContent || '').trim() : '';
    if (!t) {
      var sec = document.getElementById(id);
      var h = sec ? sec.querySelector('h2, h1') : null;
      t = h ? (h.textContent || '').trim() : '';
    }
    return t;
  }

  function activeId() {
    var t = document.querySelector('.tab.active');
    return t && t.id ? t.id : '';
  }

  function sync() {
    var id = activeId();
    var isHome = !id || id === 'tab-home';
    var label = isHome ? 'الرئيسية' : tabLabel(id);
    if (label && name.textContent !== label) name.textContent = label;
    var show = !isHome || window.scrollY > 240;
    bar.classList.toggle('on', show);
    /* في أي قسم/تاب تاني: الترويسة الكبيرة بتتشال خالص، ويفضل الهيدر الصغير بس */
    document.body.classList.toggle('in-section', !isHome);
  }

  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-tab],[data-goto],[data-go]')) setTimeout(sync, 80);
  });
  if ('MutationObserver' in window) {
    new MutationObserver(function () { setTimeout(sync, 0); })
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  sync();
})();
