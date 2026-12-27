/* notify.js — «خلّي الجديد يوصلك»: تفعيل إشعارات المتصفح (Web Push) + تلميح الآيفون.
   بيشتغل مع sw.js (push + notificationclick) ومع وركر Cloudflare في worker-push/.
   مفيش أي خدمة بفلوس ومفيش حساب جديد: مفاتيح VAPID + Workers + KV (خطة مجانية).
   لو الوركر لسه مش منشور، الزرار بيختفي بهدوء (فحص /health) فمفيش أي زرار مكسور على اللايف. */
(function () {
  'use strict';
  var API = 'https://mb-push.mubashir-abukhalifa.workers.dev';
  var VAPID = 'BGdJ5FJVh5IboB58rfj14ICp3tiHCRxfo-WRjHEJEhzEaPbnTaLDBvdXl58lo2sSkR7Vaf21nChP6DNYgbKwbLc';

  var box = document.getElementById('mb-notify');
  if (!box) return;
  var btn = document.getElementById('mb-notify-btn');
  var line = document.getElementById('mb-notify-sub');
  var hint = document.getElementById('mb-notify-hint');

  var standalone = false;
  try {
    standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  } catch (e) {}
  var iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function show() { box.hidden = false; }
  function hide() { box.hidden = true; }
  function say(t) {
    if (!t) { hint.hidden = true; hint.innerHTML = ''; return; }
    hint.hidden = false;
    hint.innerHTML = t;
  }
  function setBtn(label, disabled) {
    btn.textContent = label;
    btn.disabled = !!disabled;
  }
  function b64ToU8(s) {
    var p = '='.repeat((4 - s.length % 4) % 4);
    var b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
    var o = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i);
    return o;
  }
  function supported() {
    return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  }

  var SW = null;
  function ready() {
    if (SW) return Promise.resolve(SW);
    return navigator.serviceWorker.ready.then(function (r) { SW = r; return r; });
  }

  function post(path, data) {
    return fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data || {})
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('bad')); });
  }

  function paintSubscribed(on) {
    if (on) {
      setBtn('الإشعارات مفعّلة ✓', false);
      line.textContent = 'هنبعتلك إشعار أول ما ينزل خبر أو نشاط جديد. تقدر توقفها في أي وقت.';
      say('');
    } else {
      setBtn('فعّل الإشعارات', false);
      line.textContent = 'فعّل الإشعارات مرة واحدة، ويوصلك كل جديد على المنصة.';
    }
  }

  function subscribe() {
    setBtn('بنجهّز…', true);
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') {
        paintSubscribed(false);
        if (perm === 'denied') {
          say('الإشعارات مقفولة من إعدادات المتصفح. افتحها من إعدادات الموقع في المتصفح وبعدين جرّب تاني.');
          setBtn('الإشعارات مقفولة', true);
        } else {
          say('ما اتسمحش بالإشعارات. تقدر تجرّب تاني في أي وقت.');
        }
        return;
      }
      return ready().then(function (reg) {
        return reg.pushManager.getSubscription().then(function (old) {
          if (old) return old;
          return reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: b64ToU8(VAPID)
          });
        });
      }).then(function (s) {
        return post('/subscribe', { sub: s.toJSON() }).then(function () {
          paintSubscribed(true);
          try { localStorage.setItem('mb_push_on', '1'); } catch (e) {}
        });
      }).catch(function () {
        paintSubscribed(false);
        say('مقدرناش نفعّل الإشعارات دلوقتي. جرّب تاني بعد شوية.');
      });
    });
  }

  function unsubscribe() {
    setBtn('بنوقف…', true);
    return ready().then(function (reg) {
      return reg.pushManager.getSubscription();
    }).then(function (s) {
      if (!s) return null;
      var ep = s.endpoint;
      return s.unsubscribe().then(function () { return ep; });
    }).then(function (ep) {
      if (ep) return post('/unsubscribe', { endpoint: ep }).catch(function () {});
    }).then(function () {
      try { localStorage.removeItem('mb_push_on'); } catch (e) {}
      paintSubscribed(false);
      say('اتوقفت الإشعارات. تقدر تفتحها تاني في أي وقت.');
    }).catch(function () {
      paintSubscribed(true);
      say('مقدرناش نوقفها دلوقتي. جرّب تاني.');
    });
  }

  function iosHint() {
    show();
    setBtn('إزاي؟', false);
    line.textContent = 'على الآيفون الإشعارات بتشتغل بس بعد ما تضيف المنصة للشاشة الرئيسية.';
    var steps = '١) اضغط زر المشاركة في سفاري (المربع اللي فوقه سهم).<br>' +
      '٢) اختار «إضافة إلى الشاشة الرئيسية».<br>' +
      '٣) افتح المنصة من الأيقونة اللي ظهرت، وهتلاقي الزرار ده شغال.';
    say('');
    btn.addEventListener('click', function () {
      if (hint.hidden) { say(steps); setBtn('اقفل', false); }
      else { say(''); setBtn('إزاي؟', false); }
    });
  }

  function init() {
    if (!supported()) {
      if (iOS && !standalone) { iosHint(); }
      return;
    }
    if (iOS && !standalone) { iosHint(); return; }

    fetch(API + '/health', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('off')); })
      .then(function (d) {
        if (!d || !d.ok) return;
        show();
        return ready().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) {
          paintSubscribed(!!s && Notification.permission === 'granted');
          if (Notification.permission === 'denied') {
            setBtn('الإشعارات مقفولة', true);
            say('الإشعارات مقفولة من إعدادات المتصفح. افتحها من إعدادات الموقع وبعدين حدّث الصفحة.');
          }
        });
      })
      .catch(function () { hide(); });

    btn.addEventListener('click', function () {
      if (btn.disabled) return;
      if (iOS && !standalone) return;
      ready().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) {
        if (s) unsubscribe(); else subscribe();
      }).catch(function () { subscribe(); });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
