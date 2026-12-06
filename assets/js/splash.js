/* شاشة الفتح: العملة بتلف مدة الصوت، بعدها زووم والتطبيق يبان.
   الصوت بيتجرب على الفور؛ لو المتصفح منعه، اللفة بتقصر على 3 ثواني والتطبيق بيفتح عادي،
   والصوت بيتشغل على أول لمسة أو سكرول.
   سقف مطلق 6.2 ثانية: ملف بطيء أو صوت واقع عمره ما بيحبس التطبيق. */
(function () {
  var el = document.getElementById('mb-splash');
  if (!el) return;

  var html = document.documentElement;
  var SHORT = 3000;      /* لو الصوت متمنع أو فشل */
  var CAP = 7000;        /* السقف المطلق */
  var ZOOM = 700;        /* مدة الزووم نفسه */
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var done = false, zoomTimer, killTimer, hardTimer;
  var spinEnd = rm ? 1200 : SHORT;

  /* ---------- الصوت ---------- */
  var au = document.getElementById('sp-voice');
  var armed = false, spoke = false;

  function schedule() {
    clearTimeout(zoomTimer);
    zoomTimer = setTimeout(zoomOut, Math.max(400, spinEnd));
  }

  function extendToClip() {
    if (done || rm) return;
    var d = (au && au.duration && isFinite(au.duration)) ? au.duration * 1000 : 5800;
    spinEnd = Math.min(CAP, Math.round(d) + 150);
    schedule();
  }

  function speak() {
    if (!au || spoke) return;
    try {
      au.currentTime = 0;
      var p = au.play();
      if (p && typeof p.then === 'function') {
        p.then(function () { spoke = true; extendToClip(); }).catch(function () { arm(); });
      } else { spoke = true; extendToClip(); }
    } catch (e) { arm(); }
  }

  function onGesture() { disarm(); speak(); }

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

  /* ---------- الزووم والخروج ---------- */
  function zoomOut() {
    if (done) return;
    done = true;
    clearTimeout(zoomTimer); clearTimeout(hardTimer);
    el.classList.add('zoom');
    html.classList.add('sp-in');
    killTimer = setTimeout(function () {
      html.classList.remove('mb-intro');
      html.classList.remove('sp-in');
      if (el.parentNode) el.parentNode.removeChild(el);
    }, ZOOM + 60);
  }

  function skip() { if (!done) zoomOut(); }

  /* ---------- التشغيل ---------- */
  /* رجوع بزر الرجوع: من غير شاشة فتح، التطبيق على طول */
  try {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'back_forward') { skip(); return; }
  } catch (e) {}

  /* أي لمسة بعد نص ثانية بتخطي اللفة وتشغل الصوت فورًا */
  setTimeout(function () {
    if (done) return;
    ['pointerdown', 'touchstart', 'click'].forEach(function (t) {
      window.addEventListener(t, skip, { capture: true, passive: true, once: true });
    });
  }, 600);

  window.addEventListener('pagehide', zoomOut);

  speak();                  /* محاولة على الفور */
  arm();                    /* ولو اتمنع: أول لمسة أو سكرول بيشغله */
  schedule();               /* 3 ثواني، وبتتمدد لمدة المقطع لو الصوت اشتغل */
  hardTimer = setTimeout(zoomOut, CAP + 400);   /* شبكة أمان */
})();
