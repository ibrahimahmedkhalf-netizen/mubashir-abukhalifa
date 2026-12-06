/* شاشة الفتح: بابين بيتفتحوا من النص ويبان اللوجو — مرة واحدة في الجلسة، والضغط بيتخطاها. */
(function () {
  var el = document.getElementById('mb-splash');
  if (!el || !document.documentElement.classList.contains('mb-intro')) return;
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hold = rm ? 900 : 2500, gap = rm ? 250 : 320;
  var done = false, t1, t2;
  function finish() {
    if (done) return;
    done = true;
    clearTimeout(t1); clearTimeout(t2);
    el.classList.add('out');
    t2 = setTimeout(function () {
      document.documentElement.classList.remove('mb-intro');
      if (el.parentNode) el.parentNode.removeChild(el);
    }, gap);
  }
  function skip() { finish(); }
  el.addEventListener('pointerdown', skip, { passive: true });
  el.addEventListener('touchstart', skip, { passive: true });
  el.addEventListener('click', skip);
  window.addEventListener('keydown', skip);
  window.addEventListener('pagehide', finish);
  try { sessionStorage.setItem('mb_intro', String(Date.now())); } catch (e) {}
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { if (!done) el.classList.add('go'); });
  });
  t1 = setTimeout(finish, hold);
})();
