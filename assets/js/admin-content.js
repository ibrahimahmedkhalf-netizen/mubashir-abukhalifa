/* admin-content.js — تحكم في محتوى كان مثبّت في الكود:
   الأسعار (prices.json) · أرقام الطوارئ (hotlines.json) · الخطط (plans.json) ·
   الفيديوهات (videos.json) · الحرفيين (craftsmen.json) · الحرف (crafts.json).
   بيستخدم نفس دوال اللوحة (window.MB) — مفيش أي سر في المتصفح. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function mb() { return (window.MB && window.MB.gh && window.MB.enc) ? window.MB : null; }
  function st(msg, cls) { var s = $('cx-status'); if (s) { s.textContent = msg; s.className = 'status ' + (cls || ''); } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var cache = {};

  async function loadFile(path) {
    var m = mb();
    var f = await m.gh('contents/' + path);
    var json = JSON.parse(m.dec(f.content));
    cache[path] = { json: json, sha: f.sha };
    return cache[path];
  }

  async function saveFile(path, json, msg) {
    var m = mb();
    var c = cache[path] || {};
    var res = await m.gh('contents/' + path, {
      method: 'PUT',
      body: { message: 'admin: ' + msg, content: m.enc(JSON.stringify(json, null, 1)), sha: c.sha }
    });
    cache[path] = { json: json, sha: (res && res.content && res.content.sha) || c.sha };
    st('اتحفظ: ' + msg + ' — هيظهر على المنصة خلال دقيقة.', 'ok');
  }

  /* ---------- الأسعار ---------- */
  async function loadPrices() {
    try {
      var c = await loadFile('data/prices.json');
      var j = c.json;
      $('cx-gold21').value = (j.gold && j.gold.k21) || '';
      $('cx-gold24').value = (j.gold && j.gold.k24) || '';
      $('cx-usd-sell').value = (j.usd && j.usd.sell) || '';
      $('cx-usd-buy').value = (j.usd && j.usd.buy) || '';
      $('cx-p-low').value = (j.poultry && j.poultry.consumer_low) || '';
      $('cx-p-high').value = (j.poultry && j.poultry.consumer_high) || '';
    } catch (e) { st('تعذر تحميل الأسعار: ' + e.message, 'err'); }
  }

  async function savePrices() {
    try {
      var c = cache['data/prices.json'] || await loadFile('data/prices.json');
      var j = c.json;
      j.gold = j.gold || {}; j.usd = j.usd || {}; j.poultry = j.poultry || {};
      j.gold.k21 = +$('cx-gold21').value || j.gold.k21;
      j.gold.k24 = +$('cx-gold24').value || j.gold.k24;
      j.usd.sell = +$('cx-usd-sell').value || j.usd.sell;
      j.usd.buy = +$('cx-usd-buy').value || j.usd.buy;
      j.poultry.consumer_low = +$('cx-p-low').value || j.poultry.consumer_low;
      j.poultry.consumer_high = +$('cx-p-high').value || j.poultry.consumer_high;
      j.updated = new Date().toISOString().slice(0, 10);
      await saveFile('data/prices.json', j, 'تعديل الأسعار');
    } catch (e) { st('فشل: ' + e.message, 'err'); }
  }

  /* ---------- أرقام الطوارئ ---------- */
  async function loadHot() {
    try {
      var c = await loadFile('data/hotlines.json');
      renderHot(c.json.items || []);
    } catch (e) { st('تعذر تحميل الأرقام: ' + e.message, 'err'); }
  }
  function renderHot(items) {
    $('cx-hot-list').innerHTML = items.map(function (h, i) {
      return '<div class="cx-row"><input data-h="label" data-i="' + i + '" value="' + esc(h.label) + '" placeholder="الاسم">' +
        '<input data-h="num" data-i="' + i + '" value="' + esc(h.num) + '" placeholder="الرقم" dir="ltr">' +
        '<button type="button" class="cx-del" data-i="' + i + '">حذف</button></div>';
    }).join('');
    $('cx-hot-list').querySelectorAll('.cx-del').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.i;
        var items2 = (cache['data/hotlines.json'].json.items || []).slice();
        items2.splice(i, 1);
        cache['data/hotlines.json'].json.items = items2;
        renderHot(items2);
      });
    });
  }
  function addHot() {
    var j = cache['data/hotlines.json'].json;
    j.items = j.items || [];
    j.items.push({ label: '', num: '' });
    renderHot(j.items);
  }
  async function saveHot() {
    try {
      var j = cache['data/hotlines.json'].json;
      var rows = $('cx-hot-list').querySelectorAll('.cx-row');
      var items = [];
      rows.forEach(function (r) {
        var label = r.querySelector('[data-h="label"]').value.trim();
        var num = r.querySelector('[data-h="num"]').value.trim();
        if (label || num) items.push({ label: label, num: num });
      });
      j.items = items;
      await saveFile('data/hotlines.json', j, 'تعديل أرقام الطوارئ');
    } catch (e) { st('فشل: ' + e.message, 'err'); }
  }

  /* ---------- الخطط ---------- */
  async function loadPlans() {
    try {
      var c = await loadFile('data/plans.json');
      $('cx-plans-json').value = JSON.stringify(c.json.items || [], null, 1);
    } catch (e) { st('تعذر تحميل الخطط: ' + e.message, 'err'); }
  }
  async function savePlans() {
    try {
      var items = JSON.parse($('cx-plans-json').value);
      var j = cache['data/plans.json'].json;
      j.items = items;
      await saveFile('data/plans.json', j, 'تعديل الخطط');
    } catch (e) { st('فشل: ' + e.message, 'err'); }
  }

  /* ---------- الفيديوهات ---------- */
  async function loadVideos() {
    try {
      var c = await loadFile('data/videos.json');
      renderVideos(c.json.items || []);
    } catch (e) { st('تعذر تحميل الفيديوهات: ' + e.message, 'err'); }
  }
  function renderVideos(items) {
    $('cx-vid-list').innerHTML = items.map(function (v, i) {
      return '<div class="cx-row"><input data-v="title" data-i="' + i + '" value="' + esc(v.title) + '" placeholder="العنوان">' +
        '<input data-v="key" data-i="' + i + '" value="' + esc(v.key) + '" placeholder="اسم الملف" dir="ltr">' +
        '<button type="button" class="cx-del" data-i="' + i + '">حذف</button></div>';
    }).join('');
    $('cx-vid-list').querySelectorAll('.cx-del').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.i;
        var items2 = (cache['data/videos.json'].json.items || []).slice();
        items2.splice(i, 1);
        cache['data/videos.json'].json.items = items2;
        renderVideos(items2);
      });
    });
  }
  function addVideo() {
    var j = cache['data/videos.json'].json;
    j.items = j.items || [];
    j.items.push({ key: '', title: '' });
    renderVideos(j.items);
  }
  async function saveVideos() {
    try {
      var j = cache['data/videos.json'].json;
      var items = [];
      $('cx-vid-list').querySelectorAll('.cx-row').forEach(function (r) {
        var title = r.querySelector('[data-v="title"]').value.trim();
        var key = r.querySelector('[data-v="key"]').value.trim();
        if (key) items.push({ key: key, title: title });
      });
      j.items = items;
      await saveFile('data/videos.json', j, 'تعديل الفيديوهات');
    } catch (e) { st('فشل: ' + e.message, 'err'); }
  }

  /* ---------- الحرفيين والحرف (JSON) ---------- */
  async function loadJsonFile(path, box) {
    try {
      var c = await loadFile(path);
      $(box).value = JSON.stringify(c.json, null, 1);
    } catch (e) { st('تعذر تحميل ' + path + ': ' + e.message, 'err'); }
  }
  async function saveJsonFile(path, box, msg) {
    try {
      var j = JSON.parse($(box).value);
      await saveFile(path, j, msg);
    } catch (e) { st('فشل: ' + e.message, 'err'); }
  }


  /* ---------- التقييمات: اعتماد / رفض ---------- */
  async function loadReviews() {
    try {
      var c = await loadFile('data/reviews.json');
      renderReviews();
    } catch (e) { st('تعذر تحميل التقييمات: ' + e.message, 'err'); }
  }
  function revStatus(r) { return r.status || 'published'; }
  function renderReviews() {
    var j = cache['data/reviews.json'].json;
    var list = j.reviews || [];
    var box = $('cx-rev-list');
    if (!list.length) { box.innerHTML = '<p class="muted">مفيش تقييمات.</p>'; return; }
    box.innerHTML = list.map(function (r, i) {
      var stt = revStatus(r);
      var color = stt === 'published' ? '#166534' : (stt === 'rejected' ? '#b91c1c' : '#92400e');
      var label = stt === 'published' ? 'منشور' : (stt === 'rejected' ? 'مرفوض' : 'مستني المراجعة');
      return '<div class="cx-row" style="grid-template-columns:1fr 150px 90px 90px 90px">' +
        '<span>' + esc(r.name || 'بدون اسم') + ' — ' + esc(r.text || '') + ' <b style="color:' + color + '">(' + label + ')</b></span>' +
        '<span dir="ltr">' + '★'.repeat(+r.stars || 0) + '</span>' +
        '<button type="button" class="cx-ok" data-i="' + i + '">اعتماد</button>' +
        '<button type="button" class="cx-no" data-i="' + i + '">رفض</button>' +
        '<button type="button" class="cx-del" data-i="' + i + '">حذف</button></div>';
    }).join('');
    box.querySelectorAll('.cx-ok').forEach(function (b) {
      b.addEventListener('click', function () { setRev(+b.dataset.i, 'published'); });
    });
    box.querySelectorAll('.cx-no').forEach(function (b) {
      b.addEventListener('click', function () { setRev(+b.dataset.i, 'rejected'); });
    });
    box.querySelectorAll('.cx-del').forEach(function (b) {
      b.addEventListener('click', function () {
        var j2 = cache['data/reviews.json'].json;
        j2.reviews.splice(+b.dataset.i, 1);
        renderReviews();
      });
    });
  }
  function setRev(i, status) {
    var j = cache['data/reviews.json'].json;
    j.reviews[i].status = status;
    renderReviews();
    st('التغيير محفوظ في الشاشة — دوس «حفظ التقييمات» عشان ينزل على المنصة.', '');
  }
  async function saveReviews() {
    try {
      var j = cache['data/reviews.json'].json;
      await saveFile('data/reviews.json', j, 'اعتماد/رفض التقييمات');
    } catch (e) { st('فشل: ' + e.message, 'err'); }
  }

  /* ---------- التشغيل: بيربط الأزرار فورًا، وبيحمّل البيانات أول ما الجلسة تبقى جاهزة ---------- */
  var wired = false, loading = false, tries = 0;

  function wire() {
    if (wired) return;
    wired = true;
    var map = {
      'cx-save-prices': savePrices,
      'cx-add-hot': addHot,
      'cx-save-hot': saveHot,
      'cx-save-plans': savePlans,
      'cx-add-vid': addVideo,
      'cx-save-vid': saveVideos,
      'cx-save-rev': saveReviews,
      'cx-load-craftsmen': function () { loadJsonFile('data/craftsmen.json', 'cx-craftsmen-json'); },
      'cx-save-craftsmen': function () { saveJsonFile('data/craftsmen.json', 'cx-craftsmen-json', 'تعديل الحرفيين'); },
      'cx-load-crafts': function () { loadJsonFile('data/crafts.json', 'cx-crafts-json'); },
      'cx-save-crafts': function () { saveJsonFile('data/crafts.json', 'cx-crafts-json', 'تعديل الحرف'); }
    };
    Object.keys(map).forEach(function (id) {
      var b = $(id);
      if (b) b.addEventListener('click', map[id]);
    });
  }

  function ready() {
    var m = mb();
    return !!(m && window.MB.gh && window.MB.enc && window.MB.dec);
  }

  async function loadAll() {
    if (loading) return;
    if (!ready()) { st('مستنيين الدخول… أول ما تسجّل الدخول الأقسام هتتحمّل لوحدها.', ''); return; }
    loading = true;
    try {
      await Promise.all([loadPrices(), loadHot(), loadPlans(), loadVideos(), loadReviews()]);
      st('', '');
    } catch (e) {
      st('تعذر التحميل: ' + (e && e.message ? e.message : 'خطأ') + ' — بنحاول تاني…', 'err');
    } finally {
      loading = false;
    }
  }

  function tick() {
    var card = $('cx-card');
    if (!card) return;
    wire();
    if (!ready()) {
      if (tries % 5 === 0) st('مستنيين الدخول… أول ما تسجّل الدخول الأقسام هتتحمّل لوحدها.', '');
      tries++;
      return;
    }
    if (!card.dataset.loaded) {
      card.dataset.loaded = '1';
      loadAll();
    }
  }

  function start() {
    if (!$('cx-card')) return;
    wire();
    tick();
    var iv = setInterval(function () {
      var card = $('cx-card');
      if (!card) { clearInterval(iv); return; }
      tick();
      if (card.dataset.loaded) clearInterval(iv);
      if (tries > 600) clearInterval(iv);
    }, 1000);
    document.addEventListener('mb:login', function () { var c = $('cx-card'); if (c) delete c.dataset.loaded; tick(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
