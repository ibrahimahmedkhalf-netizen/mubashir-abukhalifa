const V = 'mubashir-v20261217';
const SHELL = ['./', 'assets/img/logo-primary-256.webp?v=20261217', 'assets/img/brand/logo-transparent-256.webp?v=20261217', 'assets/img/royal/logo-final-600.webp?v=20261217', 'assets/img/royal/logo-final-1200.webp?v=20261217', 'index.html', 'assets/css/style.css?v=20261217', 'assets/css/dark.css?v=20261217', 'assets/js/directory.js?v=20261217', 'assets/js/app.js?v=20261217', 'assets/js/pwa-install.js?v=20261217', 'assets/css/offers.css?v=20261217', 'assets/img/ads/pattern-ibrahim.jpg', 'assets/css/home-widgets.css?v=20261217', 'assets/js/home-widgets.js?v=20261217', 'assets/js/store.js?v=20261217', 'assets/icons/favicon-32.png', 'manifest.webmanifest', 'assets/css/joy.css?v=20261217', 'assets/css/home-layout.css?v=20261217', 'assets/css/news-feed.css?v=20261217', 'assets/js/news-feed.js?v=20261217', 'assets/js/joy.js?v=20261217', 'assets/css/home2.css?v=20261217', 'assets/js/home2.js?v=20261217', 'assets/js/search-log.js?v=20261217', 'assets/css/share.css?v=20261217', 'assets/js/share.js?v=20261217', 'assets/js/ux-nav.js?v=20261217', 'assets/css/area.css?v=20261217', 'assets/css/hdr.css?v=20261217', 'assets/css/hdr2.css?v=20261217', 'assets/css/cat3d.css?v=20261217', 'assets/js/secret.js?v=20261217', 'assets/js/area.js?v=20261217', 'assets/js/welcome-audio.js?v=20261217', 'assets/js/people.js?v=20261217', 'gallery.html', 'all-sections.html', 'search.html', 'edit.html', 'remove.html', 'assets/css/joy-pages.css?v=20261217', 'assets/js/joy-pages.js?v=20261217', 'craftsmen.html', 'assets/css/craftsmen.css?v=20261217', 'assets/js/craftsmen.js?v=20261217', 'about.html', 'privacy.html', 'install.html', 'assets/audio/welcome.m4a', 'assets/css/founder-portrait.css?v=20261217', 'assets/css/splash.css?v=20261217', 'assets/js/splash.js?v=20261217', 'assets/img/founder-portrait-512.webp?v=20261217', 'assets/css/brand-lockup.css?v=20261217', 'assets/img/eldameer-red-plate-soft.png', 'assets/css/royal-header.css?v=20261217', 'assets/img/royal/founder-royal-800.webp?v=20261217', 'assets/img/royal/seal-royal-260.png?v=20261217', 'assets/img/brand/splash-700.webp?v=20261217', 'assets/img/brand/logo-portrait-1024.webp?v=20261217', 'assets/icons/icon-192.png?v=20261217', 'assets/icons/icon-512.png?v=20261217', 'assets/img/royal/skyline.svg?v=20261217'];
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
