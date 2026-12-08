/* mb-test — نسخة تجريبية للقراءة فقط.
   مفيش أي مسار بيعدّل محتوى الموقع: كل الصفحات والملفات بتتقرا من النسخة المرفوعة مع الوركر نفسه (Static Assets).
   اللي بيتكتب هنا حالة تشغيل بس: جلسات الدخول، عدّادات المحاولات، سجل الأحداث، وإلغاء الجلسات. */

const MIN_ITER = 10000;          /* أقل عدد تكرارات PBKDF2 مقبول في الهاش المخزّن */
const RL_WINDOW = 900;           /* ١٥ دقيقة */
const RL_BAN_AT = 6;             /* بعد ٦ محاولات فاشلة: حظر */
/* سقف عمر الجلسة جوه الوركر نفسه: مهما كتبت أداة الإصدار من ttl، الجلسة ما بتعدّيش ١٢ ساعة.
   ١٢ ساعة = نفس عمر جلسة الباسورد، وكفاية لجلسة مراجعة واحدة. */
const MAX_SESS_TTL = 12 * 3600;
const RL_GLOBAL_MAX = 200;       /* سقف المحاولات لكل ١٠ دقايق على مستوى الموقع كله */
const RL_GLOBAL_WINDOW = 600;    /* نافذة السقف العام: ١٠ دقايق */
const RL_DELAYS = [0, 0, 500, 1000, 2000, 3000];

const HSTS = 'max-age=31536000; includeSubDomains';
const BASE = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': HSTS,
};

const TYPES = {
  html: 'text/html; charset=utf-8', js: 'application/javascript; charset=utf-8',
  mjs: 'application/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json; charset=utf-8',
  txt: 'text/plain; charset=utf-8', xml: 'application/xml; charset=utf-8', svg: 'image/svg+xml',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
  ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff', mp4: 'video/mp4', m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
};
const typeOf = (p) => TYPES[(p.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';

const enc = new TextEncoder();
const utf8 = new TextDecoder('utf-8', { fatal: true });

function b64ToBytes(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const b64 = (buf) => {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
  return btoa(s);
};
function eqConst(a, b) {
  const x = enc.encode(String(a)), y = enc.encode(String(b));
  if (x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}
async function passOk(pw, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 5 || parts[0] !== 'pbkdf2') return false;
  const iter = parseInt(parts[2], 10);
  if (!Number.isFinite(iter) || iter < MIN_ITER) return false;
  const salt = Uint8Array.from(atob(parts[3]), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), { name: 'PBKDF2' }, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, key, 256);
  return eqConst(b64(bits), parts[4]);
}

/* ---------- التحقق من بيانات الدخول (UTF-8 حقيقي) ---------- */
/* كاش داخل الـisolate: التحقق من الباسورد بيكلّف PBKDF2 (CPU عالي) فبنعمله مرة واحدة
   لكل بيانات دخول سليمة، وبعدها بنعتمد على نفس الهيدر لمدة دقيقة. الباسورد لو اتغيّر
   الكاش بيسقط لوحده بعد ٦٠ ثانية على الأكثر. */
const AUTH_OK = new Map();
const AUTH_OK_TTL = 60 * 1000;

async function checkAuth(request, env) {
  /* إعداد ناقص = خدمة مش متاحة، مش محاولة فاشلة: ما بيزوّدش العدّاد وما بيحظرش */
  if (!env.TEST_USER || !env.TEST_PASS_HASH) return { ok: false, tried: false, unavailable: true };
  const h = request.headers.get('Authorization') || '';
  const hit = AUTH_OK.get(h);
  if (hit && hit > Date.now()) return { ok: true, tried: true };
  const m = /^Basic\s+(.+)$/i.exec(h);
  if (!m) return { ok: false, tried: false };
  let raw;
  try { raw = utf8.decode(b64ToBytes(m[1].trim())); } catch { return { ok: false, tried: true }; }
  const i = raw.indexOf(':');
  if (i < 0) return { ok: false, tried: true };
  const user = raw.slice(0, i), pass = raw.slice(i + 1);
  if (!eqConst(user, env.TEST_USER)) return { ok: false, tried: true };
  const ok = await passOk(pass, env.TEST_PASS_HASH);
  if (ok) {
    if (AUTH_OK.size > 64) AUTH_OK.clear();
    AUTH_OK.set(h, Date.now() + AUTH_OK_TTL);
  }
  return { ok, tried: true };
}

/* ---------- تحديد المحاولات: عدّاد دائم في KV ---------- */
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function ipKey(request) {
  /* لو الهيدر غايب (نادر جدًا خلف كلاودفلير): مفتاح فريد للطلب نفسه،
     عشان طلبات بلا هوية ما تحظرش بعضها بمفتاح مشترك. */
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return 'ip:anon:' + randHex(16);
  const d = await crypto.subtle.digest('SHA-256', enc.encode(ip));
  return 'ip:' + hex(d);
}
/* KV هنا "فشل مقفول": أي خطأ في قراءة أو كتابة أو حذف بيرمي KVUnavailable،
   والمستدعي بيرد "مش متاح مؤقتًا". مفيش أي مسار بيرجّع null بدل الخطأ،
   عشان فشل القراءة ما يتقريش أبدًا على إنه "مفيش سجل" = مفيش حظر. */
class KVUnavailable extends Error {}
async function kvGet(env, key) {
  try { return await env.TEST_RL.get(key); } catch (e) { throw new KVUnavailable('read'); }
}
async function kvPut(env, key, val, ttl) {
  try { await env.TEST_RL.put(key, val, ttl ? { expirationTtl: Math.max(60, ttl) } : undefined); }
  catch (e) { throw new KVUnavailable('write'); }
}
async function kvDel(env, key) {
  try { await env.TEST_RL.delete(key); } catch (e) { throw new KVUnavailable('delete'); }
}
/* حجز المحاولة بقى ذرّي في الكائن المخصص: القراءة والزيادة والقرار في عملية واحدة
   متسلسلة جوه الكائن، فمفيش سباق بين طلبات متزامنة.
   أي فشل في الكائن = رفض (فشل مقفول)، والمحاولة ما بتتحسبش مسموحة. */
async function reserveAttempt(env, name, limit, windowMs) {
  let r = null;
  try {
    const stub = env.RV_GATE.get(env.RV_GATE.idFromName(name));
    r = await stub.fetch('https://rl.internal/reserve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ limit, windowMs }),
    });
  } catch (e) { throw new KVUnavailable('reserve'); }
  if (!r || !r.ok) throw new KVUnavailable('reserve');
  let j = null;
  try { j = await r.json(); } catch (e) { throw new KVUnavailable('reserve'); }
  if (!j || j.ok !== true || typeof j.blocked !== 'boolean') throw new KVUnavailable('reserve');
  return j;
}

/* تصفير عدّاد العنوان بعد نجاح الدخول: أفضل جهد، وفشله ما بيفشّلش الدخول */
async function resetAttempts(env, name) {
  try {
    const stub = env.RV_GATE.get(env.RV_GATE.idFromName(name));
    await stub.fetch('https://rl.internal/reset', { method: 'POST' });
  } catch (e) { /* تجاهل */ }
}
const deny = (request, url) => {
  /* فصل الاستجابات: طلبات البيانات بترجع JSON، والصفحات بترجع شاشة عربية مفهومة.
     مفيش WWW-Authenticate خلاص، عشان المتصفح ما يطلعش نافذة تسجيل دخول أصلية. */
  if (wantsJson(request, url)) {
    return new Response(JSON.stringify({ ok: false, error: 'unauthenticated', message: 'الجلسة انتهت، محتاج رابط دخول جديد.' }), {
      status: 401,
      headers: { ...BASE, 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
  return screen(401, 'الجلسة انتهت',
    'مفيش جلسة صالحة على المتصفح ده. لو معاك رابط دخول، افتحه تاني من الرسالة اللي وصلك. لو الرابط ما اشتغلش، اطلب رابط جديد.',
    { 'Content-Type': 'text/html; charset=utf-8' });
};
/* طلبات البيانات (JSON) بتتميز عن طلبات الصفحات عشان كل نوع ياخد رده المناسب */
const wantsJson = (request, url) => {
  if (/^\/(data|api)\//.test(url.pathname)) return true;
  if (request.headers.get('Sec-Fetch-Mode') === 'cors') return true;
  const a = (request.headers.get('Accept') || '').toLowerCase();
  return a.indexOf('application/json') >= 0 && a.indexOf('text/html') < 0;
};
const blocked = (retry) => new Response('محاولات كتير. جرّب بعد شوية.', {
  status: 429,
  headers: { ...BASE, 'Retry-After': String(Math.max(1, retry)), 'Clear-Site-Data': '"cache", "cookies"', 'Content-Type': 'text/plain; charset=utf-8' },
});
const nf = () => new Response('Not Found', { status: 404, headers: { ...BASE, 'Content-Type': 'text/plain; charset=utf-8' } });

/* صفحة 404 الحقيقية من الباندل، بنفس شكل الموقع، بدل نص "Not Found" */
async function notFoundPage(request, env) {
  try {
    const r = await env.ASSETS.fetch(new Request('https://assets.internal/404.html', { method: 'GET' }));
    if (r.ok) {
      const body = request.method === 'HEAD' ? null : await r.arrayBuffer();
      return new Response(body, { status: 404, headers: { ...BASE, 'Content-Type': 'text/html; charset=utf-8' } });
    }
  } catch (e) {}
  return nf();
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- شاشات الرفض: صفحة واضحة بالعربي، من غير أي كوكي ومن غير أي محتوى ---------- */
function screen(status, title, body, extra = {}) {
  const html = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title>'
    + '<style>'
    + 'html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center;'
    + 'background:#0f172a;color:#e8eef8;font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;padding:24px}'
    + '.b{max-width:470px;background:#16213c;border:1px solid #24365c;border-radius:16px;padding:28px 26px;text-align:center}'
    + 'h1{font-size:20px;margin:0 0 12px}p{margin:0;line-height:1.8;color:#b9c7dd;font-size:15px}'
    + '.c{margin-top:18px;font-size:13px;color:#7f8fa8}'
    + '</style></head><body><div class="b"><h1>' + title + '</h1><p>' + body + '</p>'
    + '<div class="c">مباشر من أبوخليفة</div></div></body></html>';
  return new Response(html, { status, headers: {
    ...BASE, ...extra,
    'Content-Type': 'text/html; charset=utf-8',
    /* على شاشات البوابة بس: الستايل مضمّن فبنسمح به، ومفيش أي مصدر تاني */
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  } });
}
/* فشل KV أو فشل الكائن: 503 بشاشة واضحة، مفيش محتوى ومفيش Set-Cookie */
const unavailable = () => screen(503, 'الخدمة مش متاحة مؤقتًا',
  'حصلت مشكلة مؤقتة في التحقق من الدخول، فمنعنا الطلب بدل ما نعدّيه من غير فحص. جرّب تاني بعد دقيقة.',
  { 'Retry-After': '60' });
const linkSpent = () => screen(410, 'الكود ده استُخدم خلاص',
  'كل رابط دخول بيشتغل مرة واحدة بس، والرابط ده اتفتح قبل كده. لو محتاج تدخل، اطلب رابط جديد.');
const linkInvalid = () => screen(403, 'الكود غلط',
  'الكود ده مش صالح أو انتهت مدته. <a href="/gate" style="color:#93c5fd;text-decoration:none">جرّب تاني</a>، أو اطلب كود جديد.');

/* صفحة الدخول: خانة واحدة بس. الكود بيتسجل في جسم POST ومش بيظهر في الرابط ولا في أي سجل.
   الـCSP هنا بتسمح بالفورم لنفس الموقع، ومفيش أي سكربت على الصفحة. */
function gateForm() {
  const html = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>دخول النسخة التجريبية</title>'
    + '<style>'
    + 'html,body{margin:0;min-height:100%}body{display:flex;align-items:center;justify-content:center;'
    + 'background:#0f172a;color:#e8eef8;font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;padding:24px}'
    + '.b{max-width:470px;width:100%;background:#16213c;border:1px solid #24365c;border-radius:16px;padding:28px 26px;text-align:center}'
    + 'h1{font-size:20px;margin:0 0 12px}p{margin:0 0 16px;line-height:1.8;color:#b9c7dd;font-size:15px}'
    + 'input{width:100%;box-sizing:border-box;padding:14px;border-radius:12px;border:1px solid #2f4570;'
    + 'background:#0f172a;color:#e8eef8;font-size:16px;font-family:inherit;text-align:center;letter-spacing:1px}'
    + 'button{margin-top:14px;width:100%;padding:14px;border:0;border-radius:12px;background:#2563eb;color:#fff;'
    + 'font-size:16px;font-family:inherit}'
    + '.c{margin-top:18px;font-size:13px;color:#7f8fa8}'
    + '</style></head><body><div class="b"><h1>دخول النسخة التجريبية</h1>'
    + '<p>اكتب الكود اللي وصلك، وبعدها هتدخل على المحتوى على طول.</p>'
    + '<form method="POST" action="/gate">'
    + '<input type="text" name="rt" inputmode="text" autocomplete="off" autocapitalize="none" '
    + 'autocorrect="off" spellcheck="false" placeholder="الكود" required>'
    + '<button type="submit">دخول</button></form>'
    + '<div class="c">مباشر من أبوخليفة</div></div></body></html>';
  return new Response(html, { status: 200, headers: {
    ...BASE,
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  } });
}

const SW_STUB = "/* النسخة التجريبية من الموقع — مفيش أي كاش.\n   الـservice worker ده بيمسح كل الكاشات القديمة ويلغي تسجيل نفسه،\n   عشان أي متصفح كان مخزّن نسخة قديمة مايفضلش يخدمها. */\nconst VERSION = 'mb-test-sw-2';\nself.addEventListener('install', function () { self.skipWaiting(); });\nself.addEventListener('activate', function (event) {\n  event.waitUntil((async function () {\n    try {\n      const keys = await caches.keys();\n      await Promise.all(keys.map(function (k) { return caches.delete(k); }));\n    } catch (e) {}\n    try { await self.registration.unregister(); } catch (e) {}\n    try {\n      const cs = await self.clients.matchAll({ type: 'window' });\n      cs.forEach(function (c) { c.navigate(c.url); });\n    } catch (e) {}\n  })());\n});\nself.addEventListener('message', function (e) { if (e.data === 'version') e.source && e.source.postMessage(VERSION); });\n";

/* ---------- بوابة مراجعة مؤقتة: قراءة فقط، بمدة، قابلة للإلغاء، ومسجّلة ---------- */
const RV_COOKIE = 'mbrv';
const RV_PATH = 'rv:tok:';
/* مفتاح الرمز في KV بصمة SHA-256 مش الرمز نفسه:
   اللي يشوف محتوى KV ما يقدرش يستخرج رمز صالح منه. */
async function tokKey(env, tok) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode('rvkey1|' + tok));
  return RV_PATH + hex(d);
}
const RV_SESS = 'rv:sess:';
/* رقم إصدار عام للجلسات: تغييره بمفتاح واحد يلغي كل جلسات المراجعة وجلسات الباسورد مع بعض،
   من غير ما نمسح ولا صف جلسة. الفحص على السيرفر في كل طلب، فكوكي قديمة لوحدها ما بتنفعش. */
const RV_EPOCH = 'rv:epoch';

async function revEpoch(env) {
  const v = await kvGet(env, RV_EPOCH);
  if (!v) return 0;
  try {
    const o = JSON.parse(v);
    return Number.isFinite(o.ep) && o.ep >= 0 ? o.ep : 0;
  } catch (e) { return 0; }
}
const RV_EVT = 'rv:evt:';        /* سجل أحداث الدخول والخروج: مفتاح لكل حدث، مش لكل طلب */
const AUDIT_TTL = 30 * 24 * 3600; /* سجل الأحداث والجلسة بيفضل ٣٠ يوم كأثر للمراجعة */

function getCookie(request, name) {
  const c = request.headers.get('Cookie') || '';
  for (const part of c.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}
const randHex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');

async function reviewGate(request, env, url, ctx) {
  /* (أ) اللينك: ?rt=<رمز> — بيتحوّل لكوكي جلسة وبيتشال من العنوان.
     الكتابة الوحيدة هنا: سطر الجلسة نفسه، وهو كمان سطر الدخول في السجل (فيه وقت الدخول ووقت الانتهاء). */
  /* (أ) الرمز مابقاش بييجي في العنوان خالص.
     أي طلب فيه ?rt= بيترفض، عشان التوكن ما يتسجلش في أي سجل طلبات عند أي وسيط. */
  const tok = url.searchParams.get('rt');
  if (tok) {
    return {
      ok: false,
      res: screen(400, 'الرابط ده مش صالح',
        'الروابط اللي بتحمل رمز الدخول في العنوان مابقاش ليها مفعول. دخول النسخة التجريبية بقى من شاشة الدخول جوه التطبيق.'),
    };
  }

  /* (ب) الكوكي: قراءة واحدة من KV، وصفر كتابة. الانتهاء بيحصل لوحده من غير أي كتابة:
     السطر بيفضل في السجل، والحاجب بيرفضه بعد exp، والفرق بين "خروج" و"انتهاء" هو وجود out. */
  const sid = getCookie(request, RV_COOKIE);
  if (!sid || !/^[0-9a-f]{36}$/.test(sid)) return { ok: false };
  let sess = null;
  try { sess = await kvGet(env, RV_SESS + sid); }
  catch { return { ok: false, res: unavailable() }; }
  if (!sess) return { ok: false };
  let o = null;
  try { o = JSON.parse(sess); } catch { o = null; }
  if (!o || o.out || !Number.isFinite(o.exp) || Date.now() >= o.exp) return { ok: false };
  /* السقف بيتفرض كمان وقت الفحص: صف جلسة عمره أطول من MAX_SESS_TTL بيترفض،
     فمفيش مسار — حتى لو الصف اتكتب بإيد — يعدّي السقف. */
  if (!Number.isFinite(o.in) || o.in > o.exp || o.exp - o.in > MAX_SESS_TTL * 1000) return { ok: false };
  /* الإلغاء العام: صف الجلسة لازم يكون من نفس إصدار الجلسات الحالي */
  let ep;
  try { ep = await revEpoch(env); } catch (e) { return { ok: false, res: unavailable() }; }
  if ((Number.isFinite(o.ep) ? o.ep : 0) !== ep) return { ok: false };
  return { ok: true };
}


/* ---------- استقبال رمز الدخول في جسم POST ----------
   الرمز بيمشي في جسم الطلب بس: مش في العنوان، ومش في أي سجل.
   الوركر مفيهوش أي console.* فالجسم ما بيتطبعش في أي مكان. */
const GATE_POST_PATH = '/gate';
const GATE_BODY_MAX = 2048;

/* قراءة الجسم بحد أقصى أثناء القراءة نفسها.
   مش بنعتمد على Content-Length لأنه ممكن يكون غايب أو غلط،
   والقراءة بتتوقف فورًا لما العدد يعدّي الحد. */
async function readBodyCapped(request, max) {
  if (!request.body) return { ok: true, text: '' };
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const step = await reader.read();
      if (step.done) break;
      total += step.value.byteLength;
      if (total > max) {
        try { await reader.cancel(); } catch (e) { /* المقصود: بنقطع القراءة */ }
        return { ok: false, tooBig: true };
      }
      chunks.push(step.value);
    }
  } catch (e) {
    try { await reader.cancel(); } catch (e2) { /* المقصود: بنقطع القراءة */ }
    return { ok: false };
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { buf.set(c, off); off += c.byteLength; }
  try { return { ok: true, text: new TextDecoder('utf-8').decode(buf) }; }
  catch (e) { return { ok: false }; }
}

/* عدّاد محاولات مسار الرمز: نفس نمط عدّاد الـIP، بمفتاح مستقل 'gk:'
   عشان ما يلمسش عدّاد الباسورد. صاحب جلسة سليمة ما بيتحظرش. */
async function gatePost(request, env, url, ctx) {
  /* ٠) حجز المحاولة بشكل ذرّي في الكائن المخصص، قبل أي قراءة للجسم أو للرمز.
     المحاولة بتتحسب هنا مرة واحدة، ومفيش أي عدّ تاني بعد كده. */
  let gkName = null;
  let gres = null;
  const rv0 = await reviewGate(request, env, url, ctx);
  if (!rv0.ok) {
    let ip;
    try { ip = await ipKey(request); } catch { return unavailable(); }
    gkName = 'rl:gk:' + ip;
    try { gres = await reserveAttempt(env, gkName, RL_BAN_AT, RL_WINDOW * 1000); }
    catch { return unavailable(); }
    if (gres.blocked) {
      const waitS = gres.retry || RL_WINDOW;
      return screen(429, 'محاولات كتير',
        'حاولت أكتر من المسموح في وقت قصير. استنى ' + Math.ceil(waitS / 60) + ' دقيقة وجرّب تاني.',
        { 'Retry-After': String(waitS) });
    }
  }
  /* المحاولة اتحسبت خلاص وقت الحجز، فمفيش عدّ تاني عند الفشل */
  const fail = async () => {};
  const ctype = (request.headers.get('Content-Type') || '').toLowerCase();
  if (ctype.indexOf('application/x-www-form-urlencoded') < 0) {
    return screen(415, 'طلب مش مدعوم', 'الدخول لازم يتبعت من شاشة الدخول جوه التطبيق.');
  }
  const rd = await readBodyCapped(request, GATE_BODY_MAX);
  if (!rd.ok) {
    if (rd.tooBig) return screen(413, 'الطلب كبير', 'الرمز أطول من المسموح.');
    return linkInvalid();
  }
  /* الجسم لازم يكون معامل واحد بالظبط: rt=<رمز>.
     المطابقة على الجسم كله بتمنع بالتصميم: تكرار rt، أي معامل زيادة،
     وأي ترميز نسبي (%) — فمفيش decodeURIComponent على مسار الدخول خلاص. */
  /* تسامح مع مسافة أو سطر جديد جاي من اللصق: بنشيل المسافات المشفّرة من الأطراف بس،
     ومفيش أي فك ترميز للكود نفسه. */
  const bodyText = String(rd.text || '')
    .replace(/^(?:\+|%20|%09|\s)+/i, '')
    .replace(/(?:\+|%20|%09|\s)+$/i, '');
  const m = /^rt=([0-9a-zA-Z_-]{16,128})$/.exec(bodyText);
  if (!m) { await fail(); return linkInvalid(); }
  const tok = m[1];
  if (!env.SESSION_KEY || !env.RV_GATE) return unavailable();

  /* سطر الرابط: فشل القراءة = رفض صريح، مش "رابط مش موجود" */
  let rec = null;
  try { rec = await kvGet(env, await tokKey(env, tok)); }
  catch { return unavailable(); }
  if (!rec) { await fail(); return linkInvalid(); }
  /* سطر الرمز لازم يحمل ttl صالح: غايب أو سالب أو مش رقم = رفض، مش قبول بالافتراضي.
     وفوق كده السقف: أي ttl أكبر من MAX_SESS_TTL بيتقص ليه. */
  let ttl = 0;
  try {
    const o = JSON.parse(rec);
    if (!o || typeof o.ttl !== 'number' || !Number.isFinite(o.ttl) || o.ttl <= 0) { await fail(); return linkInvalid(); }
    ttl = o.ttl;
  } catch { return linkInvalid(); }
  if (ttl > MAX_SESS_TTL) ttl = MAX_SESS_TTL;

  /* الاستهلاك وإنشاء الجلسة بقوا خطوة واحدة جوه الكائن نفسه.
     الكائن بيرجع sid أو ما بيستهلكش — مفيش حالة "رمز اتحرق ومفيش جلسة". */
  let sid = null;
  try {
    const stub = env.RV_GATE.get(env.RV_GATE.idFromName(await tokenObjId(env, tok)));
    const r = await stub.fetch('https://rv-token.internal/redeem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl, p: url.pathname.slice(0, 180), ep: await revEpoch(env) }),
    });
    if (r.status === 410) { await fail(); return linkSpent(); }
    if (r.status === 400) { await fail(); return linkInvalid(); }
    if (!r.ok) return unavailable();
    const j = await r.json();
    if (!j || j.ok !== true || typeof j.sid !== 'string' || !/^[0-9a-f]{36}$/.test(j.sid)) return unavailable();
    sid = j.sid;
  } catch { return unavailable(); }

  /* نجاح: بنصفّر العدّاد (أفضل جهد — فشل الحذف ما بيفشّلش الدخول) */
  if (gkName) await resetAttempts(env, gkName);
  return new Response(null, {
    status: 303,
    headers: {
      ...BASE,
      Location: '/',
      'Set-Cookie': `${RV_COOKIE}=${sid}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${ttl}`,
    },
  });
}

/* ---------- جلسة موقّعة بعد نجاح الباسورد: عشان PBKDF2 يتعمل مرة واحدة للمتصفح ---------- */
const SESS_COOKIE = 'mbauth';
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function sessMac(env, exp, ep) {
  const key = await crypto.subtle.importKey('raw', enc.encode(env.SESSION_KEY || ''), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode('mb1|' + exp + '|' + ep)));
}
/* إلغاء الجلسة من على السيرفر: بصمة الكوكي الموقّع بتتكتب في قائمة إلغاء عند الخروج،
   فأي نسخة قديمة من الكوكي بترجع مرفوضة حتى لو التوقيع نفسه لسه صحيح. */
const REV_KEY = 'rv:rev:';
async function macHex(mac) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(mac));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function sessOk(env, request) {
  if (!env.SESSION_KEY) return false;
  const v = getCookie(request, SESS_COOKIE);
  if (!v || v.indexOf('.') < 0) return false;
  const [expS, mac] = v.split('.');
  const exp = parseInt(expS, 10);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  /* نفس السقف على جلسة الباسورد: كوكي بعمر أطول من السقف بيترفض */
  if (exp - Date.now() > MAX_SESS_TTL * 1000) return false;
  /* الإلغاء العام بيدخل في التوقيع نفسه: بعد رفع الإصدار، كل الكوكيز القديمة ما بتتحققش */
  let ep;
  try { ep = await revEpoch(env); } catch (e) { return false; }
  const want = await sessMac(env, exp, ep);
  if (!eqConst(mac, want)) return false;
  /* لو قراءة قائمة الإلغاء فشلت: رفض (فشل مغلق) */
  try {
    if (await kvGet(env, REV_KEY + (await macHex(mac)))) return false;
  } catch (e) { return false; }
  return true;
}

/* ---------- معرّف حتمي للكائن المشتق من التوكن ----------
   HMAC-SHA256(SESSION_KEY, 'rvobj1|' + التوكن): نفس التوكن دايمًا بيدي نفس المعرّف،
   والتوكن الخام ما بيتخزنش في اسم الكائن ولا في أي سجل. */
async function tokenObjId(env, tok) {
  const key = await crypto.subtle.importKey('raw', enc.encode(env.SESSION_KEY || ''), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode('rvobj1|' + tok)));
}

/* ---------- سعر الدولار: مصدر رسمي، تحقق، وحفظ في KV ---------- */
const PRICE_KEY = 'px:usd:v1';
const PRICE_MAX_AGE = 6 * 3600 * 1000;   /* بعد ٦ ساعات بنحاول نحدّث */
const PRICE_MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };

/* حدود الحماية الحالية نفسها: 5 < السعر < 500، والشراء أقل من البيع */
function priceOk(n) { return typeof n === 'number' && isFinite(n) && n > 5 && n < 500; }
function parseCbeDate(s) {
  const m = /([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/.exec(String(s || ''));
  if (!m) return null;
  const mo = PRICE_MONTHS[m[1].toLowerCase()];
  if (!mo) return null;
  const iso = m[3] + '-' + String(mo).padStart(2, '0') + '-' + String(m[2]).padStart(2, '0');
  return iso;
}

/* قراءة المصدر الرسمي: البنك المركزي المصري.
   الصفحة فيها تابين: سعر الصرف الرسمي (CBE Exchange Rate) ومتوسط أسعار العملاء (Average Client Rate).
   بنقرا التابين ونعتمد الرسمي للعرض، وبنسجّل التاني كمرجع.
   ملاحظة: موقع البنك بيرفض أي User-Agent مش متصفح، فبنبعت UA متصفح عادي. */
function cbeRows(seg) {
  const vals = [...seg.matchAll(/class="[^"]*fex-currency-detail[^"]*"[^>]*>([^<]*)</g)]
    .map((m) => m[1].replace(/\s+/g, ' ').trim());
  const out = [];
  for (let k = 0; k + 2 < vals.length; k += 3) out.push({ name: vals[k], buy: Number(vals[k + 1]), sell: Number(vals[k + 2]) });
  return out;
}
function cbeNote(seg) {
  const m = /class="[^"]*listing-note[^"]*"[^>]*>([^<]*)</.exec(seg);
  return m ? m[1].replace(/\s+/g, ' ').trim() : '';
}
function parseCbe(html) {
  const cut = html.indexOf('allTabsContainer');
  const body = cut >= 0 ? html.slice(cut) : html;
  const starts = [...body.matchAll(/<div class="tab-container" data-tab-index="\d+">/g)].map((m) => m.index);
  if (!starts.length) return null;
  const segs = starts.map((st, k) => body.slice(st, k + 1 < starts.length ? starts[k + 1] : body.length));
  let official = null, average = null;
  for (const seg of segs) {
    const note = cbeNote(seg);
    const usd = cbeRows(seg).find((r) => /dollar/i.test(r.name));
    if (!usd) continue;
    const dm = /([A-Za-z]+ \d{1,2}, \d{4})/.exec(seg);
    const date = dm ? parseCbeDate(dm[1]) : null;
    const rec = { buy: usd.buy, sell: usd.sell, date };
    if (/CBE Exchange Rate/i.test(note)) official = rec;
    else if (/Average Client Rate/i.test(note)) average = rec;
  }
  const pick = official || average;
  if (!pick) return null;
  return { buy: pick.buy, sell: pick.sell, date: pick.date, average: average || null };
}

async function fetchCbe() {
  const res = await fetch('https://www.cbe.org.eg/en', {
    headers: {
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      accept: 'text/html,application/xhtml+xml',
      'accept-language': 'en-US,en;q=0.9',
    },
    cf: { cacheTtl: 0 },
  });
  if (!res.ok) return { ok: false, why: 'source http ' + res.status };
  const html = await res.text();
  if (!/fex-currency-detail/.test(html)) return { ok: false, why: 'rates block not found' };
  const got = parseCbe(html);
  if (!got) return { ok: false, why: 'usd row not found' };
  if (!priceOk(got.buy) || !priceOk(got.sell) || !(got.buy < got.sell)) return { ok: false, why: 'values out of range' };
  if (!got.date) return { ok: false, why: 'date not found' };
  const age = Date.now() - Date.parse(got.date + 'T00:00:00Z');
  if (!isFinite(age) || age > 10 * 864e5) return { ok: false, why: 'date too old' };
  return { ok: true, buy: got.buy, sell: got.sell, date: got.date, average: got.average };
}

/* التحديث: بيحفظ بس لو المصدر رجع قيم عدّت التحقق. مفيش أي قيمة تجريبية هنا. */
async function refreshUsd(env) {
  let got;
  try { got = await fetchCbe(); }
  catch (e) { return { ok: false, why: 'fetch failed' }; }
  if (!got.ok) return got;
  const rec = {
    buy: got.buy, sell: got.sell, date: got.date,
    fetched_at: new Date().toISOString(),
    src: 'البنك المركزي المصري',
    url: 'https://www.cbe.org.eg/en',
    type: 'cbe_official_rate',
    label: 'سعر الصرف الرسمي',
    average: got.average || null,
  };
  try { await env.TEST_RL.put(PRICE_KEY, JSON.stringify(rec), { expirationTtl: 30 * 24 * 3600 }); }
  catch (e) { return { ok: false, why: 'kv write failed' }; }
  return { ok: true, rec };
}

async function pricesResponse(env) {
  let live = null;
  try {
    const v = await env.TEST_RL.get(PRICE_KEY);
    if (v) live = JSON.parse(v);
  } catch (e) { live = null; }
  const stale = !live || !live.fetched_at || (Date.now() - Date.parse(live.fetched_at)) > PRICE_MAX_AGE;
  if (stale) {
    const got = await refreshUsd(env);
    if (got.ok) live = got.rec;
  }
  let j = null;
  try {
    const base = await env.ASSETS.fetch(new Request('https://assets.internal/data/prices.json', { method: 'GET' }));
    if (base.ok) j = JSON.parse(await base.text());
  } catch (e) { j = null; }
  if (!j || typeof j !== 'object') j = {};
  if (live && priceOk(live.buy) && priceOk(live.sell) && live.buy < live.sell) {
    j.usd = { buy: live.buy, sell: live.sell, src: live.src, url: live.url, date: live.date, type: live.type, label: live.label || '', fetched_at: live.fetched_at };
  } else {
    /* مفيش سعر متحقق: بنقولها صريح بدل ما نعرض قيمة تجريبية */
    j.usd = { unavailable: true, src: 'البنك المركزي المصري', url: 'https://www.cbe.org.eg/en' };
  }
  return new Response(JSON.stringify(j), { status: 200, headers: { ...BASE, 'Content-Type': 'application/json; charset=utf-8' } });
}

/* صفحة الأجهزة: زرار واحد يلغي كل الجلسات من كل جهاز.
   الـCSP هنا بتسمح بالفورم لنفس الموقع بس (form-action 'self')، بعكس شاشات البوابة. */
function sessionsPage(ep, setCookie) {
  const html = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>الأجهزة والجلسات</title>'
    + '<style>'
    + 'html,body{margin:0;min-height:100%}body{display:flex;align-items:center;justify-content:center;'
    + 'background:#0f172a;color:#e8eef8;font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;padding:24px}'
    + '.b{max-width:470px;background:#16213c;border:1px solid #24365c;border-radius:16px;padding:28px 26px;text-align:center}'
    + 'h1{font-size:20px;margin:0 0 12px}p{margin:0 0 8px;line-height:1.8;color:#b9c7dd;font-size:15px}'
    + '.c{margin-top:18px;font-size:13px;color:#7f8fa8}'
    + 'button{margin-top:16px;width:100%;padding:14px;border:0;border-radius:12px;background:#b91c1c;color:#fff;font-size:16px;font-family:inherit}'
    + '</style></head><body><div class="b"><h1>الأجهزة والجلسات</h1>'
    + '<p>إصدار الجلسات الحالي: ' + ep + '</p>'
    + '<p>لو ضغطت الزرار، كل جهاز داخل دلوقتي هيخرج، ومنهم الجهاز اللي إنت عليه.</p>'
    + '<form method="POST" action="/revoke-all"><button type="submit">إلغاء كل الجلسات من كل الأجهزة</button></form>'
    + '<div class="c">مباشر من أبوخليفة</div></div></body></html>';
  const h = new Headers({
    ...BASE,
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  });
  if (setCookie) h.set('Set-Cookie', setCookie);
  return new Response(html, { status: 200, headers: h });
}

/* ---------- كائن مخصص لكل رابط دخول (Durable Object، SQLite) ----------
   الاستهلاك مرة واحدة وبشكل ذري: blockConcurrencyWhile بيمنع أي طلب تاني للكائن
   من إنه يشتغل في نص العملية، فالطلب المتزامن بيستنى وبعدين بيلاقي الرابط مستهلك.
   الكتابة لازم تنجح قبل ما نرجّع ok، فلو الكتابة فشلت مفيش جلسة ومفيش حرق للرابط. */
const doJson = (o, status) => new Response(JSON.stringify(o),
  { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export class ReviewToken {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }

  /* /reserve: حجز محاولة ذرّي. القراءة والزيادة والقرار في عملية واحدة متسلسلة
     جوّه الكائن (blockConcurrencyWhile)، فالطلبات المتزامنة بتتصفّ ورا بعضها، ومفيش سباق. */
  async reserve(request) {
    let out = null;
    let bad = false;
    try {
      const b = await request.json();
      const limit = b && b.limit;
      const windowMs = b && b.windowMs;
      if (!Number.isFinite(limit) || limit < 1 || !Number.isFinite(windowMs) || windowMs < 1000) {
        bad = true;
      } else {
        await this.ctx.blockConcurrencyWhile(async () => {
          const now = Date.now();
          const rec = await this.ctx.storage.get('r');
          if (rec && rec.ban && rec.ban > now) {
            out = { ok: true, blocked: true, retry: Math.ceil((rec.ban - now) / 1000), n: rec.n };
            return;
          }
          const fresh = !rec || !rec.first || now - rec.first > windowMs;
          const n = fresh ? 1 : rec.n + 1;
          const ban = n >= limit ? now + windowMs : 0;
          await this.ctx.storage.put('r', { n, first: fresh ? now : rec.first, ban });
          out = { ok: true, blocked: false, n, ban };
        });
      }
    } catch (e) {
      return doJson({ ok: false, outcome: 'error' }, 500);
    }
    if (bad) return doJson({ ok: false, outcome: 'bad_request' }, 400);
    if (!out) return doJson({ ok: false, outcome: 'error' }, 500);
    return doJson(out, 200);
  }

  /* /redeem: بيعمل الجلسة ويستهلك الرمز في خطوة واحدة متسلسلة.
     الترتيب مقصود: الجلسة الأول، والاستهلاك بعدها. لو كتابة الجلسة فشلت،
     الرمز ما بيتحرقش والمستخدم يقدر يجرّب تاني بنفس الرمز. */
  async fetch(request) {
    const u = new URL(request.url);
    if (request.method !== 'POST') return doJson({ ok: false, outcome: 'bad_request' }, 400);
    /* حجز محاولة (عدّاد عنوان أو عدّاد عام) وتصفيره بعد نجاح الدخول */
    if (u.pathname === '/reserve') return await this.reserve(request);
    if (u.pathname === '/reset') {
      try {
        await this.ctx.blockConcurrencyWhile(async () => { await this.ctx.storage.delete('r'); });
      } catch (e) { return doJson({ ok: false, outcome: 'error' }, 500); }
      return doJson({ ok: true, outcome: 'reset' }, 200);
    }
    if (u.pathname !== '/redeem') {
      return doJson({ ok: false, outcome: 'bad_request' }, 400);
    }
    let outcome = 'error';
    let sid = null;
    try {
      await this.ctx.blockConcurrencyWhile(async () => {
        const used = await this.ctx.storage.get('u');
        if (used !== undefined && used !== null) { outcome = 'used'; return; }
        let ttl = 12 * 3600;
        let p = '/gate';
        let ep = 0;
        try {
          const b = await request.json();
          if (!b || typeof b.ttl !== 'number' || !Number.isFinite(b.ttl) || b.ttl <= 0) { outcome = 'bad_ttl'; return; }
          ttl = Math.min(b.ttl, MAX_SESS_TTL);
          if (b && typeof b.p === 'string') p = b.p.slice(0, 180);
          if (b && Number.isFinite(b.ep) && b.ep >= 0) ep = b.ep;
        } catch (e) { /* جسم مش JSON: بنكمل بالقيم الافتراضية */ }
        const cand = randHex(18);
        const inAt = Date.now();
        await kvPut(this.env, RV_SESS + cand,
          JSON.stringify({ k: 'rv-in', in: inAt, exp: inAt + ttl * 1000, p, ep }),
          AUDIT_TTL);
        await this.ctx.storage.put('u', inAt);
        sid = cand;
        outcome = 'ok';
      });
    } catch (e) {
      outcome = 'error';
      sid = null;
    }
    if (outcome === 'bad_ttl') return doJson({ ok: false, outcome: 'bad_ttl' }, 400);
    if (outcome === 'used') return doJson({ ok: false, outcome: 'used' }, 410);
    if (outcome !== 'ok' || !sid) return doJson({ ok: false, outcome: 'error' }, 500);
    return doJson({ ok: true, outcome: 'ok', sid }, 200);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    /* ١) HTTPS إجباري على كل اتصال */
    if (url.protocol !== 'https:') {
      const to = new URL(url.href);
      to.protocol = 'https:';
      return new Response(null, { status: 308, headers: { ...BASE, Location: to.href } });
    }

    /* الملفات بقت جوّه الوركر (Static Assets). لو الربط مش موجود الوركر يرفض يشتغل. */
    if (!env.ASSETS) {
      return new Response('misconfigured', { status: 500, headers: { ...BASE, 'Content-Type': 'text/plain; charset=utf-8' } });
    }

    /* ٢) الـservice worker: نسخة بتلغي نفسها، وقبل بوابة الدخول عشان المتصفح يقدر يشيل
       الـservice worker بتاع الإنتاج المسجّل على نفس الدومين حتى لو مش مسجّل دخول */
    if (url.pathname === '/sw.js') {
      return new Response(SW_STUB, { status: 200, headers: { ...BASE, 'Content-Type': TYPES.js } });
    }

    /* ٢-ب) صفحة «تم تسجيل الخروج»: عامة وقبل بوابة الدخول،
       عشان المستخدم يشوف رسالة مفهومة بدل صفحة 401 فاضية */
    if (url.pathname === '/logged-out' || url.pathname === '/logged-out/') {
      return screen(200, 'تم تسجيل الخروج بنجاح',
        'الجلسة اتلغت من على السيرفر، والكوكيز اتمسحت من المتصفح. مفيش أي صفحة محمية مفتوحة دلوقتي. لو عايز تدخل تاني، استخدم رابط الدخول اللي وصلك — ولو مش معاك، اطلب رابط جديد.');
    }

    /* ٢-ج) دخول النسخة التجريبية: الرمز في جسم POST بس، مفيش رمز في أي عنوان */
    if (url.pathname === GATE_POST_PATH) {
      if (request.method === 'GET' || request.method === 'HEAD') return gateForm();
      if (request.method !== 'POST') {
        return screen(405, 'طريقة مش مسموحة', 'الدخول بيتبعت من صفحة الدخول.');
      }
      return await gatePost(request, env, url, ctx);
    }

    /* ٣) بوابة المراجعة المؤقتة: كوكي قراءة فقط، بمدة، وقابلة للإلغاء من KV */
    let setCookie = '';
    const rv = await reviewGate(request, env, url, ctx);
    if (rv.redirect) return rv.redirect;
    if (rv.res) return rv.res;

    if (!rv.ok) {
      /* ٤) الحظر قبل أي حاجة: عدّاد دائم في KV. أي فشل في القراءة = رفض فوري،
         قبل أي فحص باسورد، وبشاشة "مش متاح مؤقتًا" مش 401. */
      /* جلسة الباسورد السليمة بتتفحص قبل أي عدّاد:
         صاحب جلسة سليمة ما بيتقفلش بسبب محاولات حد تاني، والحماية من التخمين ما بتتأثرش
         لأن أي طلب من غير جلسة سليمة لسه بيعدي على العدّاد. */
      const sess = await sessOk(env, request);
      let ipName = null;
      let ipRes = null;
      let a = sess ? { ok: true, tried: true, sess: true } : null;
      if (!a) {
        /* ٤) حجز المحاولة ذرّيًا: عدّاد العنوان، وبعده عدّاد الموقع العام.
           أي فشل في الكائن = 503 رفض، والمحاولة ما بتتحسبش مسموحة. */
        let ip;
        try { ip = await ipKey(request); } catch { return unavailable(); }
        ipName = 'rl:' + ip;
        try { ipRes = await reserveAttempt(env, ipName, RL_BAN_AT, RL_WINDOW * 1000); }
        catch { return unavailable(); }
        if (ipRes.blocked) return blocked(ipRes.retry);
        let gRes;
        try { gRes = await reserveAttempt(env, 'rl:global', RL_GLOBAL_MAX, RL_GLOBAL_WINDOW * 1000); }
        catch { return unavailable(); }
        if (gRes.blocked) return blocked(gRes.retry);

        /* ٥) التحقق بالباسورد. كل حاجة تانية — robots.txt وأي method — بتتقفل هنا كمان */
        a = await checkAuth(request, env);
        if (a.unavailable) return unavailable();
      }
      if (!a.ok) {
        if (a.tried) {
          /* المحاولة محسوبة وقت الحجز؛ لو هي اللي وصلت للحدّ، الردّ 429 هنا،
             والطلب اللي بعدها بيترفض من غير ما يتحسب */
          if (ipRes && ipRes.ban) return blocked(RL_WINDOW);
          const d = RL_DELAYS[Math.min((ipRes && ipRes.n ? ipRes.n : 1) - 1, RL_DELAYS.length - 1)];
          if (d) await sleep(d);
        }
        return deny(request, url);
      }
      if (!a.sess && ipName) await resetAttempts(env, ipName);
      if (!a.sess) {
        /* من غير SESSION_KEY مفيش كوكي موقّع: رفض، مش دخول من غير جلسة */
        if (!env.SESSION_KEY) return unavailable();
        const exp = Date.now() + MAX_SESS_TTL * 1000;
        let epNow;
        try { epNow = await revEpoch(env); } catch { return unavailable(); }
        const mac = await sessMac(env, exp, epNow);
        setCookie = `${SESS_COOKIE}=${exp}.${mac}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${MAX_SESS_TTL}`;
        /* حدث الدخول بالباسورد: كتابة واحدة عند الدخول بس. فشلها = مفيش دخول */
        try { await kvPut(env, RV_EVT + randHex(9), JSON.stringify({ k: 'pw-in', in: Date.now(), exp }), AUDIT_TTL); }
        catch { return unavailable(); }
      }
    }

    /* ٤-أ) الخروج: GET /logout — بيسجّل الحدث وبيلغي الجلسة، بكتابة واحدة على الأكثر (ومفيش حذف) */
    if (url.pathname === '/logout' || url.pathname === '/logout/') {
      const rsid = getCookie(request, RV_COOKIE);
      const pv = getCookie(request, SESS_COOKIE);
      /* الخروج لازم يلغي الجلسة فعليًا: أي فشل في KV = 503 من غير مسح الكوكي،
         عشان ما نعلنش خروج والجلسة لسه شغالة. */
      if (rsid && /^[0-9a-f]{36}$/.test(rsid)) {
        let cur = null;
        try { cur = await kvGet(env, RV_SESS + rsid); }
        catch { return unavailable(); }
        if (cur) {
          let o = null;
          try { o = JSON.parse(cur); } catch { o = null; }
          if (o) {
            o.out = Date.now();
            try { await kvPut(env, RV_SESS + rsid, JSON.stringify(o), AUDIT_TTL); }
            catch { return unavailable(); }
          }
        }
      }
      if (pv && pv.indexOf('.') > 0) {
        const pvExp = parseInt(pv.split('.')[0], 10) || 0;
        const pvMac = pv.split('.')[1] || '';
        /* إلغاء الكوكي من على السيرفر قبل مسحها من المتصفح: أي إعادة استخدام بعد كده ترفض */
        if (pvMac) {
          const ttl = Math.max(60, Math.ceil((pvExp - Date.now()) / 1000) || 60);
          try { await kvPut(env, REV_KEY + (await macHex(pvMac)), '1', ttl); }
          catch { return unavailable(); }
        }
        try { await kvPut(env, RV_EVT + randHex(9), JSON.stringify({ k: 'pw-out', exp: pvExp || null, at: Date.now() }), AUDIT_TTL); }
        catch { return unavailable(); }
      }
      const h = new Headers({ ...BASE, Location: '/logged-out' });
      h.append('Set-Cookie', `${RV_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
      h.append('Set-Cookie', `${SESS_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
      return new Response(null, { status: 303, headers: h });
    }

    /* ٤-ب) إلغاء كل الجلسات من كل الأجهزة — مستقل عن الخروج العادي اللي بيلغي جهاز واحد.
       كتابة واحدة بترفع إصدار الجلسات، والفحص على السيرفر في كل طلب، فمفيش كوكي قديمة تنجو. */
    if (url.pathname === '/sessions' || url.pathname === '/sessions/') {
      let ep = 0;
      try { ep = await revEpoch(env); } catch { return unavailable(); }
      return sessionsPage(ep, setCookie);
    }
    if (url.pathname === '/revoke-all' || url.pathname === '/revoke-all/') {
      if (request.method !== 'POST') {
        return screen(405, 'طريقة مش مسموحة',
          'إلغاء كل الجلسات بيتبعت من الزرار في صفحة الأجهزة.');
      }
      let ep;
      try { ep = await revEpoch(env); } catch { return unavailable(); }
      try { await kvPut(env, RV_EPOCH, JSON.stringify({ ep: ep + 1 })); }
      catch { return unavailable(); }
      /* سطر السجل مش حرج: الإلغاء حصل فعلاً، وفشل الكتابة ما بيرجّعش الجلسات */
      try { await kvPut(env, RV_EVT + randHex(9), JSON.stringify({ k: 'revoke-all', ep: ep + 1, at: Date.now() }), AUDIT_TTL); }
      catch (e) { /* تجاهل */ }
      const h = new Headers({ ...BASE, 'Content-Type': TYPES.html });
      h.append('Set-Cookie', `${RV_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
      h.append('Set-Cookie', `${SESS_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
      return new Response(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
        + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>اتلغت كل الجلسات</title>'
        + '<style>html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center;'
        + 'background:#0f172a;color:#e8eef8;font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;padding:24px}'
        + '.b{max-width:470px;background:#16213c;border:1px solid #24365c;border-radius:16px;padding:28px 26px;text-align:center}'
        + 'h1{font-size:20px;margin:0 0 12px}p{margin:0;line-height:1.8;color:#b9c7dd;font-size:15px}'
        + '.c{margin-top:18px;font-size:13px;color:#7f8fa8}</style></head><body><div class="b">'
        + '<h1>اتلغت كل الجلسات</h1><p>كل جهاز كان داخل خرج خلاص، ومنهم الجهاز ده. '
        + 'لو عايز تدخل تاني، استخدم كود دخول جديد.</p>'
        + '<div class="c">مباشر من أبوخليفة</div></div></body></html>',
        { status: 200, headers: h });
    }

    /* ٤) بعد الدخول: القراءة بس */
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('مفيش أي كتابة في النسخة التجريبية.', {
        status: 405, headers: { ...BASE, Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    /* ٥) تطهير المسار: تفكيك ترميز مرة واحدة، رفض أي بقايا %، رفض أي مقطع نقطي، إعادة ترميز كل مقطع */
    let p;
    try { p = decodeURIComponent(url.pathname); } catch { return nf(); }
    if (p.includes('%')) return nf();
    if (p.includes('\\') || p.includes('\0') || p.includes('://')) return nf();
    const segs = p.split('/').filter((s) => s.length > 0);
    for (const s of segs) if (s === '.' || s === '..' || s.startsWith('.')) return nf();
    if (segs.length && (segs[0].toLowerCase() === 'admin' || segs[0].toLowerCase() === 'worker')) return nf();

    const rel = segs.length ? segs.join('/') : 'index.html';

    /* ٧) الملفات بتتقرأ من الـStatic Assets المرفوعة مع الوركر نفسه:
       مفيش مستودع عام، مفيش فرع، مفيش توكن GitHub. المسار لسه بيتحقق بعد بناء الـURL. */
    let u;
    try { u = new URL('/' + rel, 'https://assets.internal'); } catch { return nf(); }
    if (u.origin !== 'https://assets.internal') return nf();
    if (!u.pathname.startsWith('/')) return nf();

    /* ٧-أ) الأسعار: الدولار بيتقرا من KV (آخر تحديث ناجح من البنك المركزي) وفوقه الملف الأصلي */
    if (rel === 'data/prices.json') {
      const pr = await pricesResponse(env);
      if (pr) return pr;
    }

    /* ٧-ب) تمرير Range للميديا: Safari بيرفض يشغل الفيديو من غير دعم المدى (206) */
    const fwd = {};
    const rg = request.headers.get('Range');
    if (rg) fwd['Range'] = rg;
    const inm = request.headers.get('If-None-Match');
    if (inm) fwd['If-None-Match'] = inm;
    const r = await env.ASSETS.fetch(new Request(u.href, { method: 'GET', headers: fwd }));
    if (!r.ok && r.status !== 206) return await notFoundPage(request, env);
    const body = request.method === 'HEAD' ? null : await r.arrayBuffer();
    const hdrs = { ...BASE, 'Content-Type': typeOf(rel), 'Accept-Ranges': 'bytes' };
    const cr = r.headers.get('Content-Range');
    if (cr) hdrs['Content-Range'] = cr;
    const cl = r.headers.get('Content-Length');
    if (cl) hdrs['Content-Length'] = cl;
    if (setCookie) hdrs['Set-Cookie'] = setCookie;
    return new Response(body, { status: r.status === 206 ? 206 : 200, headers: hdrs });
  },

  /* المُشغّل المجدول: تحديث سعر الدولار من البنك المركزي المصري */
  async scheduled(event, env, ctx) {
    ctx.waitUntil(refreshUsd(env).catch(() => null));
  },
};
