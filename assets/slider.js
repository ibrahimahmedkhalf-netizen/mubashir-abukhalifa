/* سلايدر متحرك: بيتحرك لوحده وبيتوقف لما تسحبه بإيدك أو تقف عليه */
(function () {
  'use strict';
  document.querySelectorAll('[data-marquee]').forEach(function (el) {
    var reverse = el.getAttribute('data-marquee') === 'reverse';
    var paused = false, resumeTimer = null, last = 0;
    /* الاتجاه: العادي بيبدأ من اليمين للشمال (dir = -1)، والعكسي بيبدأ من الشمال لليمين (dir = 1) */
    var dir = reverse ? 1 : -1;
    /* العكسي بيبدأ من أول الشريط، والعادي من آخره — عشان الاتنين يتحركوا في اتجاهين متعاكسين من أول لحظة */
    requestAnimationFrame(function () {
      var mx = el.scrollWidth - el.clientWidth;
      if (mx > 4) el.scrollLeft = reverse ? 0 : mx;
    });
    el.setAttribute('dir', 'ltr');
    function step(t) {
      if (!paused && t - last > 16) {
        last = t;
        var max = el.scrollWidth - el.clientWidth;
        if (max > 4) {
          el.scrollLeft += dir * 0.7;
          if (dir < 0 && el.scrollLeft <= 0) { el.scrollLeft = 0; dir = 1; }
          else if (dir > 0 && el.scrollLeft >= max) { el.scrollLeft = max; dir = -1; }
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
