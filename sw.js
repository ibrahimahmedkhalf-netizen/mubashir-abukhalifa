const V = 'mubashir-v20261261';
const SHELL = ['assets/css/contrast.css?v=20261255', 'assets/css/gw-hero-20261217.css?v=20261252', 'assets/css/font-hybrid.css?v=20261248', './', 'assets/img/brand/logo-transparent-256.webp?v=20261226', 'assets/img/royal/logo-final-600.webp?v=20261226', 'assets/img/royal/logo-final-1200.webp?v=20261226', 'index.html', 'assets/img/ads/pattern-ibrahim.jpg', 'assets/icons/favicon-32.png', 'manifest.webmanifest', 'gallery.html', 'all-sections.html', 'search.html', 'edit.html', 'remove.html', 'craftsmen.html', 'about.html', 'privacy.html', 'install.html', 'assets/audio/welcome.m4a', 'assets/img/founder-portrait-512.webp?v=20261226', 'assets/img/eldameer-red-plate-soft.png', 'assets/img/royal/founder-royal-800.webp?v=20261226', 'assets/img/royal/seal-royal-260.png?v=20261226', 'assets/img/royal/logo-20261217-1024.webp?v=20261251', 'assets/img/royal/founder-ring-536.webp?v=20261252', 'assets/img/brand/splash-700.webp?v=20261226', 'assets/img/brand/logo-portrait-1024.webp?v=20261226', 'assets/icons/icon-192.png?v=20261226', 'assets/icons/icon-512.png?v=20261226', 'assets/img/royal/skyline.svg?v=20261226', 'data/talents.json', 'assets/css/b-css-0741bcae.css?v=0741bcae', 'assets/css/b-css-1c836bc2.css?v=1c836bc2', 'assets/css/b-css-55e32d2e.css?v=55e32d2e', 'assets/css/b-css-745d3342.css?v=745d3342', 'assets/css/b-css-81a58a94.css?v=81a58a94', 'assets/css/b-css-989235de.css?v=989235de', 'assets/css/b-css-9ee60c16.css?v=9ee60c16', 'assets/css/b-css-9f006d4e.css?v=9f006d4e', 'assets/css/b-css-a6e5c022.css?v=a6e5c022', 'assets/css/b-css-c32fd5a8.css?v=c32fd5a8', 'assets/css/b-css-c5cdfbcd.css?v=c5cdfbcd', 'assets/css/b-css-e497fd2a.css?v=e497fd2a', 'assets/css/quality.css?v=20261233', 'assets/js/b-js-fab654d6.js?v=fab654d6', 'assets/js/b-js-1b062c0c.js?v=1b062c0c', 'assets/js/b-js-d864b874.js?v=d864b874', 'assets/js/b-js-8d25b946.js?v=8d25b946', 'assets/js/b-js-a5c79da4.js?v=a5c79da4', 'assets/js/craftsmen.js?v=20261226', 'assets/js/joy-pages.js?v=20261226', 'assets/js/pwa-install.js?v=20261235', 'assets/js/share.js?v=20261226', 'assets/js/slides-hires.js?v=20261253', 'assets/css/violet-20261217.css?v=20261254', 'assets/css/news-cards-20261217.css?v=20261254', 'assets/js/news-cards.js?v=20261254', 'assets/css/mb-hdr.css?v=20261261', 'assets/js/mb-hdr.js?v=20261261', 'section.html'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (r.url.indexOf('api.github.com') >= 0) return; /* never touch GitHub API calls */
  const u = new URL(r.url);
  if (u.origin !== location.origin || /\.(mp4|webm)$/.test(u.pathname) || r.headers.has('range')) return;
  // data and pages: network first so news and approvals show up fast; cache when offline
  const fresh = /\/data\/|\.html$|\/$/.test(u.pathname);
  if (fresh) {
    e.respondWith(fetch(r).then((res) => { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); return res; }).catch(() => caches.match(r).then((m) => m || caches.match('index.html'))));
  } else {
    e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); } return res; })));
  }
});
