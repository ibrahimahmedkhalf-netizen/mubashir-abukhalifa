const V = 'mubashir-v20261342';
const SHELL = ['assets/css/contrast.css?v=20261305', 'assets/css/font-cairo-20261226.css?v=20261226', 'assets/css/gw-hero-20261217.css?v=20261252', 'assets/css/font-hybrid.css?v=20261226b', './', 'assets/img/brand/logo-transparent-256.webp?v=20261297', 'assets/js/counter.js?v=20261291', 'assets/js/people.js?v=20261291', 'assets/img/royal/logo-final-600.webp?v=20261297', 'assets/img/royal/logo-final-1200.webp?v=20261297', 'index.html', 'assets/img/ads/pattern-ibrahim.jpg', 'assets/icons/favicon-32.png', 'manifest.webmanifest', 'gallery.html', 'all-sections.html', 'search.html', 'edit.html', 'remove.html', 'craftsmen.html', 'about.html', 'privacy.html', 'install.html', 'assets/audio/welcome.m4a', 'assets/img/founder-portrait-512.webp?v=20261226', 'assets/img/eldameer-red-plate-soft.png', 'assets/img/royal/founder-royal-800.webp?v=20261226', 'assets/img/royal/seal-royal-260.png?v=20261226', 'assets/img/royal/logo-20261217-1024.webp?v=20261251', 'assets/img/royal/founder-ring-536.webp?v=20261252', 'assets/img/brand/splash-700.webp?v=20261226', 'assets/img/brand/logo-portrait-1024.webp?v=20261226', 'assets/icons/icon-192.png?v=20261226', 'assets/icons/icon-512.png?v=20261226', 'assets/img/royal/skyline.svg?v=20261226', 'data/talents.json', 'assets/css/b-css-0741bcae.css?v=0741bcae', 'assets/css/b-css-1c836bc2.css?v=1c836bc2', 'assets/css/b-css-55e32d2e.css?v=55e32d2e', 'assets/css/b-css-745d3342.css?v=745d3342', 'assets/css/b-css-81a58a94.css?v=81a58a94', 'assets/css/b-css-989235de.css?v=989235de', 'assets/css/b-css-9ee60c16.css?v=9ee60c16', 'assets/css/b-css-9f006d4e.css?v=9f006d4e', 'assets/css/b-css-a6e5c022.css?v=a6e5c022', 'assets/css/b-css-c32fd5a8.css?v=c32fd5a8', 'assets/css/b-css-c5cdfbcd.css?v=c5cdfbcd', 'assets/css/b-css-e497fd2a.css?v=e497fd2a', 'assets/css/quality.css?v=20261233', 'assets/js/b-js-e3d39583.js?v=e3d39583', 'assets/js/b-js-1b062c0c.js?v=1b062c0d', 'assets/js/b-js-f13bd05e.js?v=f13bd05e', 'assets/js/b-js-8d25b946.js?v=8d25b946', 'assets/js/b-js-a5c79da4.js?v=a5c79da4', 'assets/js/craftsmen.js?v=20261226', 'assets/js/joy-pages.js?v=20261226', 'assets/js/pwa-install.js?v=20261331', 'assets/js/share.js?v=20261226', 'assets/js/slides-hires.js?v=20261253', 'assets/css/violet-20261217.css?v=20261254', 'assets/css/news-cards-20261217.css?v=20261254', 'assets/js/news-cards.js?v=20261254', 'assets/css/mb-hdr.css?v=20261261', 'assets/css/nav3d-20261218.css?v=20261263', 'assets/css/b3d-sections-20261218.css?v=20261263', 'assets/css/b3d-news-20261218.css?v=20261268', 'assets/css/b3d-nav-20261218.css?v=20261270', 'assets/css/legible-20261218.css?v=20261269', 'assets/img/nav3d/home-32.png', 'assets/img/nav3d/news-32.png', 'assets/img/nav3d/sections-32.png', 'assets/img/nav3d/register-32.png', 'assets/img/nav3d/talents-32.png', 'assets/img/nav3d/assistant-32.png', 'assets/img/nav3d/contact-32.png', 'assets/js/mb-hdr.js?v=20261261', 'section.html', 'assets/css/notify-20261228.css?v=20261228', 'assets/js/notify.js?v=20261228', 'assets/css/newyear-2027.css?v=20261231', 'assets/js/newyear-2027.js?v=20261232', 'assets/js/lightbox-20270102.js?v=20270102'];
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
    /* بنخزّن الردود الناجحة بس. قبل كده كان بيخزّن أي رد — حتى 404 —
       فأي صفحة اتفتحت مرة غلط كانت تفضل «مش بتفتح» من الكاش بعد كده. */
    e.respondWith(fetch(r).then((res) => { if (res && res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); } return res; })
      .catch(() => caches.match(r).then((m) => (m && m.ok) ? m : caches.match('index.html'))));
  } else {
    e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); } return res; })));
  }
});

/* إشعارات الويبه (Web Push) — الوركر بيبعت push فاضي، والـSW بيقرا آخر رسالة من الوركر ويعرضها.
   كده مفيش تشفير payload ومفيش مكتبات خارجية. */
self.addEventListener('push', function (e) {
  var fallback = { title: 'مباشر من أبوخليفة', body: 'في جديد على المنصة', url: './' };
  e.waitUntil(
    fetch('https://mb-push.mubashir-abukhalifa.workers.dev/latest', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : fallback; })
      .catch(function () { return fallback; })
      .then(function (d) {
        var t = (d && d.title) || fallback.title;
        var b = (d && d.body) || fallback.body;
        var u = (d && d.url) || fallback.url;
        return self.registration.showNotification(t, {
          body: b, dir: 'rtl', lang: 'ar', tag: 'mb-news',
          icon: 'assets/icons/icon-192.png?v=20261226',
          badge: 'assets/icons/favicon-32.png',
          data: { url: u }
        });
      })
  );
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if ('focus' in list[i]) { try { list[i].navigate(url); } catch (err) {} return list[i].focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
