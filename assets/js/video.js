(function () {
  const items = document.querySelectorAll('.vid-item'); if (!items.length) return;
  const track = document.getElementById('vid-track');
  const dots = document.querySelectorAll('#vid-dots button');
  const manual = new Map();
  function sync(it) {
    const v = it.querySelector('video');
    it.querySelector('.vid-play').textContent = v.paused ? '▶' : '❚❚';
    it.querySelector('.vid-sound').textContent = v.muted ? '🔇' : '🔊';
  }
  function play(it) {
    const v = it.querySelector('video');
    if (!v.src) v.src = v.dataset.src;
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  }
  items.forEach((it) => {
    const v = it.querySelector('video');
    it.querySelector('.vid-play').addEventListener('click', () => { manual.set(it, true); if (v.paused) play(it); else v.pause(); });
    it.querySelector('.vid-sound').addEventListener('click', () => {
      if (v.muted) { items.forEach((o) => { if (o !== it) o.querySelector('video').muted = true; sync(o); }); }
      v.muted = !v.muted; if (!v.muted) { manual.set(it, true); play(it); } sync(it);
    });
    v.addEventListener('play', () => sync(it)); v.addEventListener('pause', () => sync(it));
    sync(it);
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const it = e.target, v = it.querySelector('video');
      if (e.isIntersecting) { if (!manual.get(it)) play(it); } else if (v.src) { v.pause(); v.muted = true; sync(it); }
    }), { threshold: 0.6 });
    items.forEach((it) => io.observe(it));
  }
  function idx() { const w = track.clientWidth; return Math.round(Math.abs(track.scrollLeft) / w); }
  track.addEventListener('scroll', () => { const i = idx(); dots.forEach((d, k) => d.classList.toggle('on', k === i)); }, { passive: true });
  dots.forEach((d, k) => d.addEventListener('click', () => { track.scrollTo({ left: (document.dir === 'rtl' || getComputedStyle(track).direction === 'rtl' ? -1 : 1) * k * track.clientWidth, behavior: 'smooth' }); }));
})();
