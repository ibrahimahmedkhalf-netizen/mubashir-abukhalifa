/* bundle js: 2 files, generated 2026-12-16 */
/* ==== splash.js ==== */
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

;
/* ==== welcome-audio.js ==== */
/* welcome-audio.js — صوت الترحيب من غير شاشة ترحيب.
   بيحاول يشغل assets/audio/welcome.m4a أول ما الصفحة تفتح، مرة واحدة في الجلسة (زي الأول).
   لو المتصفح منع الأوتوبلاي، بيشتغل على أول لمسة أو مفتاح أو سكرول، ومن غير أي حاجة تظهر للمستخدم.
   مفيش أي عنصر مرئي هنا: الصفحة بتفتح عادي على الرئيسية على طول. */
(function () {
  'use strict';

  var au = document.getElementById('sp-voice');
  if (!au) return;

  var KEY = 'mb_welcomed';
  var spoke = false;
  var armed = false;

  function once() {
    try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function mark() {
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
  }

  function speak() {
    if (spoke) return;
    try {
      au.currentTime = 0;
      var p = au.play();
      if (p && typeof p.then === 'function') {
        p.then(function () { spoke = true; mark(); disarm(); }).catch(function () { arm(); });
      } else {
        spoke = true;
        mark();
        disarm();
      }
    } catch (e) {
      arm();
    }
  }

  function onGesture() { speak(); }

  function arm() {
    if (armed || spoke) return;
    armed = true;
    ['pointerdown', 'touchstart', 'keydown', 'scroll', 'click'].forEach(function (t) {
      window.addEventListener(t, onGesture, { capture: true, passive: true });
    });
  }

  function disarm() {
    if (!armed) return;
    armed = false;
    ['pointerdown', 'touchstart', 'keydown', 'scroll', 'click'].forEach(function (t) {
      window.removeEventListener(t, onGesture, true);
    });
  }

  if (once()) return;

  speak();   /* محاولة فورية مع فتح الصفحة */
  arm();     /* ولو اتمنع: أول لمسة، من غير أي ضغطة دخول */
})();

;
