/* فتح لوحة التحكم بالضغط 7 مرات على اسم «إبراهيم خلف» — من غير أي إشارة على الشاشة */
(function () {
  var NEED = 7, WIN = 2500, taps = [];
  /* بوابة الحماية على Cloudflare Workers. الضغط ٧ مرات على اسم المؤسس بيفتح البوابة دي. */
  var GATE_URL = 'https://mb-gate.mubashir-abukhalifa.workers.dev/admin/';
  function onTap() {
    var now = Date.now();
    taps.push(now);
    taps = taps.filter(function (t) { return now - t < WIN; });
    if (taps.length >= NEED) { taps = []; location.href = GATE_URL || 'admin.html'; }
  }
  function bindEl(el) {
    if (!el || el.__tap7) return;
    el.__tap7 = 1;
    el.addEventListener('click', onTap);
  }
  function bind() {
    /* اسم المؤسس بقى <span class="fd-name"> بعد تعديل الهيدر — بنربط عليه هو كمان،
       وبنرجّع للـ<b> القديم كاحتياط لو رجع التصميم القديم في أي صفحة. */
    bindEl(document.querySelector('.hero .founder .fd-name'));
    bindEl(document.querySelector('.hero .founder b'));
    bindEl(document.querySelector('.founder .fd-name'));
    /* 7 ضغطات على اسم المنصة نفسه فوق برضه بتفتح البوابة (إضافة، مش بديل) */
    bindEl(document.getElementById('site-title'));
    bindEl(document.querySelector('.hero #site-title'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
