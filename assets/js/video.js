(function () {
  const v = document.getElementById('vid-el'); if (!v) return;
  const pb = document.getElementById('vid-play'), sb = document.getElementById('vid-sound');
  let loaded = false, manual = false;
  function load() { if (!loaded) { v.src = v.dataset.src; loaded = true; } }
  function play() { load(); const p = v.play(); if (p && p.catch) p.catch(() => {}); }
  function sync() { pb.textContent = v.paused ? '▶' : '❚❚'; sb.textContent = v.muted ? '🔇' : '🔊'; }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { if (!manual) play(); } else if (loaded) v.pause();
    }), { threshold: 0.5 }).observe(v);
  }
  pb.addEventListener('click', () => { manual = true; if (v.paused) play(); else v.pause(); });
  sb.addEventListener('click', () => { v.muted = !v.muted; if (!v.muted) { manual = true; play(); } sync(); });
  v.addEventListener('play', sync); v.addEventListener('pause', sync);
  sync();
})();
