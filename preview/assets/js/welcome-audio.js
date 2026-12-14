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
