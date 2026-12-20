/* slides-hires.js — نسخة أوضح لصور السلايدشو على الشاشات عالية الدقة.
   الصور الصغيرة (-s) تفضل للشاشات العادية، والنسخة الكاملة بتتحمّل على 2x. */
(function () {
  'use strict';
  var FULL = /-s\.(webp|jpg|jpeg|png)$/i;
  function up(im) {
    var src = im.getAttribute('src');
    if (!src || !FULL.test(src) || im.getAttribute('data-hi')) return;
    im.setAttribute('srcset', src + ' 1x, ' + src.replace(FULL, '.$1') + ' 2x');
    im.setAttribute('data-hi', '1');
  }
  function scan() {
    var list = document.querySelectorAll('#ss-stage .ss-img');
    for (var i = 0; i < list.length; i++) up(list[i]);
  }
  document.addEventListener('DOMContentLoaded', function () {
    var st = document.getElementById('ss-stage');
    if (!st) return;
    scan();
    if (window.MutationObserver) {
      new MutationObserver(scan).observe(st, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    }
  });
})();
