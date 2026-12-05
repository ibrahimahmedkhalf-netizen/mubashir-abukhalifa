/* rate.js — سعر الدولار مقابل الجنيه من مصدر مباشر، مع مصدر بديل، ولو النت قطع بيوري آخر سعر محفوظ مع وقته */
(function () {
  'use strict';
  var KEY = 'mb_usd_egp_v1';
  var card = document.getElementById('usd-card');
  var valEl = document.getElementById('usd-val');
  var timeEl = document.getElementById('usd-time');
  if (!card || !valEl || !timeEl) return;

  var SOURCES = [
    { url: 'https://open.er-api.com/v6/latest/USD', pick: function (j) {
        var r = j && j.rates && j.rates.EGP;
        return { rate: r, ts: Date.now() };
      } },
    { url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json', pick: function (j) {
        return { rate: j && j.usd && j.usd.egp, ts: Date.now() };
      } },
    { url: 'https://api.exchangerate-api.com/v4/latest/USD', pick: function (j) {
        return { rate: j && j.rates && j.rates.EGP, ts: Date.now() };
      } }
  ];

  function ok(n) { return typeof n === 'number' && isFinite(n) && n > 5 && n < 500; }
  function fmt(n) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function clock(ts) {
    var d = new Date(ts), h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? 'ص' : 'م', hh = h % 12; if (hh === 0) hh = 12;
    return hh + ':' + (m < 10 ? '0' + m : m) + ' ' + ap;
  }
  function paint(rate, ts, stale) {
    valEl.textContent = fmt(rate);
    timeEl.textContent = (stale ? 'آخر سعر محفوظ — آخر تحديث ' : 'آخر تحديث ') + clock(ts);
    card.classList.toggle('stale', !!stale);
    card.classList.add('ready');
  }
  function cache() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(rate, ts) { try { localStorage.setItem(KEY, JSON.stringify({ rate: rate, ts: ts })); } catch (e) {} }

  function get(url) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (!done) { done = true; try { ctl && ctl.abort(); } catch (e) {} reject(new Error('timeout')); } }, 6000);
      fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)); })
        .then(function (j) { if (done) return; done = true; clearTimeout(timer); resolve(j); })
        .catch(function (e) { if (done) return; done = true; clearTimeout(timer); reject(e); });
    });
  }

  function tryFrom(i) {
    if (i >= SOURCES.length) return Promise.reject(new Error('all failed'));
    var s = SOURCES[i];
    return get(s.url).then(function (j) {
      var got = s.pick(j);
      if (!ok(got.rate)) throw new Error('bad value');
      return got;
    }).catch(function () { return tryFrom(i + 1); });
  }

  var saved = cache();
  var FRESH = 10 * 60 * 1000; /* لو آخر تحديث أقل من 10 دقايق، منعملش طلب جديد */
  if (saved && ok(saved.rate)) {
    if (Date.now() - saved.ts < FRESH) { paint(saved.rate, saved.ts, false); return; }
    paint(saved.rate, saved.ts, true);
  }

  tryFrom(0).then(function (got) {
    save(got.rate, got.ts);
    paint(got.rate, got.ts, false);
  }).catch(function () {
    if (saved && ok(saved.rate)) paint(saved.rate, saved.ts, true);
    else {
      valEl.textContent = '—';
      timeEl.textContent = 'مش قادر يجيب السعر دلوقتي، جرّب تحديث الصفحة بعد شوية';
      card.classList.add('stale');
    }
  });
})();
