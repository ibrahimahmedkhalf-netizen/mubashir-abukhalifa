/* سلايدر متحرك: بيتحرك لوحده وبيتوقف لما تسحبه بإيدك أو تقف عليه */
(function () {
  'use strict';
  document.querySelectorAll('[data-marquee]').forEach(function (el) {
    var paused = false, resumeTimer = null, dir = -1, last = 0;
    el.setAttribute('dir', 'ltr');
    function step(t) {
      if (!paused && t - last > 16) {
        last = t;
        var max = el.scrollWidth - el.clientWidth;
        if (max > 4) {
          el.scrollLeft += dir * 0.7;
          if (el.scrollLeft <= 0) { el.scrollLeft = 0; dir = 1; }
          if (el.scrollLeft >= max - 1) { el.scrollLeft = max; dir = -1; }
        }
      }
      requestAnimationFrame(step);
    }
    function hold() { paused = true; if (resumeTimer) clearTimeout(resumeTimer); }
    function release() { if (resumeTimer) clearTimeout(resumeTimer); resumeTimer = setTimeout(function () { paused = false; }, 1200); }
    el.addEventListener('pointerdown', hold);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('touchstart', hold, { passive: true });
    el.addEventListener('touchend', release);
    el.addEventListener('mouseenter', hold);
    el.addEventListener('mouseleave', release);
    requestAnimationFrame(step);
  });
})();
