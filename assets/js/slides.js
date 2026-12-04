/* slides.js: سلايد شو الرئيسية. الصور من data/data.json: slides[] */
(function () {
  'use strict';
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DELAY = 5200;
  let cur = 0, timer = null, n = 0, slides = [], paused = false;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function build(list) {
    const stage = document.getElementById('ss-stage');
    stage.innerHTML = list.map((s, i) => {
      const img = s.image
        ? '<div class="ss-bg" style="background-image:url(\'' + esc(s.image) + '\')"></div><img class="ss-img" src="' + esc(s.image) + '" alt="' + esc(s.title || '') + '"' + (i === 0 ? '' : ' loading="lazy"') + '>'
        : '<div class="ss-brand"><i></i><i></i><i></i></div>';
      const cta = s.goto ? '<button class="ss-cta" data-goto="' + esc(s.goto) + '">' + esc(s.cta || 'اعرف أكتر') + '</button>' : '';
      return '<figure class="ss-slide' + (i === 0 ? ' on' : '') + '" data-i="' + i + '" aria-hidden="' + (i === 0 ? 'false' : 'true') + '">' + img +
        '<figcaption><b>' + esc(s.title || '') + '</b><span>' + esc(s.caption || '') + '</span>' + cta + '</figcaption></figure>';
    }).join('');
    document.getElementById('ss-dots').innerHTML = list.map((_, i) => '<button aria-label="صورة ' + (i + 1) + '" data-d="' + i + '"><u></u></button>').join('');
  }

  function show(i, user) {
    const els = document.querySelectorAll('#ss-stage .ss-slide');
    const dots = document.querySelectorAll('#ss-dots button');
    cur = (i + n) % n;
    els.forEach((el, k) => { const on = k === cur; el.classList.toggle('on', on); el.setAttribute('aria-hidden', on ? 'false' : 'true'); });
    dots.forEach((d, k) => { d.classList.toggle('on', k === cur); d.classList.remove('run'); });
    void document.getElementById('ss-dots').offsetWidth;
    if (!reduce && n > 1 && !paused) dots[cur].classList.add('run');
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (reduce || n < 2 || paused) return;
    timer = setTimeout(() => show(cur + 1), DELAY);
  }

  function bind() {
    const box = document.getElementById('slideshow');
    document.getElementById('ss-dots').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) show(+b.dataset.d); });
    let x0 = null;
    box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; paused = true; clearTimeout(timer); document.querySelectorAll('#ss-dots .run').forEach((d) => d.classList.remove('run')); }, { passive: true });
    box.addEventListener('touchend', (e) => {
      const dx = (e.changedTouches[0].clientX - x0);
      paused = false;
      if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1)); else show(cur);
    }, { passive: true });
    document.addEventListener('visibilitychange', () => { paused = document.hidden; if (!paused) show(cur); else clearTimeout(timer); });
  }

  window.MBSlides = {
    init(list) {
      slides = (list || []).filter((s) => s && (s.image || s.title));
      const box = document.getElementById('slideshow');
      if (!slides.length) { box.classList.add('hidden'); return; }
      n = slides.length;
      build(slides);
      bind();
      show(0);
    }
  };
})();
