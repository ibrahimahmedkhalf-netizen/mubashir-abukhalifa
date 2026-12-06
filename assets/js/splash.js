/* شاشة الفتح: العملة بتلف 3 ثواني، بعدها زووم والتطبيق يبان.
   بتشتغل مرة واحدة في الجلسة: أول فتح في الجلسة بس، وأي فتح بعده بيروح على التطبيق على طول.
   صوت الترحيب (2.6 ثانية) بيبدأ مع اللفة وبيخلص قبل الزووم.
   لو المتصفح منع الصوت التلقائي، بيتشغل على أول لمسة جوه نفس الـ 3 ثواني.
   سقف مطلق 3.4 ثانية: أي عطل أو بطء عمره ما بيحبس التطبيق. */
(function () {
  var el = document.getElementById('mb-splash');
  var html = document.documentElement;
  if (!el || !html.classList.contains('mb-intro')) return;

  var SPIN = 3000;       /* مدة اللفة */
  var CAP = 3400;        /* السقف المطلق */
  var ZOOM = 700;        /* مدة الزووم نفسه */
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rm) SPIN = 1200;

  var done = false, zoomTimer, killTimer, hardTimer;

  /* ---------- الصوت: محاولة فورية، وأول لمسة كخطة بديلة ---------- */
  var au = document.getElementById('sp-voice');
  var armed = false, spoke = false;

  function speak() {
    if (!au || spoke) return;
    try {
      au.currentTime = 0;
      var p = au.play();
      if (p && typeof p.then === 'function') { p.then(function () { spoke = true; }).catch(function () {}); }
      else { spoke = true; }
    } catch (e) {}
  }

  function onGesture() { disarm(); speak(); }

  function arm() {
    if (armed || !au) return;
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
  try {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'back_forward') { skip(); return; }
  } catch (e) {}

  /* أي لمسة بعد نص ثانية بتخطي اللفة */
  setTimeout(function () {
    if (done) return;
    ['pointerdown', 'touchstart', 'click'].forEach(function (t) {
      window.addEventListener(t, skip, { capture: true, passive: true, once: true });
    });
  }, 600);

  window.addEventListener('pagehide', zoomOut);

  speak();                                  /* مع بداية اللفة */
  arm();                                    /* ولو اتمنع: أول لمسة جوه الـ 3 ثواني */
  zoomTimer = setTimeout(zoomOut, SPIN);
  hardTimer = setTimeout(zoomOut, CAP);     /* شبكة أمان */
})();
