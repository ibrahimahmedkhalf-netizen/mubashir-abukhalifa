const V = 'mubashir-v167';
const SHELL = ['./', 'index.html', 'assets/css/style.css?v=12', 'assets/css/dark.css?v=30', 'assets/js/directory.js?v=49', 'assets/js/app.js?v=9', 'assets/js/pwa-install.js?v=1', 'assets/css/offers.css?v=1', 'assets/img/ads/pattern-ibrahim.jpg', 'assets/css/home-widgets.css?v=2', 'assets/js/home-widgets.js?v=1', 'assets/js/store.js?v=3', 'assets/img/logo-primary-256.webp?v=1', 'assets/img/logo-primary-512.webp?v=1', 'assets/icons/favicon-32.png', 'manifest.webmanifest', 'assets/css/joy.css?v=13', 'assets/css/home-layout.css?v=6', 'assets/css/news-feed.css?v=3', 'assets/js/news-feed.js?v=4', 'assets/js/joy.js?v=5', 'assets/css/home2.css?v=3', 'assets/js/home2.js?v=6', 'assets/js/search-log.js?v=1', 'assets/css/share.css?v=1', 'assets/js/share.js?v=2', 'assets/css/area.css?v=2', 'assets/css/hdr.css?v=1', 'assets/css/hdr2.css?v=1', 'assets/css/cat3d.css?v=2', 'assets/js/secret.js?v=4', 'assets/js/area.js?v=3', 'assets/js/welcome-audio.js?v=1', 'assets/js/people.js?v=1', 'gallery.html', 'all-sections.html', 'search.html', 'edit.html', 'remove.html', 'assets/css/joy-pages.css?v=3', 'assets/js/joy-pages.js?v=7', 'craftsmen.html', 'assets/css/craftsmen.css?v=1', 'assets/js/craftsmen.js?v=1', 'about.html', 'privacy.html', 'install.html', 'assets/audio/welcome.m4a', 'assets/css/founder-portrait.css?v=3', 'assets/css/splash.css?v=1', 'assets/js/splash.js?v=1', 'assets/img/logo-hq-512.webp?v=1', 'assets/img/logo-hq-1024.webp?v=1', 'assets/img/founder-portrait-512.webp?v=1', 'assets/css/brand-lockup.css?v=4', 'assets/img/eldameer-red-plate-soft.png', 'assets/css/royal-header.css?v=1', 'assets/img/royal/logo-royal-600.png?v=1', 'assets/img/royal/logo-royal-1200.webp?v=1', 'assets/img/royal/founder-royal-400.png?v=1', 'assets/img/royal/founder-royal-800.webp?v=1', 'assets/img/royal/seal-royal-260.png?v=1', 'assets/img/royal/skyline.svg?v=1'];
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
