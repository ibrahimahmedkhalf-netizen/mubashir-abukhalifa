/* pwa-install.js — زرار «حمّل التطبيق» = تثبيت المنصة على الشاشة الرئيسية (PWA)
   أندرويد/كروم: نافذة التثبيت الرسمية. آيفون/سفاري: تعليمات قصيرة.
   جوه واتساب/فيسبوك: بانر «افتح في كروم» + زرار «انسخ اللينك».
   الزرار ما بينقلش الزائر لأي صفحة: بيفتح نافذة التثبيت، أو بيوضّح في سطر واحد. */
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

  /* أندرويد: intent بيفتح اللينك في كروم على طول من جوه واتساب/فيسبوك */
  var CHROME_INTENT = 'intent://ibrahimahmedkhalf-netizen.github.io/mubashir-abukhalifa/install.html' +
    '#Intent;scheme=https;package=com.android.chrome;end';
  var isAndroid = /android/i.test(ua);

  function inAppBanner() {
    var act = isAndroid
      ? '<a href="' + CHROME_INTENT + '" id="pwa-chrome" style="display:inline-block;margin-top:8px;background:#f6c53c;color:#0a1e47;font-weight:900;padding:9px 16px;border-radius:10px;text-decoration:none">افتح في كروم</a>' +
        '<div style="margin-top:8px"><a href="#" id="pwa-copy" style="color:#9fb0d0;font-weight:800;font-size:.85rem;text-decoration:none">أو انسخ اللينك</a></div>'
      : '<div style="margin-top:8px"><a href="#" id="pwa-copy" style="color:#f6c53c;font-weight:800">انسخ اللينك</a> والصقه في <b>سفاري</b></div>';
    var br = isIOS ? 'سفاري' : 'كروم';
    banner('إنت فاتح اللينك جوه <b>واتساب</b> — التثبيت مش بيشتغل هنا.<br>' +
      'افتحه في <b>' + br + '</b> وبعدها دوس «تثبيت التطبيق».' + act);
  }

  function showManual() {
    banner('افتح اللينك في <b>كروم</b> أو <b>سفاري</b> وثبّت من قائمة المتصفح.' +
      '<br><a href="#" id="pwa-copy" style="color:#f6c53c;font-weight:800">انسخ اللينك</a>');
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('#pwa-chrome') : null;
    if (!a) return;
    /* لو intent مشتغلش (مفيش كروم) ما نسيبهوش في صفحة بيضا */
    setTimeout(function () { showManual(); }, 1500);
  });

  var btn = document.getElementById('btn-install-app');
  if (btn) {
    btn.addEventListener('click', function (ev) {
      /* الزرار ما بينقلش الزائر لأي صفحة — بيفتح نافذة التثبيت أو بيوضّح في سطر */
      ev.preventDefault();
      if (isInApp) { inAppBanner(); return; }
      if (deferred) {
        var d = deferred;
        deferred = null;
        try {
          d.prompt();
          d.userChoice.then(function () {}, function () { showManual(); });
        } catch (err) { showManual(); }
        return;
      }
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
        toast('المنصة متثبتة عندك بالفعل ✅');
        return;
      }
      if (isIOS) {
        toast('من زرار المشاركة <b>⬆︎</b> ← <b>«إضافة إلى الشاشة الرئيسية»</b>');
        return;
      }
      showManual();
    });
  }

  /* سطر آيفون القصير تحت الزرار — آيفون بس */
  var iosNote = document.getElementById('ios-note');
  if (iosNote && isIOS) iosNote.hidden = false;

  /* جوه واتساب/فيسبوك: البانر يبان من أول ما الصفحة تفتح */
  if (isInApp) {
    if (document.body) inAppBanner();
    else document.addEventListener('DOMContentLoaded', inAppBanner);
  }
})();
