/* home-widgets.js — مساحة إعلان الرئيسية + كارت الجو والأسعار.
   قاعدة: مفيش رقم بيتعرض من غير مصدر.
   - الجو: Open-Meteo مباشرة من المتصفح (مجاني، بدون مفتاح، وبيسمح بالطلب من أي موقع).
   - الذهب والدواجن: data/prices.json، بيتحدث كل يوم، وبنعرض تاريخ آخر تحديث مع اسم المصدر. */
(function () {
  'use strict';

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dayText(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? (Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1]) : '';
  }
  function fmt(n) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  function okNum(n) { return typeof n === 'number' && isFinite(n); }

  /* ---------- 1) مساحة الإعلان ---------- */
  function initPromo(p) {
    var box = document.getElementById('promo-slot');
    if (!box) return;
    p = p || {};
    var img = p.thumb || p.image || '';
    if (!img && !p.title) return;                       /* مفيش إعلان: المساحة بتختفي */
    var t = todayStr();
    if (p.start && String(p.start) > t) return;          /* لسه ما بدأش */
    if (p.end && String(p.end) < t) return;              /* انتهت المدة */

    var a = document.getElementById('ps-a');
    var im = document.getElementById('ps-img');
    var ti = document.getElementById('ps-title');
    if (img && im) { im.src = img; im.alt = p.title || 'إعلان'; }
    else if (im && im.parentNode) { im.parentNode.removeChild(im); }
    if (ti) {
      if (p.title) ti.textContent = p.title;
      else if (ti.parentNode) ti.parentNode.removeChild(ti);
    }
    if (p.link && /^https?:\/\//i.test(p.link)) { a.href = p.link; a.target = '_blank'; a.rel = 'noopener'; }
    else { a.removeAttribute('target'); a.removeAttribute('rel'); a.href = '#'; a.style.cursor = 'default'; }
    box.removeAttribute('hidden');
  }

  /* ---------- 2) الجو ---------- */
  /* إحداثيات: إسماعيلية والقنطرة غرب من OpenStreetMap،
     وأبو خليفة من نقطة الدليل نفسه (لوكيشن معرض الباش مهندس – الجبسات) جوه القرية. */
  var CITIES = [
    { n: 'إسماعيلية', lat: 30.5965, lon: 32.2715 },
    { n: 'القنطرة غرب', lat: 30.8551, lon: 32.3096 },
    { n: 'أبو خليفة', lat: 30.762065, lon: 32.253147 }
  ];
  var WMO = {
    0: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.2 5.2l1.8 1.8M17 17l1.8 1.8M18.8 5.2 17 7M7 17l-1.8 1.8"/></svg>', 'صحو'], 1: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="8" cy="8" r="3"/><path d="M8 2.5v1.5M2.5 8H4M4.2 4.2l1 1M11.8 4.2l-1 1"/><path d="M8.5 18.5h10a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.2 3.4 3.4 0 0 0-.7 5.8Z"/></svg>', 'صحو غالبًا'], 2: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><circle cx="8" cy="8" r="3"/><path d="M8 2.5v1.5M2.5 8H4"/><path d="M8.5 18.5h10a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.2 3.4 3.4 0 0 0-.7 5.8Z"/></svg>', 'غيوم متفرقة'], 3: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 18.5h11a3.75 3.75 0 0 0 .4-7.5 5.5 5.5 0 0 0-10.6 1.2 3.4 3.4 0 0 0-.8 6.3Z"/></svg>', 'غائم'],
    45: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 14.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M5 18h14M7.5 21h9"/></svg>', 'شبورة'], 48: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 14.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M5 18h14M7.5 21h9"/></svg>', 'شبورة'], 51: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 13.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M9 17v2M13 17v2M17 17v2"/></svg>', 'رذاذ'], 53: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 13.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M9 17v2M13 17v2M17 17v2"/></svg>', 'رذاذ'], 55: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 13.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M9 17v2M13 17v2M17 17v2"/></svg>', 'رذاذ'],
    61: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'مطر خفيف'], 63: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'مطر'], 65: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'مطر غزير'], 66: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'مطر'], 67: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'مطر'],
    71: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 17h.01M12 19h.01M15.5 17h.01"/></svg>', 'ثلج'], 80: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 13.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M9 17v2M13 17v2M17 17v2"/></svg>', 'زخات'], 81: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12.5h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1 3.2 3.2 0 0 0-1.3 5.9Z"/><path d="M8.5 16l-1 3.5M12.5 16l-1 3.5M16.5 16l-1 3.5"/></svg>', 'زخات'], 82: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1A3.2 3.2 0 0 0 6.5 12Z"/><path d="m13 14-3 4h3.5l-2 3.5"/></svg>', 'زخات غزيرة'],
    95: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1A3.2 3.2 0 0 0 6.5 12Z"/><path d="m13 14-3 4h3.5l-2 3.5"/></svg>', 'رعد'], 96: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1A3.2 3.2 0 0 0 6.5 12Z"/><path d="m13 14-3 4h3.5l-2 3.5"/></svg>', 'رعد'], 99: ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M6.5 12h11a3.5 3.5 0 0 0 .3-7 5.2 5.2 0 0 0-10 1.1A3.2 3.2 0 0 0 6.5 12Z"/><path d="m13 14-3 4h3.5l-2 3.5"/></svg>', 'رعد']
  };
  var WX_KEY = 'mb_wx_v1';
  var WX_FRESH = 20 * 60 * 1000;

  function getJSON(url, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (!done) { done = true; try { ctl && ctl.abort(); } catch (e) {} reject(new Error('timeout')); } }, ms || 8000);
      fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)); })
        .then(function (j) { if (done) return; done = true; clearTimeout(timer); resolve(j); })
        .catch(function (e) { if (done) return; done = true; clearTimeout(timer); reject(e); });
    });
  }

  function wxUrl() {
    var la = CITIES.map(function (c) { return c.lat; }).join(',');
    var lo = CITIES.map(function (c) { return c.lon; }).join(',');
    return 'https://api.open-meteo.com/v1/forecast?latitude=' + la + '&longitude=' + lo +
      '&current=temperature_2m,weather_code&timezone=Africa%2FCairo';
  }

  function readWxCache() { try { return JSON.parse(localStorage.getItem(WX_KEY) || 'null'); } catch (e) { return null; } }

  function paintCities(list) {
    var box = document.getElementById('wx-cities');
    if (!box) return;
    box.innerHTML = list.map(function (c, i) {
      var city = CITIES[i] || {};
      var w = WMO[c.code] || ['<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M14 14.5V5.5a2 2 0 1 0-4 0v9a4 4 0 1 0 4 0Z"/></svg>', ''];
      var temp = okNum(c.temp) ? (Math.round(c.temp) + '°') : '—';
      return '<div class="wx-city"><b>' + esc(city.n || '') + '</b>' +
        '<span class="wx-t"><i>' + w[0] + '</i><span>' + temp + '</span></span>' +
        '<small class="wx-c">' + esc(w[1]) + '</small></div>';
    }).join('');
  }

  function paintWeather(data) {
    var list = (data || []).map(function (o) {
      var cur = (o && o.current) || {};
      return { temp: cur.temperature_2m, code: cur.weather_code, at: cur.time };
    });
    var good = list.filter(function (c) { return okNum(c.temp); });
    if (good.length !== CITIES.length) return false;
    paintCities(list);
    var when = document.getElementById('wx-when');
    if (when && list[0] && list[0].at) {
      var hhmm = String(list[0].at).slice(11, 16);
      when.textContent = hhmm ? ('تحديث ' + hhmm) : '';
    }
    return true;
  }

  function loadWeather() {
    var cached = readWxCache();
    if (cached && cached.at && (Date.now() - cached.at) < WX_FRESH) { paintWeather(cached.data); return; }
    getJSON(wxUrl(), 9000).then(function (j) {
      var data = Array.isArray(j) ? j : [j];
      if (!paintWeather(data)) return;
      try { localStorage.setItem(WX_KEY, JSON.stringify({ at: Date.now(), data: data })); } catch (e) {}
    }).catch(function () {
      if (cached && cached.data) paintWeather(cached.data);
    });
  }

  /* ---------- 3) الذهب والدواجن ---------- */
  var STALE_DAYS = 2;

  function paintPrices(p) {
    var box = document.getElementById('wx-prices');
    var src = document.getElementById('wx-src');
    if (!box || !src || !p) return false;
    var g = p.gold || {}, pl = p.poultry || {};
    var parts = [];
    if (okNum(g.k21)) {
      parts.push('<div class="wx-p"><b>ذهب عيار 21</b><span>' + fmt(g.k21) + ' <small>ج/جرام</small></span></div>');
    }
    if (okNum(pl.farm)) {
      parts.push('<div class="wx-p"><b>فراخ بيضاء</b><span>' + fmt(pl.farm) + ' <small>ج/كجم</small></span></div>');
    }
    if (!parts.length) { box.innerHTML = ''; return false; }
    box.innerHTML = parts.join('');

    var line = [];
    if (okNum(g.k21) && g.src) {
      line.push('الذهب: ' + esc(g.src) + (g.url ? ' <a href="' + esc(g.url) + '" target="_blank" rel="noopener">↗</a>' : '') + ' (سعر الشراء، بدون مصنعية)');
    }
    if (okNum(pl.farm) && pl.src) {
      var cons = (okNum(pl.consumer_low) && okNum(pl.consumer_high))
        ? ' — المستهلك ' + fmt(pl.consumer_low) + '–' + fmt(pl.consumer_high) + ' ج'
        : '';
      line.push('الدواجن: ' + esc(pl.src) + (pl.url ? ' <a href="' + esc(pl.url) + '" target="_blank" rel="noopener">↗</a>' : '') + ' (سعر المزرعة' + cons + ')');
    }
    var when = dayText(p.updated);
    src.innerHTML = line.join(' · ') + (when ? ' — آخر تحديث ' + esc(when) : '');

    /* لو البيانات قديمة، بنقولها صريح بدل ما نظهرها كأنها النهارده */
    var old = document.getElementById('wx-old');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    if (when) {
      var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(p.updated));
      if (m) {
        var then = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        var diff = Math.floor((new Date() - then) / 864e5);
        if (diff > STALE_DAYS) {
          var note = document.createElement('p');
          note.className = 'wx-note';
          note.id = 'wx-old';
          note.textContent = 'الأسعار دي آخر تحديث متاح عندنا، وممكن تكون اتغيرت.';
          src.parentNode.insertBefore(note, src.nextSibling);
        }
      }
    }
    return true;
  }

  function loadPrices() {
    getJSON('data/prices.json?t=' + Date.now(), 8000).then(function (j) { paintPrices(j); }).catch(function () {
      var box = document.getElementById('wx-prices');
      if (box) box.innerHTML = '';
      var src = document.getElementById('wx-src');
      if (src) src.textContent = 'أسعار الذهب والدواجن مش متاحة دلوقتي.';
    });
  }

  function init() {
    loadWeather();
    loadPrices();
  }

  window.MBHome = {
    init: function (data) { initPromo(data && data.promo); }
  };
  init();
})();
