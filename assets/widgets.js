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
