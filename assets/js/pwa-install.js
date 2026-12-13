/* pwa-install.js — زرار «حمّل التطبيق» = تثبيت المنصة على الشاشة الرئيسية (PWA)
   من غير APK ومن غير أي تحذير. أندرويد/كروم: نافذة التثبيت الرسمية.
   آيفون/سفاري: تعليمات قصيرة. غير كده: صفحة install.html فيها الشرح كامل. */
(function () {
  'use strict';
  var btn = document.getElementById('btn-install-app');
  if (!btn) return;
  var deferred = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
  });
  window.addEventListener('appinstalled', function () { deferred = null; toast('تمام، المنصة اتثبتت. هتلاقي أيقونتها على الشاشة الرئيسية ✅'); });

  var ua = navigator.userAgent || '';
  var isIOS = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);

  var t;
  function toast(html) {
    var el = document.getElementById('pwa-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pwa-toast';
      el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:84px;z-index:9998;max-width:440px;margin:0 auto;' +
        'background:#0a1e47;color:#fff;border:1px solid #f6c53c;border-radius:14px;padding:12px 14px;' +
        'font:700 .92rem/1.7 "Noto Sans Arabic",system-ui,sans-serif;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.5);direction:rtl';
      document.body.appendChild(el);
    }
    el.innerHTML = html;
    el.hidden = false;
    clearTimeout(t);
    t = setTimeout(function () { el.hidden = true; }, 9000);
  }

  btn.addEventListener('click', function (ev) {
    if (deferred) {
      ev.preventDefault();
      var d = deferred; deferred = null;
      d.prompt();
      d.userChoice.then(function () {}, function () {});
      return;
    }
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
      ev.preventDefault();
      toast('المنصة متثبتة عندك بالفعل ✅');
      return;
    }
    if (isIOS) {
      ev.preventDefault();
      toast('اضغط زر المشاركة <b>⬆︎</b> ثم <b>«إضافة إلى الشاشة الرئيسية»</b><br><a href="install.html" style="color:#f6c53c">الشرح بالصور</a>');
    }
    /* غير كده: اللينك بيفتح install.html (فيه الخطوات لكل متصفح) */
  });
})();
