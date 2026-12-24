/* pwa-install.js — زرار «حمّل التطبيق» = تثبيت المنصة على الشاشة الرئيسية (PWA)
   أندرويد/كروم: نافذة التثبيت الرسمية. آيفون/سفاري: تعليمات قصيرة.
   جوه واتساب/فيسبوك: بانر «افتح في كروم» + زرار «انسخ اللينك».
   غير كده: اللينك بيفتح install.html اللي فيها الشرح كامل. */
(function () {
  'use strict';
  var PAGE = 'https://is.gd/abokhalifa';
  var ua = navigator.userAgent || '';
  var isIOS = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  /* متصفحات جوه التطبيقات (واتساب/فيسبوك/إنستجرام) مبتسمحش بالتثبيت خالص */
  var isInApp = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|WhatsApp|Line\/|MicroMessenger|Twitter/i.test(ua);
  var deferred = null;
  var timer = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
  });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    toast('تمام، المنصة اتثبتت. هتلاقي أيقونتها على الشاشة الرئيسية ✅');
  });

  function box() {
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
    return el;
  }

  function toast(html) {
    var el = box();
    el.innerHTML = html;
    el.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(function () { el.hidden = true; }, 9000);
  }

  /* بانر بيفضل لحد ما الزائر يقفله */
  function banner(html) {
    var el = box();
    el.innerHTML = html +
      '<div style="margin-top:8px"><a href="#" id="pwa-x" style="color:#9fb0d0;font-weight:800;font-size:.85rem;text-decoration:none">✕ إغلاق</a></div>';
    el.style.position = 'fixed';
    el.hidden = false;
    clearTimeout(timer);
    var x = document.getElementById('pwa-x');
    if (x) x.addEventListener('click', function (e) { e.preventDefault(); el.hidden = true; });
    var cp = document.getElementById('pwa-copy');
    if (cp) cp.addEventListener('click', function (e) { e.preventDefault(); copyLink(); });
  }

  function copyLink() {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(PAGE).then(function () { toast('تم نسخ اللينك ✅ افتحه في <b>كروم</b> أو <b>سفاري</b> والصقه في شريط العنوان.'); },
          function () { toast('اللينك: <b dir="ltr">is.gd/abokhalifa</b><br>اكتبه في كروم أو سفاري.'); });
        return;
      }
    } catch (e) {}
    toast('اللينك: <b dir="ltr">is.gd/abokhalifa</b><br>اكتبه في كروم أو سفاري.');
  }

  function inAppBanner() {
    banner('إنت فاتح المنصة من جوه <b>واتساب/فيسبوك</b>، والتثبيت مش بيشتغل هنا.<br>' +
      'دوس <b>«انسخ اللينك»</b> وافتحه في <b>كروم</b> أو <b>سفاري</b>، وبعدها ثبّت من قائمة المتصفح.' +
      '<br><a href="#" id="pwa-copy" style="color:#f6c53c;font-weight:800">انسخ اللينك</a>' +
      ' · <a href="install.html" style="color:#f6c53c">الشرح بالصور</a>');
  }

  function showManual() {
    banner('متصفحك مش بيسمح بالتثبيت من هنا.<br>افتح اللينك في <b>كروم</b> أو <b>سفاري</b> وثبّت من قائمة المتصفح.' +
      '<br><a href="#" id="pwa-copy" style="color:#f6c53c;font-weight:800">انسخ اللينك</a>' +
      ' · <a href="install.html" style="color:#f6c53c">الشرح بالصور</a>');
  }

  var btn = document.getElementById('btn-install-app');
  if (btn) {
    btn.addEventListener('click', function (ev) {
      /* جوه واتساب/فيسبوك: التثبيت مستحيل — نوضّح وننسخ اللينك بدل ما نحيله على صفحة مش هتثبّت */
      if (isInApp) {
        ev.preventDefault();
        inAppBanner();
        return;
      }
      if (deferred) {
        ev.preventDefault();
        var d = deferred;
        deferred = null;
        try {
          d.prompt();
          d.userChoice.then(function () {}, function () { showManual(); });
        } catch (err) { showManual(); }
        return;
      }
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
        ev.preventDefault();
        toast('المنصة متثبتة عندك بالفعل ✅');
        return;
      }
      if (isIOS) {
        ev.preventDefault();
        toast('اضغط زر المشاركة <b>⬆︎</b> ثم <b>«إضافة إلى الشاشة الرئيسية»</b>' +
              '<br><a href="install.html" style="color:#f6c53c">الشرح بالصور</a>');
        return;
      }
      /* غير كده: اللينك بيفتح install.html (فيه الخطوات لكل متصفح) */
    });
  }

  /* جوه واتساب/فيسبوك: البانر يبان من أول ما الصفحة تفتح */
  if (isInApp) {
    if (document.body) inAppBanner();
    else document.addEventListener('DOMContentLoaded', inAppBanner);
  }
})();
