/* ack-20261218.js — الإقرار وإخلاء المسؤولية مطوي ورا رابط.
   الافتراضي مقفول، والزر بيفتح/يقفل الصندوق، والتشيك بوكس لسه إجباري. */
(function () {
  'use strict';
  function init() {
    var btns = document.querySelectorAll('.ack-btn');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('data-ack-on') === '1') continue;
      btns[i].setAttribute('data-ack-on', '1');
      btns[i].addEventListener('click', function () {
        var box = document.getElementById(this.getAttribute('data-ack'));
        if (!box) return;
        var open = box.hidden;
        box.hidden = !open;
        this.setAttribute('aria-expanded', open ? 'true' : 'false');
        var a = this.querySelector('.ack-arrow');
        if (a) a.textContent = open ? '\u2303' : '\u2304';
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
