/* النسخة التجريبية من الموقع — مفيش أي كاش.
   الـservice worker ده بيمسح كل الكاشات القديمة ويلغي تسجيل نفسه،
   عشان أي متصفح كان مخزّن نسخة قديمة مايفضلش يخدمها. */
const VERSION = 'mb-test-sw-2';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map(function (k) { return caches.delete(k); }));
    } catch (e) {}
    try { await self.registration.unregister(); } catch (e) {}
    try {
      const cs = await self.clients.matchAll({ type: 'window' });
      cs.forEach(function (c) { c.navigate(c.url); });
    } catch (e) {}
  })());
});
self.addEventListener('message', function (e) { if (e.data === 'version') e.source && e.source.postMessage(VERSION); });
