/* news-cards.js — بيحط صورة الخبر جوه كروت «أحدث الأخبار» في الرئيسية.
   بيقرا الصورة من data/news.json وبيطابقها بعنوان الكارت، وبيجرّب نسخة الكارت الكبيرة
   assets/img/news/cards/<الاسم>.webp (600×750) ولو مش موجودة بيرجع للأصل.
   لو الخبر ملهوش صورة، الكارت بيفضل زي ما هو — مفيش صورة مخترعة ومفيش مربع فاضي. */
(function () {
  'use strict';
  var MAP = null, running = false;

  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  function cardOf(src) {
    var m = /^assets\/img\/news\/([^\/]+)\.[a-z0-9]+$/i.exec(src);
    return m ? 'assets/img/news/cards/' + m[1] + '.webp' : '';
  }

  function load() {
    if (MAP) return Promise.resolve(MAP);
    return fetch('data/news.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (list) {
      MAP = {};
      (list || []).forEach(function (n) {
        if (!n) return;
        var src = String(n.image || n.thumb || '').trim();
        var k = norm(n.title || n.body);
        if (k && src) MAP[k] = src;
      });
      return MAP;
    }).catch(function () { return (MAP = {}); });
  }

  function box() {
    return document.querySelector('#h2-more .h2-news') || document.querySelector('.h2-news');
  }

  function paint() {
    if (!MAP) return;
    var list = box();
    if (!list) return;
    var items = list.querySelectorAll('.h2-nitem');
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.querySelector('.h2-nimg')) continue;
      var b = it.querySelector('b');
      var orig = MAP[norm(b ? b.textContent : '')];
      if (!orig) continue;
      var wrap = document.createElement('span');
      wrap.className = 'h2-nimg';
      var im = document.createElement('img');
      im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      im.width = 118; im.height = 148;
      im.onerror = function () { this.onerror = null; if (orig) this.src = orig; };
      im.src = cardOf(orig) || orig;
      wrap.appendChild(im);
      it.insertBefore(wrap, it.firstChild);
    }
  }

  function run() {
    if (running) return;
    running = true;
    load().then(function () { paint(); running = false; });
  }

  /* صور الأخبار بوسترات فيها العنوان مكتوب جوه الصورة، فلو التاريخ فضل فوق
     الصورة والعنوان مكتوب تحتها بيتلخبط. بننقل شارة التاريخ جوه نص الخبر. */
  function moveBadges() {
    var heroes = document.querySelectorAll('.pn-hero');
    for (var i = 0; i < heroes.length; i++) {
      var badge = heroes[i].querySelector('.pn-hero-media .pn-badge');
      var body = heroes[i].querySelector('.pn-hero-body');
      if (badge && body && badge.parentNode !== body) body.insertBefore(badge, body.firstChild);
    }
  }

  var badgeTimer = 0;
  function queueBadges() {
    if (badgeTimer) return;
    badgeTimer = setTimeout(function () { badgeTimer = 0; moveBadges(); }, 120);
  }

  function boot() {
    run();
    moveBadges();
    try {
      new MutationObserver(queueBadges).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    window.addEventListener('load', moveBadges);
    setTimeout(moveBadges, 600);
    setTimeout(moveBadges, 1800);
    document.addEventListener('click', function () { setTimeout(moveBadges, 80); }, true);
    var host = document.getElementById('h2-more') || document.body;
    try {
      new MutationObserver(function () { run(); }).observe(host, { childList: true, subtree: true });
    } catch (e) {}
    document.addEventListener('click', function () { setTimeout(run, 60); }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
