/* أسعار وطقس مباشر — بيقرا data/prices.json (بيتحدث يوميًا من نفس مصدر الحي)
   والطقس من open-meteo لنفس إحداثيات الحي. لو النت قطع، الأرقام المكتوبة في الصفحة تفضل زي ما هي. */
(function () {
  'use strict';
  var fmt = function (n) { try { return Number(n).toLocaleString('ar-EG'); } catch (e) { return String(n); } };

  function set(id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; }

  fetch(new URL('../data/prices.json', document.currentScript.src).href + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (p) {
      if (p.gold && p.gold.k21) set('v-gold', fmt(p.gold.k21) + ' ج');
      if (p.usd) {
        var rate = p.usd.sell || p.usd.buy;
        if (rate) set('v-usd', Number(rate).toFixed(2) + ' ج');
      }
      if (p.poultry && p.poultry.consumer_low) {
        set('v-poultry', fmt(p.poultry.consumer_low) + '–' + fmt(p.poultry.consumer_high) + ' ج');
      }
      var stamp = document.getElementById('prices-updated');
      if (stamp && p.updated) stamp.textContent = 'آخر تحديث: ' + p.updated;
    })
    .catch(function () {});

  fetch('https://api.open-meteo.com/v1/forecast?latitude=30.762065&longitude=32.253147&current=temperature_2m,weather_code&timezone=Africa%2FCairo', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      var c = j && j.current;
      if (!c) return;
      var codes = { 0: 'صحو', 1: 'صحو غالبًا', 2: 'غيوم متفرقة', 3: 'غائم', 45: 'شبورة', 48: 'شبورة', 51: 'رذاذ', 61: 'مطر خفيف', 63: 'مطر', 65: 'مطر غزير', 80: 'زخات مطر', 95: 'عاصفة رعدية' };
      var label = codes[c.weather_code] || 'طقس';
      set('v-weather', label + ' ' + Math.round(c.temperature_2m) + '°');
    })
    .catch(function () {});
})();

/* فيديوهات: مش بيتحمّل أي فيديو غير لما الزائر يدوس */
document.addEventListener('click', function (ev) {
  var b = ev.target.closest ? ev.target.closest('.vid-play') : null;
  if (!b) return;
  var box = b.closest('.vid-box'); if (!box) return;
  var v = box.querySelector('video'); if (!v) return;
  if (!v.getAttribute('src')) v.setAttribute('src', box.getAttribute('data-src') || '');
  b.style.display = 'none';
  var p = box.querySelector('.vid-poster'); if (p) p.style.display = 'none';
  v.hidden = false;
  var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
});

/* الثيم: فاتح/غامق — الافتراضي غامق، والاختيار محفوظ في المتصفح */
(function () {
  var K = 'mb_theme';
  function get() { try { return localStorage.getItem(K) || 'dark'; } catch (e) { return 'dark'; } }
  function paint() {
    var b = document.getElementById('theme-btn');
    if (b) b.setAttribute('aria-pressed', get() === 'light' ? 'true' : 'false');
  }
  function wire() {
    paint();
    var b = document.getElementById('theme-btn');
    if (!b || b.dataset.wired) return;
    b.dataset.wired = '1';
    b.addEventListener('click', function () {
      var next = get() === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(K, next); } catch (e) {}
      document.documentElement.setAttribute('data-theme', next);
      paint();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();

/* إطار فيسبوك: عرض ثابت 340 (أقل من 500 اللي فيسبوك بتحسبه) عشان مايتقصّش على الموبايل */
(function () {
  var W = 340, H = 560;
  function fit() {
    var f = document.querySelector('.fb-frame');
    if (!f) return;
    var wrap = f.parentNode;
    var avail = Math.max(300, Math.round(wrap.clientWidth));
    var w = Math.min(500, avail);
    if (!f.getAttribute('src') && f.dataset.fb) {
      f.setAttribute('src', 'https://www.facebook.com/plugins/page.php?href=' + f.dataset.fb +
        '&tabs=timeline&width=' + w + '&height=' + H + '&small_header=true&adapt_container_width=false&hide_cover=false&show_facepile=false');
    }
    f.style.width = w + 'px';
    f.style.height = H + 'px';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fit); else fit();
  window.addEventListener('resize', function () { setTimeout(fit, 250); });
})();
