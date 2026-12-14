/* splash.js — شاشة البداية: تظهر مع أول فتح، وتنزل لوحدها بعد لحظة قصيرة.
   مش بتقفل الصوت ولا بتلمس أي حاجة تانية، ومش بتظهر تاني في نفس الجلسة. */
(function () {
  'use strict';
  var el = document.getElementById('splash');
  if (!el) return;

  var KEY = 'mb_splash_seen';
  var seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; } catch (e) {}

  if (seen) { el.hidden = true; return; }

  var done = false;
  function close() {
    if (done) return;
    done = true;
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    el.classList.add('is-out');
    window.setTimeout(function () { el.hidden = true; }, 480);
  }

  /* تنزل لوحدها */
  window.setTimeout(close, 1900);

  /* أو أول لمسة/كليك/سكرول، من غير ما تمنع أي تفاعل */
  ['pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'].forEach(function (t) {
    window.addEventListener(t, function () {
      window.setTimeout(close, 220);
    }, { once: true, passive: true });
  });
})();
