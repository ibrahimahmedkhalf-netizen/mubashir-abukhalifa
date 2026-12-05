const V = 'mubashir-v34';
const SHELL = ['./', 'index.html', 'assets/css/style.css?v=8', 'assets/css/dark.css?v=18', 'assets/css/v2.css?v=1', 'assets/js/store.js', 'assets/js/directory.js?v=18', 'assets/js/promo.js?v=2', 'assets/js/video.js?v=2', 'assets/js/slides.js?v=4', 'assets/js/app.js?v=2', 'assets/js/owner.js?v=3', 'assets/js/v2.js?v=1', 'assets/js/rate.js?v=2', 'assets/js/secret.js?v=1', 'assets/img/logo.jpg', 'assets/img/logo-round.png', 'assets/icons/icon-192.png'];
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
