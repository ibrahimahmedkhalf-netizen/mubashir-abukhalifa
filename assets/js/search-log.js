/* search-log.js — بيسجل كلمات البحث على الجهاز نفسه (مفيش سيرفر).
   الهدف: «الأكثر بحثًا» تتبني بعدين من بحث حقيقي مش من تخمين. */
(function () {
  'use strict';
  var KEY = 'mb_search_log', MAX = 300;

  function read() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); return (o && typeof o === 'object') ? o : {}; }
    catch (e) { return {}; }
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }

  function log(q) {
    q = String(q || '').replace(/\s+/g, ' ').trim();
    if (q.length < 3) return;
    var k = q.toLowerCase(), o = read();
    var r = o[k] || { q: q, n: 0, last: 0 };
    r.q = q; r.n = (r.n || 0) + 1; r.last = Date.now();
    o[k] = r;
    var keys = Object.keys(o);
    if (keys.length > MAX) {
      keys.sort(function (a, b) { return (o[a].last || 0) - (o[b].last || 0); });
      for (var i = 0; i < keys.length - MAX; i++) delete o[keys[i]];
    }
    save(o);
  }

  window.MBLogSearch = log;
  window.MBTopSearches = function (n) {
    var o = read();
    return Object.keys(o).map(function (k) { return o[k]; })
      .sort(function (a, b) { return (b.n || 0) - (a.n || 0); }).slice(0, n || 10);
  };
  window.MBSearchLogCount = function () { return Object.keys(read()).length; };

  function wire() {
    var f = document.getElementById('hero-search');
    if (f) f.addEventListener('submit', function () {
      var i = document.getElementById('hero-q');
      if (i) log(i.value);
    }, true);
    var d = document.getElementById('dir-q');
    if (d) {
      d.addEventListener('change', function () { log(d.value); });
      d.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') log(d.value); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
