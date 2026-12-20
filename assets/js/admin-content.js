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

  /* ---------- التشغيل ---------- */
  function boot() {
    var card = $('cx-card');
    if (!card) return;
    if (!mb()) { st('سجّل الدخول الأول عشان التحكم يشتغل.', 'err'); return; }
    loadPrices(); loadHot(); loadPlans(); loadVideos();
    $('cx-save-prices').addEventListener('click', savePrices);
    $('cx-add-hot').addEventListener('click', addHot);
    $('cx-save-hot').addEventListener('click', saveHot);
    $('cx-save-plans').addEventListener('click', savePlans);
    $('cx-add-vid').addEventListener('click', addVideo);
    $('cx-save-vid').addEventListener('click', saveVideos);
    $('cx-load-craftsmen').addEventListener('click', function () { loadJsonFile('data/craftsmen.json', 'cx-craftsmen-json'); });
    $('cx-save-craftsmen').addEventListener('click', function () { saveJsonFile('data/craftsmen.json', 'cx-craftsmen-json', 'تعديل الحرفيين'); });
    $('cx-load-crafts').addEventListener('click', function () { loadJsonFile('data/crafts.json', 'cx-crafts-json'); });
    $('cx-save-crafts').addEventListener('click', function () { saveJsonFile('data/crafts.json', 'cx-crafts-json', 'تعديل الحرف'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 1200); });
  else setTimeout(boot, 1200);
})();
