/* pages.js — صفحة الدخول + السكربت اللي بيتحقن في صفحات الإدارة. مفيش أي سر في الاتنين. */

/* سياسة المحتوى: كل حاجة من نفس الأصل. السكربتات والستايلات المسموحة inline لأن صفحات
   الإدارة فيها سكربت وستايل جوّه الصفحة. الصور ممكن تيجي من موقع الصفحات (معاينة الرفع). */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://ibrahimahmedkhalf-netizen.github.io",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export const NO_STORE = {
  'Cache-Control': 'no-store, private',
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'X-Robots-Tag': 'noindex, nofollow',
};

export function htmlHeaders(ct = 'text/html; charset=utf-8') {
  return { 'Content-Type': ct, ...NO_STORE };
}

export function loginPageHtml(pagesBase) {
  const logo = pagesBase + '/assets/img/brand/logo-transparent-256.webp';
  const favicon = pagesBase + '/assets/icons/favicon-32.png';
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>بوابة الحماية — مباشر من أبوخليفة</title>
<link rel="icon" href="${favicon}">
<style>
:root{--deep:#050d26;--card:#0b1a40;--ink:#e6edfb;--muted:#9db0d4;--blue:#3b78ff;--gold:#f6c514;--line:rgba(120,160,255,.2)}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px 14px;
 background:radial-gradient(120% 90% at 50% 0%,#0d2a63 0%,var(--deep) 60%);color:var(--ink);
 font:16px/1.7 system-ui,"Segoe UI",Tahoma,Arial,sans-serif}
.card{width:100%;max-width:400px;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px 18px;
 box-shadow:0 18px 50px rgba(0,0,0,.45);position:relative;overflow:hidden}
.card::before{content:"";position:absolute;top:0;right:0;left:0;height:4px;background:linear-gradient(90deg,rgba(246,197,20,0),var(--gold),rgba(229,40,45,.85))}
.logo{display:block;width:72px;height:72px;border-radius:12px;margin:2px auto 10px;filter:drop-shadow(0 4px 10px rgba(0,0,0,.45))}
h1{font-size:20px;margin:0 0 4px;text-align:center}
.sub{color:var(--muted);font-size:13px;text-align:center;margin:0 0 18px;line-height:1.5}
label{display:block;font-size:13px;color:var(--muted);margin:0 0 6px}
.pw{position:relative}
input{width:100%;background:#081533;color:var(--ink);border:1px solid var(--line);border-radius:12px;
 padding:12px 12px;font:inherit;font-size:16px;padding-left:64px}
input:focus{outline:none;border-color:rgba(59,120,255,.7)}
.eye{position:absolute;left:6px;top:50%;transform:translateY(-50%);background:transparent;border:0;color:var(--muted);
 font:inherit;font-size:12px;cursor:pointer;padding:6px 8px;border-radius:8px}
button.go{width:100%;margin-top:14px;background:linear-gradient(135deg,var(--gold),#ff9f1c);color:#221a00;border:0;
 border-radius:12px;padding:13px;font:inherit;font-weight:800;font-size:16px;cursor:pointer}
button.go:disabled{opacity:.6;cursor:default}
.status{font-size:13px;margin:12px 0 0;min-height:20px;color:var(--muted);text-align:center;line-height:1.5}
.status.err{color:#ff9d9d}
.status.ok{color:#9ef0b8}
.foot{margin:16px 0 0;font-size:11px;color:#7f92b8;text-align:center;line-height:1.6}
</style>
</head>
<body>
<div class="card">
  <img class="logo" src="${logo}" alt="" onerror="this.style.display='none'">
  <h1>بوابة الحماية</h1>
  <p class="sub">مباشر من أبوخليفة — الدخول للوحة الإدارة بس.<br>مفيش رمز بيتخزن على الجهاز.</p>
  <form id="f" autocomplete="off">
    <label for="pw">كلمة مرور الإدارة</label>
    <div class="pw">
      <input id="pw" type="password" autocomplete="current-password" required dir="ltr" placeholder="••••••••••••">
      <button class="eye" type="button" id="eye">إظهار</button>
    </div>
    <button class="go" type="submit" id="go">دخول</button>
  </form>
  <p class="status" id="st"></p>
  <p class="foot">جلسة آمنة، بتنتهي لوحدها. زرار الخروج بيقفلها فورًا.</p>
</div>
<script>
(function(){
  var f=document.getElementById('f'),pw=document.getElementById('pw'),go=document.getElementById('go'),st=document.getElementById('st');
  document.getElementById('eye').onclick=function(){
    var on=pw.type==='password';pw.type=on?'text':'password';this.textContent=on?'إخفاء':'إظهار';
  };
  function say(m,cls){st.textContent=m;st.className='status'+(cls?' '+cls:'');}
  f.addEventListener('submit',async function(e){
    e.preventDefault();
    var v=pw.value;
    if(!v){say('اكتب كلمة المرور.','err');return;}
    go.disabled=true;say('بيتحقق…');
    try{
      var r=await fetch('/admin/api/login',{method:'POST',credentials:'same-origin',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({password:v})});
      var j={};try{j=await r.json();}catch(_){}
      if(r.ok){say('تم الدخول.','ok');location.replace('/admin/admin.html');return;}
      if(r.status===429){say(j.message||'محاولات كتير. استنى شوية.','err');return;}
      say(j.message||'كلمة المرور غير صحيحة.','err');
      pw.value='';pw.focus();
    }catch(err){say('مش قادر أوصل للبوابة. جرّب تاني.','err');}
    go.disabled=false;
  });
})();
</script>
</body>
</html>`;
}

/* السكربت اللي بيتحقن في كل صفحة إدارة: بيعرّف MBGate وبيحط شريط الخروج */
export function gateScript() {
  return `(function(){
  'use strict';
  if (window.__MB_GATE__) return;
  window.__MB_GATE__ = 1;
  var API = '/admin/api';
  var csrf = null, info = null, waiters = [];

  function headers(extra) {
    var h = { 'Accept': 'application/json' };
    if (extra) for (var k in extra) h[k] = extra[k];
    if (csrf) h['X-MB-CSRF'] = csrf;
    return h;
  }
  async function api(path, opts) {
    opts = opts || {};
    var init = { method: opts.method || 'GET', headers: headers(opts.headers), credentials: 'same-origin' };
    if (opts.body !== undefined) { init.body = JSON.stringify(opts.body); init.headers['Content-Type'] = 'application/json'; }
    var r = await fetch(API + path, init);
    var j = {};
    try { j = await r.json(); } catch (e) {}
    if (r.status === 401) {
      location.replace('/admin/');
      throw new Error('الجلسة انتهت. سجّل الدخول تاني.');
    }
    if (!r.ok) throw new Error(j.message || ('خطأ ' + r.status));
    return j;
  }

  var ready = (async function () {
    try {
      var s = await api('/session');
      csrf = s.csrf; info = s;
    } catch (e) { info = null; }
    waiters.forEach(function (w) { w(info); });
    return info;
  })();

  function need() {
    if (!info) throw new Error('مفيش جلسة دخول. افتح البوابة وسجّل الدخول.');
  }

  window.MBGate = {
    ready: ready,
    session: function () { return info; },
    login: async function (password) {
      var r = await fetch(API + '/login', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: String(password || '') })
      });
      var j = {}; try { j = await r.json(); } catch (e) {}
      if (!r.ok) throw new Error(j.message || 'كلمة المرور غير صحيحة');
      csrf = j.csrf;
      var s = await api('/session'); info = s;
      return s;
    },
    logout: async function () {
      try { await api('/logout', { method: 'POST', body: {} }); } catch (e) {}
      location.replace('/admin/');
    },
    repo: async function () { need(); return { ok: true, repo: 'mubashir-abukhalifa' }; },
    readFile: async function (path) {
      need();
      var j = await api('/file?path=' + encodeURIComponent(path));
      return { content: j.content, sha: j.sha, size: j.size, path: j.path, encoding: 'base64' };
    },
    writeFile: async function (path, content, sha, message) {
      need();
      var j = await api('/file', { method: 'PUT', body: { path: path, content: content, sha: sha || null, message: message } });
      return { content: { sha: j.sha }, sha: j.sha, path: j.path, commit: j.commit };
    },
    upload: async function (path, content, message, sha) {
      need();
      var j = await api('/upload', { method: 'POST', body: { path: path, content: content, message: message, sha: sha || null } });
      return { content: { sha: j.sha }, sha: j.sha, path: j.path, url: j.url };
    }
  };

  function bar() {
    if (document.getElementById('mbGateBar')) return;
    var d = document.createElement('div');
    d.id = 'mbGateBar';
    d.setAttribute('style', 'position:sticky;top:0;z-index:2147483000;display:flex;align-items:center;justify-content:space-between;gap:10px;background:#0b1a40;color:#e6edfb;border-bottom:1px solid rgba(246,197,20,.45);padding:7px 12px;font:13px/1.4 system-ui,Tahoma,Arial,sans-serif;direction:rtl');
    d.innerHTML = '<span>🔒 داخل بوابة الحماية</span>';
    var b = document.createElement('button');
    b.textContent = 'تسجيل الخروج';
    b.setAttribute('style', 'background:transparent;color:#ffb3b3;border:1px solid rgba(229,40,45,.6);border-radius:9px;padding:5px 12px;font:inherit;font-weight:700;cursor:pointer');
    b.onclick = function () { b.disabled = true; b.textContent = 'بيخرج…'; window.MBGate.logout(); };
    d.appendChild(b);
    document.body.insertBefore(d, document.body.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bar);
  else bar();
})();`;
}
