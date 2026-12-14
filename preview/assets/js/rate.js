/* rate.js — سعر الدولار من البنك المركزي المصري.
   بيقرأ data/prices.json (الرقم المخزّن من صفحة أسعار الصرف الرسمية للبنك المركزي)
   ومفيش أي طلب لمصدر خارجي. لو مفيش نت بيعرض آخر قيمة محفوظة بتاريخها. */
(function () {
  'use strict';
  var KEY = 'mb_usd_cbe_v1';
  var card = document.getElementById('usd-card');
  var valEl = document.getElementById('usd-val');
  var timeEl = document.getElementById('usd-time');
  if (!card || !valEl || !timeEl) return;

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function ok(n) { return typeof n === 'number' && isFinite(n) && n > 5 && n < 500; }
  function fmt(n) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function day(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''));
    return m ? Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1] : '';
  }
  function paint(u, stale) {
    valEl.textContent = fmt(u.sell);
    var d = day(u.date);
    var head = stale ? 'آخر سعر محفوظ — ' : '';
    timeEl.textContent = head + 'البنك المركزي: شراء ' + fmt(u.buy) + ' · بيع ' + fmt(u.sell) + (d ? ' — ' + d : '');
    card.classList.toggle('stale', !!stale);
    card.classList.add('ready');
  }
  function saved() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }

  fetch('preview/data/prices.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)); })
    .then(function (j) {
      var u = j && j.usd;
      if (!u || !ok(u.sell) || !ok(u.buy)) throw new Error('bad value');
      try { localStorage.setItem(KEY, JSON.stringify(u)); } catch (e) {}
      paint(u, false);
    })
    .catch(function () {
      var s = saved();
      if (s && ok(s.sell) && ok(s.buy)) { paint(s, true); return; }
      valEl.textContent = '—';
      timeEl.textContent = 'مش قادر يجيب السعر دلوقتي، جرّب تحديث الصفحة بعد شوية';
      card.classList.add('stale');
    });
})();
