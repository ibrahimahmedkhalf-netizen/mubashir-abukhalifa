/* فتح لوحة التحكم بالضغط 7 مرات على اسم «إبراهيم خلف» — من غير أي إشارة على الشاشة */
(function () {
  var NEED = 7, WIN = 2500, taps = [];
  /* بوابة الحماية على Cloudflare Workers. الضغط ٧ مرات على اسم المؤسس بيفتح البوابة دي. */
  var GATE_URL = 'https://mb-gate.mubashir-abukhalifa.workers.dev/admin/';
  function bind() {
    var el = document.querySelector('.hero .founder b');
    if (!el) return;
    el.addEventListener('click', function () {
      var now = Date.now();
      taps.push(now);
      taps = taps.filter(function (t) { return now - t < WIN; });
      if (taps.length >= NEED) { taps = []; location.href = GATE_URL || 'admin.html'; }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
