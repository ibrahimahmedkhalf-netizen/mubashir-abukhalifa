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
    0: ['☀️', 'صحو'], 1: ['🌤️', 'صحو غالبًا'], 2: ['⛅', 'غيوم متفرقة'], 3: ['☁️', 'غائم'],
    45: ['🌫️', 'شبورة'], 48: ['🌫️', 'شبورة'], 51: ['🌦️', 'رذاذ'], 53: ['🌦️', 'رذاذ'], 55: ['🌦️', 'رذاذ'],
    61: ['🌧️', 'مطر خفيف'], 63: ['🌧️', 'مطر'], 65: ['🌧️', 'مطر غزير'], 66: ['🌧️', 'مطر'], 67: ['🌧️', 'مطر'],
    71: ['🌨️', 'ثلج'], 80: ['🌦️', 'زخات'], 81: ['🌧️', 'زخات'], 82: ['⛈️', 'زخات غزيرة'],
    95: ['⛈️', 'رعد'], 96: ['⛈️', 'رعد'], 99: ['⛈️', 'رعد']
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
      var w = WMO[c.code] || ['🌡️', ''];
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
    getJSON('preview/data/prices.json?t=' + Date.now(), 8000).then(function (j) { paintPrices(j); }).catch(function () {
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
