/* joy.js — بيلوّن أقسام الرئيسية ويعمل شريط اختصارات من نفس الأقسام (من غير بيانات جديدة) */
(function () {
  'use strict';
  var grid = document.getElementById('cat-grid');
  if (!grid) return;
  var N = 9, row = null;

  function hue(id) { var h = 0, s = String(id || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % N; }
  function strip(el) { for (var i = 0; i < N; i++) el.classList.remove('jc-' + i); }

  function build() {
    var tiles = grid.querySelectorAll('.cat-tile[data-cat]');
    if (!tiles.length) return;
    tiles.forEach(function (t) { strip(t); t.classList.add('jc-' + hue(t.dataset.cat)); });
    var card = grid.closest('.card');
    if (!card) return;
    var wrap = document.getElementById('j-quick');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'card j-quick';
      wrap.id = 'j-quick';
      wrap.innerHTML = '<div class="sec-title"><h2>اختصارات سريعة</h2></div><div class="j-quick-row" id="j-quick-row"></div>';
      card.parentNode.insertBefore(wrap, card);
      row = wrap.querySelector('#j-quick-row');
      row.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-j]');
        if (!b) return;
        var t = grid.querySelector('.cat-tile[data-cat="' + b.dataset.j + '"]');
        if (t) t.click();
      });
    }
    row = row || document.getElementById('j-quick-row');
    row.innerHTML = Array.prototype.map.call(tiles, function (t) {
      var ic = t.querySelector('.ic'), nm = t.querySelector('b');
      var cls = (ic && ic.className.indexOf('ic-fallback') > -1) ? ' ic-fallback' : '';
      return '<button type="button" class="j-q jc-' + hue(t.dataset.cat) + '" data-j="' + t.dataset.cat + '">' +
        '<span class="j-qi"><span class="' + (ic ? ic.className.replace('big-ic', '') : '') + cls + '">' + (ic ? ic.innerHTML : '') + '</span></span>' +
        '<b>' + (nm ? nm.textContent : '') + '</b></button>';
    }).join('');
  }

  var busy = false;
  var mo = new MutationObserver(function () {
    if (busy) return; busy = true;
    setTimeout(function () { try { build(); } catch (e) {} busy = false; }, 30);
  });
  mo.observe(grid, { childList: true });
  build();

  /* كروت الدليل: لون ثابت لكل نشاط حسب نوع الـid */
  var list = document.getElementById('dir-list');
  function paint() {
    if (!list) return;
    list.querySelectorAll('.entry[data-id]').forEach(function (e) {
      if (e.className.indexOf('jc-') > -1) return;
      e.classList.add('jc-' + hue(String(e.dataset.id).replace(/-\d+$/, '')));
    });
  }
  if (list) { new MutationObserver(function () { setTimeout(paint, 20); }).observe(list, { childList: true }); paint(); }
})();
