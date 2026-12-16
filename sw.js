const V = 'mubashir-v20261234';
const SHELL = ['./', 'assets/img/brand/logo-transparent-256.webp?v=20261226', 'assets/img/royal/logo-final-600.webp?v=20261226', 'assets/img/royal/logo-final-1200.webp?v=20261226', 'index.html', 'assets/fonts/noto-sans-arabic-arabic.woff2', 'assets/fonts/cairo-arabic.woff2', 'assets/img/ads/pattern-ibrahim.jpg', 'assets/icons/favicon-32.png', 'manifest.webmanifest', 'gallery.html', 'all-sections.html', 'search.html', 'edit.html', 'remove.html', 'craftsmen.html', 'about.html', 'privacy.html', 'install.html', 'assets/audio/welcome.m4a', 'assets/img/founder-portrait-512.webp?v=20261226', 'assets/img/eldameer-red-plate-soft.png', 'assets/img/royal/founder-royal-800.webp?v=20261226', 'assets/img/royal/seal-royal-260.png?v=20261226', 'assets/img/brand/splash-700.webp?v=20261226', 'assets/img/brand/logo-portrait-1024.webp?v=20261226', 'assets/icons/icon-192.png?v=20261226', 'assets/icons/icon-512.png?v=20261226', 'assets/img/royal/skyline.svg?v=20261226', 'data/talents.json', 'assets/css/b-css-35bf9711.css', 'assets/css/b-css-fe5235d4.css', 'assets/css/b-css-092e2e78.css?v=092e2e78', 'assets/css/b-css-133a1ffd.css?v=133a1ffd', 'assets/css/b-css-19b37e1b.css?v=19b37e1b', 'assets/css/b-css-34eedaef.css?v=34eedaef', 'assets/css/b-css-35bf9711.css?v=35bf9711', 'assets/css/b-css-95159d77.css?v=95159d77', 'assets/css/b-css-9d2e68d5.css?v=9d2e68d5', 'assets/css/b-css-a989fb89.css?v=a989fb89', 'assets/css/b-css-de644cbd.css?v=de644cbd', 'assets/css/b-css-e781606f.css?v=e781606f', 'assets/css/b-css-f5ef2370.css?v=f5ef2370', 'assets/css/b-css-fe5235d4.css?v=fe5235d4', 'assets/css/quality.css?v=20261233', 'assets/js/b-js-0c4cbb89.js?v=0c4cbb89', 'assets/js/b-js-1b062c0c.js?v=1b062c0c', 'assets/js/b-js-1e8169cb.js?v=1e8169cb', 'assets/js/b-js-8d25b946.js?v=8d25b946', 'assets/js/b-js-a5c79da4.js?v=a5c79da4', 'assets/js/craftsmen.js?v=20261226', 'assets/js/joy-pages.js?v=20261226', 'assets/js/pwa-install.js?v=20261226', 'assets/js/share.js?v=20261226'];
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
