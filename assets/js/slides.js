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
        ? '<div class="ss-bg" data-bg="' + esc(s.image) + '"></div><img class="ss-img" ' + (i === 0 ? 'src="' + esc(s.image) + '"' : 'data-src="' + esc(s.image) + '"') + ' alt="' + esc(s.title || '') + '>'
        : '<div class="ss-brand"><i></i><i></i><i></i></div>';
      const cta = s.goto ? '<button class="ss-cta" data-goto="' + esc(s.goto) + '">' + esc(s.cta || 'اعرف أكتر') + '</button>' : '';
      const hasCap = !!(s.title || s.caption || s.goto);
      return '<figure class="ss-slide' + (i === 0 ? ' on' : '') + (hasCap ? ' has-cap' : '') + '" data-i="' + i + '" aria-hidden="' + (i === 0 ? 'false' : 'true') + '">' + img +
        (hasCap ? '<figcaption><b>' + esc(s.title || '') + '</b><span>' + esc(s.caption || '') + '</span>' + cta + '</figcaption>' : '') + '</figure>';
    }).join('');
    document.getElementById('ss-dots').innerHTML = list.map((_, i) => '<button aria-label="صورة ' + (i + 1) + '" data-d="' + i + '"><u></u></button>').join('');
  }

  function show(i, user) {
    const els = document.querySelectorAll('#ss-stage .ss-slide');
    const dots = document.querySelectorAll('#ss-dots button');
    cur = (i + n) % n;
    [cur, (cur + 1) % n].forEach((k) => { const b = document.querySelector('#ss-stage .ss-slide[data-i="' + k + '"] .ss-bg'); if (b && b.dataset.bg) { b.style.backgroundImage = 'url(' + b.dataset.bg + ')'; b.dataset.bg = ''; } const im = document.querySelector('#ss-stage .ss-slide[data-i="' + k + '"] img'); if (im) { if (!im.getAttribute('src') && im.dataset.src) im.src = im.dataset.src; im.loading = 'eager'; } });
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
      const t = new Date(); const today = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
      /* slide.until = آخر يوم يظهر فيه (للتهاني المؤقتة) */
      slides = (list || []).filter((s) => s && (s.image || s.title) && (!s.until || s.until >= today));
      const box = document.getElementById('slideshow');
      if (!slides.length) { box.classList.add('hidden'); return; }
      n = slides.length;
      build(slides);
      bind();
      show(0);
    }
  };
})();
