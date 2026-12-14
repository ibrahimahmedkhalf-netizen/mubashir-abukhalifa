/* joy.js — بيلوّن أقسام الرئيسية ويعمل شريط اختصارات من نفس الأقسام (من غير بيانات جديدة) */
(function () {
  'use strict';
  var grid = document.getElementById('cat-grid');
  if (!grid) return;
  var N = 9, row = null, PH = null, phLoading = false;
  var BASE = 'assets/img/cat-photo/';

  function hue(id) { var h = 0, s = String(id || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % N; }
  function strip(el) { for (var i = 0; i < N; i++) el.classList.remove('jc-' + i); }


  /* صور الأقسام: من manifest.json بالـid. القسم اللي مالوش صورة بيفضل بالبطاقة الملونة */
  function loadPhotos(cb) {
    if (PH) return cb(); if (phLoading) return; phLoading = true;
    fetch(BASE + 'manifest.json').then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { PH = (j && j.photos) || {}; cb(); }).catch(function () { PH = {}; });
  }
  function phHtml(id, big) {
    var p = PH && PH[id]; if (!p) return '';
    return '<span class="ph' + (big ? ' ph-big' : '') + '"><img data-lz="' + p.file + '" width="' + p.w + '" height="' + p.h + '" alt="" decoding="async" onerror="var t=this.closest(\'.has-ph\');if(t)t.classList.remove(\'has-ph\');this.parentNode.remove()"></span>';
  }
  /* صور الأقسام بتتحمّل لما تقرب من الشاشة، مش كلها مع فتح الصفحة */
  var io = null;
  function lazyImg(im) {
    var src = im.getAttribute('data-lz');
    if (!src) return;
    if (!('IntersectionObserver' in window)) { im.src = src; im.removeAttribute('data-lz'); return; }
    if (!io) io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, s2 = el.getAttribute('data-lz');
        if (s2) { el.src = s2; el.removeAttribute('data-lz'); }
        io.unobserve(el);
      });
    }, { rootMargin: '300px 0px' });
    io.observe(im);
  }
  function applyPhotos(tiles) {
    var EAGER = 12; /* أول ١٢ كارت في القسم بيحملوا صورتهم فورًا عشان الشاشة الأولى تطلع كاملة */
    tiles.forEach(function (t, idx) {
      if (t.classList.contains('has-ph')) return;
      var h = phHtml(t.dataset.cat, t.classList.contains('big'));
      if (!h) return;
      t.classList.add('has-ph');
      t.insertAdjacentHTML('afterbegin', h);
      var im = t.querySelector('.ph img[data-lz]');
      if (!im) return;
      if (idx < EAGER) { im.src = im.getAttribute('data-lz'); im.removeAttribute('data-lz'); }
      else lazyImg(im);
    });
  }

  function build() {
    var tiles = grid.querySelectorAll('.cat-tile[data-cat]');
    if (!tiles.length) return;
    tiles.forEach(function (t) { strip(t); t.classList.add('jc-' + hue(t.dataset.cat)); });
    if (!PH) { loadPhotos(function () { build(); }); } else { applyPhotos(tiles); }
    var card = grid.closest('.card');
    if (!card) return;
    /* شيلنا بلوك «اختصارات سريعة» اللي كان تحت الكارد: كان تكرار لنفس الأقسام اللي في #cat-grid،
       والاختصارات بقت في بلوك الرئيسية الجديدة فوق البحث. الأقسام كلها زي ما هي في #cat-grid. */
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
