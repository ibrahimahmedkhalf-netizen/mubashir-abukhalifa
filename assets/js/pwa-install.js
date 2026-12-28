/* pwa-install.js — زرار «حمّل التطبيق» = تثبيت المنصة على الشاشة الرئيسية (PWA)
   الزرار مضمون في كل الحالات ومابيسيبش الزائر في زرار ميت:
   1) beforeinstallprompt متاح  → نافذة التثبيت الرسمية.
   2) مش متاح (متصفح مش داعم / الحدث مش وصل / اتثبت قبل كده) → صفحة التثبيت بالخطوات على طول.
   3) التطبيق متثبت بالفعل → الزرار بيبقى «افتح التطبيق».
   4) جوه واتساب/فيسبوك → بانر «افتح في كروم» + زرار «انسخ اللينك».
   أي عنصر عليه id="btn-install-app" أو data-install بيشتغل بنفس السلوك. */
(function () {
  'use strict';
  var INSTALL_PAGE = 'install.html';
  var ua = navigator.userAgent || '';
  var isIOS = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  var isAndroid = /android/i.test(ua);
  /* متصفحات جوه التطبيقات (واتساب/فيسبوك/إنستجرام) مبتسمحش بالتثبيت خالص */
  var isInApp = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|WhatsApp|Line\/|MicroMessenger|Twitter/i.test(ua);
  var deferred = null;
  var timer = null;
  var installed = false;

  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    } catch (e) { return false; }
  }
  function onInstallPage() { return /install\.html/.test(location.pathname); }

  installed = isStandalone();

  function pickDeferred() {
    if (window.__mbBIP) deferred = window.__mbBIP;
    return deferred;
  }
  pickDeferred();

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    window.__mbBIP = e;
  });
  window.addEventListener('mb-bip', pickDeferred);
  window.addEventListener('appinstalled', function () {
    deferred = null;
    window.__mbBIP = null;
    installed = true;
    sync();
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
    var PAGE = 'https://is.gd/abokhalifa';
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

  function inAppBanner() {
    var act = isAndroid
      ? '<a href="' + CHROME_INTENT + '" id="pwa-chrome" style="display:inline-block;margin-top:8px;background:#f6c53c;color:#0a1e47;font-weight:900;padding:9px 16px;border-radius:10px;text-decoration:none">افتح في كروم</a>' +
        '<div style="margin-top:8px"><a href="#" id="pwa-copy" style="color:#9fb0d0;font-weight:800;font-size:.85rem;text-decoration:none">أو انسخ اللينك</a></div>'
      : '<div style="margin-top:8px"><a href="#" id="pwa-copy" style="color:#f6c53c;font-weight:800">انسخ اللينك</a> والصقه في <b>سفاري</b></div>';
    var br = isIOS ? 'سفاري' : 'كروم';
    banner('إنت فاتح اللينك جوه <b>واتساب</b> — التثبيت مش بيشتغل هنا.<br>' +
      'افتحه في <b>' + br + '</b> وبعدها دوس «تثبيت التطبيق».' + act);
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('#pwa-chrome') : null;
    if (!a) return;
    /* لو intent مشتغلش (مفيش كروم) ما نسيبهوش في صفحة بيضا */
    setTimeout(function () {
      banner('افتح اللينك في <b>كروم</b> وثبّت من قائمة المتصفح.' +
        '<br><a href="#" id="pwa-copy" style="color:#f6c53c;font-weight:800">انسخ اللينك</a>');
    }, 1500);
  });

  /* الزرار: «حمّل التطبيق» / «افتح التطبيق» */
  function sync() {
    var btns = document.querySelectorAll('#btn-install-app,[data-install]');
    for (var i = 0; i < btns.length; i++) {
      var el = btns[i];
      if (installed) {
        el.textContent = 'افتح التطبيق';
        el.setAttribute('aria-label', 'افتح التطبيق');
      }
    }
  }

  function openApp() {
    if (isStandalone()) { location.href = 'index.html'; return; }
    toast('المنصة متثبتة على جهازك ✅<br>افتحها من أيقونتها على الشاشة الرئيسية.');
  }

  function steps() {
    var el = document.getElementById('inst-steps');
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast('اتبع الخطوات دي بالترتيب ⬇︎');
  }

  function goInstallPage() { location.href = INSTALL_PAGE; }

  function fallback() {
    if (onInstallPage()) steps();
    else goInstallPage();
  }

  function promptFlow() {
    var d = deferred;
    deferred = null;
    window.__mbBIP = null;
    try {
      d.prompt();
      var choice = d.userChoice;
      if (choice && choice.then) {
        choice.then(function (res) {
          if (res && res.outcome === 'accepted') {
            installed = true;
            sync();
          } else if (onInstallPage()) {
            steps();
          } else {
            toast('لو نافذة التثبيت مش ظهرت: <a href="' + INSTALL_PAGE + '" style="color:#f6c53c;font-weight:800">الخطوات بالتفصيل</a>');
          }
        }, function () { fallback(); });
      }
    } catch (err) { fallback(); }
  }

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('#btn-install-app,[data-install]') : null;
    if (!el) return;
    e.preventDefault();
    pickDeferred();
    if (isInApp) { inAppBanner(); return; }
    if (installed) { openApp(); return; }
    if (deferred && deferred.prompt) { promptFlow(); return; }
    fallback();
  });

  /* لو التطبيق متثبت بالفعل — الزرار يبان «افتح التطبيق» من أول ما الصفحة تفتح */
  if (installed) sync();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync);
  else sync();

  if (navigator.getInstalledRelatedApps) {
    try {
      navigator.getInstalledRelatedApps().then(function (apps) {
        if (apps && apps.length) { installed = true; sync(); }
      }, function () {});
    } catch (e) {}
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
