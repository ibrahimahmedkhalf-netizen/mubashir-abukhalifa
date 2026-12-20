(function () {
  const ICON_PLAY = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M8 4.5 19.5 12 8 19.5z"/></svg>', ICON_PAUSE = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" style="vertical-align:-.15em;flex:none"><rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/></svg>', ICON_MUTE = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M10.5 5 6 9H3v6h3l4.5 4z"/><path d="m16 9.5 4.5 5M20.5 9.5l-4.5 5"/></svg>', ICON_SOUND = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M10.5 5 6 9H3v6h3l4.5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12"/></svg>';
  const items = document.querySelectorAll('.vid-item'); if (!items.length) return;
  const track = document.getElementById('vid-track');
  const dots = document.querySelectorAll('#vid-dots button');
  const manual = new Map();
  function sync(it) {
    const v = it.querySelector('video');
    it.querySelector('.vid-play').innerHTML = v.paused ? ICON_PLAY : ICON_PAUSE;
    it.querySelector('.vid-sound').innerHTML = v.muted ? ICON_MUTE : ICON_SOUND;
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
