/* rate.js — سعر الدولار مقابل الجنيه من مصدر مباشر، مع مصدر بديل.
   بنعرض تاريخ تحديث المصدر نفسه (مش وقت فتح الصفحة)، ولو المصدر مالوش وقت
   بنعرض تاريخه بس، ولو مفيش نت بنعرض آخر سعر محفوظ مع تاريخ تحديث مصدره. */
(function () {
  'use strict';
  var KEY = 'mb_usd_egp_v2';   /* v2: بنحفظ تاريخ المصدر بدل وقت الجلب */
  var card = document.getElementById('usd-card');
  var valEl = document.getElementById('usd-val');
  var timeEl = document.getElementById('usd-time');
  if (!card || !valEl || !timeEl) return;

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  var SOURCES = [
    { url: 'https://open.er-api.com/v6/latest/USD', pick: function (j) {
        return {
          rate: j && j.rates && j.rates.EGP,
          ts: (j && j.time_last_update_unix) ? j.time_last_update_unix * 1000 : null,
          date: (j && j.time_last_update_utc) ? String(j.time_last_update_utc) : ''
        };
      } },
    { url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json', pick: function (j) {
        return { rate: j && j.usd && j.usd.egp, ts: null, date: (j && j.date) ? String(j.date) : '' };
      } },
    { url: 'https://api.exchangerate-api.com/v4/latest/USD', pick: function (j) {
        return { rate: j && j.rates && j.rates.EGP, ts: null, date: (j && j.date) ? String(j.date) : '' };
      } }
  ];

  function ok(n) { return typeof n === 'number' && isFinite(n) && n > 5 && n < 500; }
  function fmt(n) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  /* تاريخ ووقت القاهرة من رقم وقت المصدر */
  function cairoWhen(ts) {
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
        timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true
      }).format(new Date(ts));
    } catch (e) {
      var d = new Date(ts);
      return d.getDate() + ' ' + MONTHS[d.getMonth()] + '، ' + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' + d.getMinutes() : d.getMinutes());
    }
  }

  /* تاريخ يومي بصيغة YYYY-MM-DD أو نص من المصدر */
  function cairoDay(v) {
    var s = String(v || '');
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (m) return Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1];
    if (/^\w{3},/.test(s)) {              /* زي: Sat, 05 Dec 2026 00:02:31 +0000 */
      var d = new Date(s);
      if (!isNaN(d.getTime())) return cairoWhen(d.getTime());
    }
    return '';
  }

  function whenText(info) {
    if (info && info.ts) return cairoWhen(info.ts);
    var day = info ? cairoDay(info.date) : '';
    return day;
  }

  function paint(rate, info, stale) {
    valEl.textContent = fmt(rate);
    var when = whenText(info);
    var head = stale ? 'آخر سعر محفوظ' : 'تحديث المصدر';
    timeEl.textContent = when ? (head + ': ' + when) : (stale ? 'آخر سعر محفوظ' : '');
    card.classList.toggle('stale', !!stale);
    card.classList.add('ready');
  }

  function cache() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(info) {
    try { localStorage.setItem(KEY, JSON.stringify({ rate: info.rate, ts: info.ts || null, date: info.date || '', at: Date.now() })); } catch (e) {}
  }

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
  var FRESH = 10 * 60 * 1000; /* لو آخر جلب أقل من 10 دقايق، منعملش طلب جديد */
  if (saved && ok(saved.rate)) {
    if (Date.now() - (saved.at || 0) < FRESH) { paint(saved.rate, saved, false); return; }
    paint(saved.rate, saved, true);
  }

  tryFrom(0).then(function (got) {
    save(got);
    paint(got.rate, got, false);
  }).catch(function () {
    if (saved && ok(saved.rate)) paint(saved.rate, saved, true);
    else {
      valEl.textContent = '—';
      timeEl.textContent = 'مش قادر يجيب السعر دلوقتي، جرّب تحديث الصفحة بعد شوية';
      card.classList.add('stale');
    }
  });
})();
