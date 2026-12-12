/* run-tests.mjs — اختبار محلي حقيقي للبوابة: Worker الحقيقي + KV وهمي + GitHub وهمي.
   مفيش أي شبكة خارجية. كل اختبار بيطبع PASS/FAIL بنتيجه الفعلي. */
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pbkdf2B64 } from '../src/lib.js';
import worker from '../src/index.js';

const ORIGIN = 'https://gate.test';
const PAGES_BASE = 'https://pages.test/mubashir-abukhalifa';
const GITHUB_TOKEN = 'ghp_TESTONLY_donotusethisvalue_0000000000';
const SESSION_SECRET = 'test-only-session-secret-0123456789abcdef0123456789abcdef';
const PASSWORD = 'Test-Admin-Password-9f3a7c1e';
const PBKDF2_ITER = 10000;

class FakeKV {
  constructor() { this.map = new Map(); this.meta = new Map(); this.exp = new Map(); this.puts = 0; this.dels = 0; }
  async get(k) {
    const e = this.exp.get(k);
    if (e && e < Date.now()) { this.map.delete(k); this.exp.delete(k); return null; }
    return this.map.has(k) ? this.map.get(k) : null;
  }
  async put(k, v, opts) {
    this.puts++;
    this.map.set(k, String(v));
    if (opts && opts.metadata !== undefined) this.meta.set(k, opts.metadata);
    if (opts && opts.expirationTtl) this.exp.set(k, Date.now() + opts.expirationTtl * 1000);
    return null;
  }
  async delete(k) { this.dels++; this.map.delete(k); this.meta.delete(k); this.exp.delete(k); return null; }
  async list(opts = {}) {
    const prefix = opts.prefix || '';
    const limit = opts.limit || 1000;
    const all = [...this.map.keys()].filter((k) => k.startsWith(prefix)).sort();
    const start = opts.cursor ? Number(opts.cursor) : 0;
    const page = all.slice(start, start + limit);
    const complete = start + limit >= all.length;
    return {
      keys: page.map((name) => ({ name, metadata: this.meta.has(name) ? this.meta.get(name) : null })),
      list_complete: complete,
      cursor: complete ? undefined : String(start + limit),
    };
  }
  peek(k) { return this.map.has(k) ? this.map.get(k) : null; }
}

const files = new Map();
const ghCalls = [];
const shaFor = (b64) => 'sha' + createHash('sha256').update(b64).digest('hex').slice(0, 12);
const seed = (path, text) => files.set(path, Buffer.from(text, 'utf8').toString('base64'));
const textOf = (path) => { const v = files.get(path); return v === undefined ? null : Buffer.from(v, 'base64').toString('utf8'); };

seed('data/directory.json', readFileSync(new URL('../../data/directory.json', import.meta.url), 'utf8'));
seed('data/data.json', readFileSync(new URL('../../data/data.json', import.meta.url), 'utf8'));
seed('data/news.json', '[]');
seed('data/news_queue.json', '[]');

const jsonRes = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

globalThis.fetch = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  const u = new URL(url);
  const method = (init.method || 'GET').toUpperCase();

  if (u.hostname === 'api.github.com') {
    const m = u.pathname.match(/^\/repos\/[^/]+\/[^/]+\/contents\/(.*)$/);
    const blob = u.pathname.match(/^\/repos\/[^/]+\/[^/]+\/git\/blobs\/(.+)$/);
    if (blob) {
      for (const [, v] of files) if (shaFor(v) === blob[1]) return jsonRes({ content: v, size: 0, encoding: 'base64' });
      return jsonRes({ message: 'Not Found' }, 404);
    }
    if (!m) return jsonRes({ message: 'Not Found' }, 404);
    const path = decodeURIComponent(m[1]);
    if (method === 'GET') {
      const cur = files.get(path);
      if (cur === undefined) return jsonRes({ message: 'Not Found' }, 404);
      return jsonRes({ sha: shaFor(cur), size: Buffer.from(cur, 'base64').length, encoding: 'base64', content: cur });
    }
    if (method === 'PUT') {
      const body = JSON.parse(init.body);
      ghCalls.push({ method, path, sha: body.sha || null, message: body.message });
      const cur = files.get(path);
      if (body.sha) { if (!cur || shaFor(cur) !== body.sha) return jsonRes({ message: 'sha does not match' }, 409); }
      else if (cur !== undefined) return jsonRes({ message: 'Invalid request. "sha" wasn\'t supplied.' }, 422);
      files.set(path, body.content);
      return jsonRes({ content: { sha: shaFor(body.content) }, commit: { sha: 'commit-' + ghCalls.length } });
    }
    return jsonRes({ message: 'method' }, 405);
  }

  if (url.startsWith(PAGES_BASE)) {
    const rel = url.slice(PAGES_BASE.length).replace(/^\//, '');
    if (rel === 'admin.html') {
      return new Response('<!doctype html><html><head><meta charset="utf-8"><title>admin</title></head><body><div id="login-card">x</div><script src="assets/js/admin.js?v=7"></script></body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    if (rel === 'news-post.html') {
      return new Response('<!doctype html><html><head><title>post</title></head><body>post</body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    if (rel.startsWith('assets/')) {
      return new Response('console.log("asset")', { headers: { 'Content-Type': 'application/javascript; charset=utf-8' } });
    }
    return new Response('nope', { status: 404 });
  }
  throw new Error('unexpected fetch: ' + url);
};

const kv = new FakeKV();
/* طابور الأخبار بقى في KV: بنحط نسخة ابتدائية عشان اختبار القراءة والكتابة */
kv.map.set('file:data/news_queue.json', JSON.stringify({ note: 'seed', data: [{ id: 'seed1' }] }));
kv.map.set('file:data/news_queue.json:rev', '1');
const saltB64 = randomBytes(16).toString('base64');
const ADMIN_PASSWORD_HASH = 'pbkdf2$sha256$' + PBKDF2_ITER + '$' + saltB64 + '$' + (await pbkdf2B64(PASSWORD, saltB64, PBKDF2_ITER));
const env = {
  MB_KV: kv,
  SESSION_SECRET,
  ADMIN_PASSWORD_HASH,
  GITHUB_TOKEN,
  REPO_OWNER: 'ibrahimahmedkhalf-netizen',
  REPO_NAME: 'mubashir-abukhalifa',
  REPO_BRANCH: 'main',
  PAGES_BASE,
};

const bodies = [];
let ipSeq = 0;
const newIp = () => '10.1.' + (++ipSeq >> 8) + '.' + (ipSeq & 255);

function mk(path, opts = {}) {
  const headers = { 'CF-Connecting-IP': opts.ip || newIp() };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.cookie) headers['Cookie'] = 'mb_sid=' + opts.cookie;
  if (opts.csrf) headers['X-MB-CSRF'] = opts.csrf;
  if (opts.origin !== null) headers['Origin'] = opts.origin || ORIGIN;
  return new Request(ORIGIN + path, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
}
async function send(request) {
  const res = await worker.fetch(request, env);
  const text = await res.text();
  bodies.push(text);
  let json = null;
  try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: res.status, headers: res.headers, text, json };
}
async function login(ip) {
  const r = await send(mk('/admin/api/login', { method: 'POST', body: { password: PASSWORD }, ip }));
  const setc = r.headers.get('set-cookie') || '';
  const cookie = (/mb_sid=([^;]*)/.exec(setc) || [])[1] || '';
  return Object.assign(r, { cookie, csrf: (r.json && r.json.csrf) || '', setc });
}

const results = [];
function check(cond, msg) { if (!cond) throw new Error(msg); }
/* بصمة بنيوية لملف JSON: أسماء المفاتيح بترتيبها + هاش كل مفتاح ما عدا entries.
   بنستخدمها عشان نتأكد إن الحفظ مبيلمسش أي حاجة تانية في الملف. */
function snap(obj) {
  const keys = Object.keys(obj);
  const hashes = {};
  for (const k of keys) {
    if (k === 'entries') continue;
    hashes[k] = createHash('sha256').update(JSON.stringify(obj[k])).digest('hex');
  }
  return { keys, hashes, entries: Array.isArray(obj.entries) ? obj.entries.length : 0 };
}
async function test(id, name, fn) {
  const t0 = Date.now();
  const rec = { id, name, ok: false, ms: 0, note: '' };
  try { await fn(); rec.ok = true; }
  catch (e) { rec.note = e.message; }
  rec.ms = Date.now() - t0;
  results.push(rec);
  console.log((rec.ok ? 'PASS' : 'FAIL') + '  ' + id + '  ' + name + '  (' + rec.ms + 'ms)' + (rec.ok ? '' : '\n      -> ' + rec.note));
}

const T = { cookie: '', csrf: '', sid: '' };

await test('T01', 'صفحة الدخول بتتقدّم من غير أي سر', async () => {
  const r = await send(mk('/admin/'));
  check(r.status === 200, 'status ' + r.status);
  check(/id="pw"/.test(r.text), 'مفيش خانة كلمة مرور');
  check(!r.text.includes(SESSION_SECRET) && !r.text.includes(GITHUB_TOKEN) && !r.text.includes(saltB64), 'في سر ظاهر في الصفحة');
});

await test('T02', 'كلمة مرور غلط = 401 ومن غير جلسة', async () => {
  const r = await send(mk('/admin/api/login', { method: 'POST', body: { password: 'wrong-password' } }));
  check(r.status === 401, 'status ' + r.status);
  check(!r.headers.get('set-cookie'), 'طلع كوكي مع كلمة غلط!');
  check(r.json && r.json.error === 'bad_password', 'الكود: ' + (r.json && r.json.error));
});

await test('T03', 'دخول صح = جلسة HttpOnly + Secure + SameSite=Strict', async () => {
  const r = await login();
  check(r.status === 200, 'status ' + r.status);
  check(/HttpOnly/.test(r.setc), 'مفيش HttpOnly');
  check(/Secure/.test(r.setc), 'مفيش Secure');
  check(/SameSite=Strict/.test(r.setc), 'مفيش SameSite=Strict');
  check(/Max-Age=\d+/.test(r.setc), 'مفيش Max-Age');
  check(!!r.csrf, 'مفيش CSRF token');
  check(!!r.cookie, 'مفيش كوكي');
  T.cookie = r.cookie; T.csrf = r.csrf; T.sid = r.cookie.split('.')[0];
});

await test('T04', 'من غير جلسة: /session = 401', async () => {
  const r = await send(mk('/admin/api/session'));
  check(r.status === 401, 'status ' + r.status);
  check(r.json && r.json.authenticated === false, 'الرد: ' + r.text.slice(0, 80));
});

await test('T05', 'مع الجلسة: /session = 200 + CSRF', async () => {
  const r = await send(mk('/admin/api/session', { cookie: T.cookie }));
  check(r.status === 200, 'status ' + r.status);
  check(r.json && r.json.authenticated === true, 'الرد: ' + r.text.slice(0, 80));
  check(r.json.csrf === T.csrf, 'CSRF اتغير');
});

await test('T06', 'قراءة ملف من غير جلسة = 401', async () => {
  const r = await send(mk('/admin/api/file?path=data/data.json'));
  check(r.status === 401, 'status ' + r.status);
});

await test('T07', 'قراءة data/data.json مع الجلسة = المحتوى + sha', async () => {
  const r = await send(mk('/admin/api/file?path=data/data.json', { cookie: T.cookie }));
  check(r.status === 200, 'status ' + r.status);
  check(r.json.sha === shaFor(files.get('data/data.json')), 'sha غلط');
  const txt = Buffer.from(r.json.content, 'base64').toString('utf8');
  check(txt === textOf('data/data.json'), 'المحتوى مختلف');
});

await test('T08', 'حفظ من غير CSRF = 403', async () => {
  const before = ghCalls.length;
  const r = await send(mk('/admin/api/file', { method: 'PUT', cookie: T.cookie, body: { path: 'data/data.json', content: files.get('data/data.json'), sha: shaFor(files.get('data/data.json')), message: 'x' } }));
  check(r.status === 403, 'status ' + r.status);
  check(ghCalls.length === before, 'حصلت كتابة على GitHub!');
});

await test('T09', 'CSRF غلط = 403', async () => {
  const before = ghCalls.length;
  const r = await send(mk('/admin/api/file', { method: 'PUT', cookie: T.cookie, csrf: 'not-the-token', body: { path: 'data/data.json', content: files.get('data/data.json'), sha: shaFor(files.get('data/data.json')), message: 'x' } }));
  check(r.status === 403, 'status ' + r.status);
  check(ghCalls.length === before, 'حصلت كتابة على GitHub!');
});

await test('T10', 'طلب من أصل تاني = 403', async () => {
  const before = ghCalls.length;
  const r = await send(mk('/admin/api/file', { method: 'PUT', cookie: T.cookie, csrf: T.csrf, origin: 'https://evil.example', body: { path: 'data/data.json', content: files.get('data/data.json'), sha: shaFor(files.get('data/data.json')), message: 'x' } }));
  check(r.status === 403, 'status ' + r.status);
  check(ghCalls.length === before, 'حصلت كتابة على GitHub!');
});

await test('T11', 'حفظ بـsha قديم = 409 ومفيش كتابة', async () => {
  const before = ghCalls.length;
  const oldSha = shaFor(files.get('data/data.json'));
  const payload = Buffer.from(JSON.stringify({ settings: { title: 'قديم' } }), 'utf8').toString('base64');
  files.set('data/data.json', Buffer.from(JSON.stringify({ settings: { title: 'اتغير من حد تاني' } }), 'utf8').toString('base64'));
  const r = await send(mk('/admin/api/file', { method: 'PUT', cookie: T.cookie, csrf: T.csrf, body: { path: 'data/data.json', content: payload, sha: oldSha, message: 'حفظ' } }));
  check(r.status === 409, 'status ' + r.status);
  check(r.json.error === 'sha_conflict', 'الكود: ' + r.json.error);
  check(ghCalls.length === before, 'حصلت كتابة رغم التعارض!');
  check(textOf('data/data.json').includes('اتغير من حد تاني'), 'المحتوى اتكتب فوقه!');
});

await test('T12', 'حفظ بـsha صح = 200 والملف بيتكتب (حفظ البيانات)', async () => {
  const cur = JSON.parse(textOf('data/data.json'));
  cur.settings = cur.settings || {};
  cur.settings.title = 'مباشر من أبوخليفة — اختبار الحفظ';
  const payload = Buffer.from(JSON.stringify(cur, null, 2), 'utf8').toString('base64');
  const r = await send(mk('/admin/api/file', { method: 'PUT', cookie: T.cookie, csrf: T.csrf, body: { path: 'data/data.json', content: payload, sha: shaFor(files.get('data/data.json')), message: 'admin: تحديث بيانات التطبيق' } }));
  check(r.status === 200, 'status ' + r.status);
  check(r.json.ok === true && !!r.json.sha, 'الرد: ' + r.text.slice(0, 120));
  check(textOf('data/data.json').includes('اختبار الحفظ'), 'المحتوى مش موجود على GitHub');
});

await test('T13', 'محتوى مش JSON = 400 ومفيش كتابة', async () => {
  const before = ghCalls.length;
  const r = await send(mk('/admin/api/file', { method: 'PUT', cookie: T.cookie, csrf: T.csrf, body: { path: 'data/news.json', content: Buffer.from('not json at all').toString('base64'), sha: shaFor(files.get('data/news.json')), message: 'x' } }));
  check(r.status === 400, 'status ' + r.status);
  check(ghCalls.length === before, 'حصلت كتابة!');
});

await test('T14', 'مسارات ممنوعة (اختراق مسار) = 400', async () => {
  const bad = ['data/../worker/src/index.js', 'assets/../../package.json', 'worker/src/index.js', '/data/data.json', 'data/sub/data.json', 'assets/img/x.svg'];
  for (const p of bad) {
    const r = await send(mk('/admin/api/file', { method: 'PUT', cookie: T.cookie, csrf: T.csrf, body: { path: p, content: Buffer.from('{}').toString('base64'), sha: 'x', message: 'x' } }));
    check(r.status === 400, p + ' -> ' + r.status);
  }
  const r2 = await send(mk('/admin/api/file?path=data/../secret.json', { cookie: T.cookie }));
  check(r2.status === 400, 'قراءة مسار ممنوع -> ' + r2.status);
});

await test('T15', 'رفع صورة PNG = 200 + رابط', async () => {
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('test-bytes-1234')]);
  const r = await send(mk('/admin/api/upload', { method: 'POST', cookie: T.cookie, csrf: T.csrf, body: { path: 'assets/uploads/promo-1700000000000.png', content: png.toString('base64'), message: 'admin: صورة' } }));
  check(r.status === 200, 'status ' + r.status + ' ' + r.text.slice(0, 120));
  check(r.json.url === PAGES_BASE + '/assets/uploads/promo-1700000000000.png', 'الرابط: ' + r.json.url);
  check(files.has('assets/uploads/promo-1700000000000.png'), 'الصورة مش على GitHub');
});

await test('T16', 'ملف بيقول png ومش صورة = 400', async () => {
  const r = await send(mk('/admin/api/upload', { method: 'POST', cookie: T.cookie, csrf: T.csrf, body: { path: 'assets/uploads/fake.png', content: Buffer.from('<script>alert(1)</script>').toString('base64'), message: 'x' } }));
  check(r.status === 400, 'status ' + r.status);
  check(!files.has('assets/uploads/fake.png'), 'اترفع رغم إنه مش صورة!');
});

await test('T17', 'صورة أكبر من 2.5 ميجا = 413', async () => {
  const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(Math.round(2.6 * 1024 * 1024), 1)]);
  const r = await send(mk('/admin/api/upload', { method: 'POST', cookie: T.cookie, csrf: T.csrf, body: { path: 'assets/uploads/big.jpg', content: big.toString('base64'), message: 'x' } }));
  check(r.status === 413, 'status ' + r.status);
});

await test('T18', 'إضافة نشاط في directory.json (زي اللوحة بالظبط)', async () => {
  const read = await send(mk('/admin/api/file?path=data/directory.json', { cookie: T.cookie }));
  check(read.status === 200, 'قراءة: ' + read.status);
  const dir = JSON.parse(Buffer.from(read.json.content, 'base64').toString('utf8'));
  dir.entries = dir.entries || [];
  const before18 = snap(dir);
  dir.entries.push({ id: 'test-shop-1', name: 'نشاط تجريبي', cat: 'hair', spec: 'حلاقة', phones: ['01000000000'], state: 'accepted' });
  const payload = Buffer.from(JSON.stringify(dir, null, 2), 'utf8').toString('base64');
  const w = await send(mk('/admin/api/file', { method: 'PUT', cookie: T.cookie, csrf: T.csrf, body: { path: 'data/directory.json', content: payload, sha: read.json.sha, message: 'admin: اعتماد نشاط جديد' } }));
  check(w.status === 200, 'كتابة: ' + w.status + ' ' + w.text.slice(0, 120));
  const after = JSON.parse(textOf('data/directory.json'));
  check(after.entries.some((e) => e.id === 'test-shop-1'), 'النشاط مش موجود بعد الحفظ');
  /* المقارنة البنيوية: عدد الأنشطة زاد واحد بالظبط، وكل مفتاح تاني زي ما هو بالهاش */
  const b = before18, a = snap(after);
  check(a.entries === b.entries + 1, 'عدد الأنشطة ' + b.entries + ' → ' + a.entries + ' (المفروض +1)');
  check(JSON.stringify(a.keys) === JSON.stringify(b.keys), 'أسماء/ترتيب المفاتيح اتغير: ' + JSON.stringify(a.keys));
  for (const k of Object.keys(b.hashes)) check(a.hashes[k] === b.hashes[k], 'المفتاح «' + k + '» اتغير بعد الحفظ');
  check(after.categories.length === dir.categories.length, 'عدد الأقسام اتغير');
});

await test('T19', 'تعديل نشاط موجود (زي اللوحة)', async () => {
  const read = await send(mk('/admin/api/file?path=data/directory.json', { cookie: T.cookie }));
  const dir = JSON.parse(Buffer.from(read.json.content, 'base64').toString('utf8'));
  const before19 = snap(dir);
  const e = dir.entries.find((x) => x.id === 'test-shop-1');
  e.name = 'نشاط تجريبي — بعد التعديل';
  e.phones = ['01111111111'];
  const payload = Buffer.from(JSON.stringify(dir, null, 2), 'utf8').toString('base64');
  const w = await send(mk('/admin/api/file', { method: 'PUT', cookie: T.cookie, csrf: T.csrf, body: { path: 'data/directory.json', content: payload, sha: read.json.sha, message: 'admin: تعديل نشاط' } }));
  check(w.status === 200, 'كتابة: ' + w.status);
  const after = JSON.parse(textOf('data/directory.json'));
  const e2 = after.entries.find((x) => x.id === 'test-shop-1');
  check(e2.name === 'نشاط تجريبي — بعد التعديل' && e2.phones[0] === '01111111111', 'التعديل مش محفوظ');
  const b = before19, a = snap(after);
  check(a.entries === b.entries, 'عدد الأنشطة اتغير في التعديل');
  for (const k of Object.keys(b.hashes)) check(a.hashes[k] === b.hashes[k], 'التعديل غيّر المفتاح «' + k + '»');
});

/* الحذف من اللوحة بيمشي على نفس المسار: قراءة → شيل من entries → حفظ الملف كله */
await test('T34', 'حذف نشاط من اللوحة — باقي الملف زي ما هو', async () => {
  const read = await send(mk('/admin/api/file?path=data/directory.json', { cookie: T.cookie }));
  check(read.status === 200, 'قراءة: ' + read.status);
  const dir = JSON.parse(Buffer.from(read.json.content, 'base64').toString('utf8'));
  const before34 = snap(dir);
  const i = dir.entries.findIndex((x) => x.id === 'test-shop-1');
  check(i >= 0, 'النشاط التجريبي مش موجود قبل الحذف');
  dir.entries.splice(i, 1);
  const payload = Buffer.from(JSON.stringify(dir, null, 2), 'utf8').toString('base64');
  const w = await send(mk('/admin/api/file', { method: 'PUT', cookie: T.cookie, csrf: T.csrf, body: { path: 'data/directory.json', content: payload, sha: read.json.sha, message: 'admin: حذف نشاط' } }));
  check(w.status === 200, 'كتابة: ' + w.status + ' ' + w.text.slice(0, 120));
  const after = JSON.parse(textOf('data/directory.json'));
  const b = before34, a = snap(after);
  check(!after.entries.some((x) => x.id === 'test-shop-1'), 'النشاط لسه موجود بعد الحذف');
  check(a.entries === b.entries - 1, 'عدد الأنشطة ' + b.entries + ' → ' + a.entries + ' (المفروض -1)');
  for (const k of Object.keys(b.hashes)) check(a.hashes[k] === b.hashes[k], 'الحذف غيّر المفتاح «' + k + '»');
});

await test('T20', 'خروج = الجلسة بتموت فعلاً', async () => {
  const r = await send(mk('/admin/api/logout', { method: 'POST', cookie: T.cookie, csrf: T.csrf, body: {} }));
  check(r.status === 200, 'status ' + r.status);
  check(/Max-Age=0/.test(r.headers.get('set-cookie') || ''), 'الكوكي مش اتمسح');
  check(kv.peek('sess:' + T.sid) === null, 'سجل الجلسة لسه موجود');
  const after = await send(mk('/admin/api/session', { cookie: T.cookie }));
  check(after.status === 401, 'الجلسة القديمة لسه شغالة! status ' + after.status);
});

await test('T21', 'جلسة منتهية = 401', async () => {
  const l = await login();
  const sid = l.cookie.split('.')[0];
  const rec = JSON.parse(kv.peek('sess:' + sid));
  rec.exp = Math.floor(Date.now() / 1000) - 10;
  await kv.put('sess:' + sid, JSON.stringify(rec));
  const r = await send(mk('/admin/api/session', { cookie: l.cookie }));
  check(r.status === 401, 'status ' + r.status);
});

await test('T22', 'كوكي متلاعب فيه = 401', async () => {
  const l = await login();
  const parts = l.cookie.split('.');
  const bad = parts[0] + '.' + parts[1] + '.' + parts[2].slice(0, -2) + (parts[2].endsWith('AA') ? 'BB' : 'AA');
  const r = await send(mk('/admin/api/session', { cookie: bad }));
  check(r.status === 401, 'status ' + r.status);
  const r2 = await send(mk('/admin/api/session', { cookie: parts[0] + '.9999999999.' + parts[2] }));
  check(r2.status === 401, 'تاريخ مستقبلي اتحسب صح: ' + r2.status);
});

await test('T23', 'قفل المحاولات: 5 غلط بعدهم الصح برضه مقفول', async () => {
  const ip = '10.9.9.9';
  for (let i = 0; i < 5; i++) {
    const r = await send(mk('/admin/api/login', { method: 'POST', body: { password: 'nope-' + i }, ip }));
    check(r.status === 401, 'المحاولة ' + (i + 1) + ': ' + r.status);
  }
  const r = await send(mk('/admin/api/login', { method: 'POST', body: { password: PASSWORD }, ip }));
  check(r.status === 429, 'بعد القفل رجّع ' + r.status);
  check(!!r.headers.get('retry-after'), 'مفيش Retry-After');
});

await test('T24', 'صفحة إدارة من غير جلسة = تحويل للدخول', async () => {
  const r = await send(mk('/admin/admin.html'));
  check(r.status === 302, 'status ' + r.status);
  check(r.headers.get('location') === '/admin/', 'اتحوّل لـ ' + r.headers.get('location'));
  const r2 = await send(mk('/admin/news-post.html'));
  check(r2.status === 302, 'news-post: ' + r2.status);
});

await test('T25', 'صفحة إدارة مع جلسة = 200 + سكربت البوابة محقون', async () => {
  const l = await login();
  const r = await send(mk('/admin/admin.html', { cookie: l.cookie }));
  check(r.status === 200, 'status ' + r.status);
  check(r.text.includes('/admin/_gate.js'), 'السكربت مش محقون');
  check(/no-store/.test(r.headers.get('cache-control') || ''), 'مفيش no-store');
  check(r.headers.get('x-frame-options') === 'DENY', 'مفيش X-Frame-Options');
  const a = await send(mk('/admin/assets/js/admin.js?v=7', { cookie: l.cookie }));
  check(a.status === 200 && /javascript/.test(a.headers.get('content-type') || ''), 'الملف: ' + a.status);
});

await test('T26', 'الخروج من غير CSRF = 403 والجلسة لسه شغالة', async () => {
  const l = await login();
  const r = await send(mk('/admin/api/logout', { method: 'POST', cookie: l.cookie, body: {} }));
  check(r.status === 403, 'status ' + r.status);
  const s = await send(mk('/admin/api/session', { cookie: l.cookie }));
  check(s.status === 200, 'الجلسة اتلغت بالغلط');
});

await test('T27', 'مفيش أي سر في أي رد (فحص كل الردود)', async () => {
  const secrets = [GITHUB_TOKEN, PASSWORD, SESSION_SECRET, ADMIN_PASSWORD_HASH, saltB64];
  check(bodies.length > 20, 'عدد الردود قليل: ' + bodies.length);
  for (let i = 0; i < bodies.length; i++) {
    for (const s of secrets) {
      if (bodies[i].includes(s)) throw new Error('السر ظهر في الرد رقم ' + i);
    }
  }
});

await test('T28', 'فحص الصحة بيرد من غير أسرار', async () => {
  const r = await send(mk('/admin/api/health'));
  check(r.status === 200 && r.json.ok === true, 'status ' + r.status);
  check(Object.keys(r.json).length <= 4, 'الرد فيه حقول زيادة: ' + r.text);
});

const qGet = (s) => send(mk('/admin/api/file?path=data%2Fnews_queue.json', { cookie: s.cookie }));
const qPut = (items, sha, s) => send(mk('/admin/api/file', {
  method: 'PUT', cookie: s.cookie, csrf: s.csrf,
  body: { path: 'data/news_queue.json', sha, content: Buffer.from(JSON.stringify(items), 'utf8').toString('base64'), message: 't' },
}));
const qArr = (r) => JSON.parse(Buffer.from(r.json.content, 'base64').toString('utf8'));

await test('T29', 'الطابور: قراءة النسخة القديمة (مفتاح واحد) قبل الترحيل', async () => {
  const s = await login(newIp());
  const r = await qGet(s);
  check(r.status === 200, 'قراءة status ' + r.status + ' ' + r.text.slice(0, 200));
  check(r.json.sha === 'kv-1', 'sha: ' + r.json.sha);
  const seeded = qArr(r);
  check(seeded.data && seeded.data.length === 1, 'المحتوى القديم مش زي ما هو');
});

await test('T30', 'الطابور: كتابة اللوحة بتعمل مفتاح لكل عنصر', async () => {
  const s = await login(newIp());
  const before = ghCalls.length;
  const w = await qPut([{ id: 'x1', title: 'أ' }, { id: 'x2', title: 'ب' }], 'kv-1', s);
  check(w.status === 200 && w.json.ok === true, 'status ' + w.status + ' ' + w.text.slice(0, 200));
  check(w.json.sha === 'kv-2', 'sha بعد الكتابة: ' + w.json.sha);
  check(ghCalls.length === before, 'الكتابة راحت GitHub: ' + JSON.stringify(ghCalls.slice(before)));
  check(kv.peek('q:item:x1') !== null && kv.peek('q:item:x2') !== null, 'مفاتيح العناصر مش موجودة');
  check(kv.peek('q:mode') === 'items', 'q:mode مش متسجل');
  const arr = qArr(await qGet(s));
  check(Array.isArray(arr) && arr.length === 2 && arr[0].id === 'x1' && arr[1].id === 'x2', 'الترتيب أو المحتوى غلط: ' + JSON.stringify(arr));
  check(!('_q' in arr[0]), 'الحقل الداخلي _q رجع للوحة');
});

await test('T31', 'الطابور: عنصر اتضاف من سكربت مش بيتمسح بكتابة لوحة قديمة', async () => {
  const s = await login(newIp());
  const r = await qGet(s);
  const oldSha = r.json.sha;
  const rev = Number(kv.peek('q:rev')) || 0;
  await kv.put('q:item:s1', JSON.stringify({ id: 's1', title: 'من السكربت', _q: { pos: -1, rev: rev + 1 } }));
  await kv.put('q:rev', String(rev + 1));
  const w = await qPut([{ id: 'x1' }, { id: 'x2' }], oldSha, s);
  check(w.status === 409 && w.json.error === 'sha_conflict', 'المفروض 409: ' + w.status + ' ' + w.text.slice(0, 150));
  check(kv.peek('q:item:s1') !== null, 'عنصر السكربت اتمسح');
});

await test('T32', 'الطابور: مسح عنصر من اللوحة بيمسحه من KV', async () => {
  const s = await login(newIp());
  const r = await qGet(s);
  const arr = qArr(r);
  check(arr.length === 3, 'العدد قبل: ' + arr.length + ' ' + JSON.stringify(arr.map((x) => x.id)));
  const keep = arr.filter((x) => x.id !== 'x1');
  const w = await qPut(keep, r.json.sha, s);
  check(w.status === 200, 'status ' + w.status + ' ' + w.text.slice(0, 150));
  check(kv.peek('q:item:x1') === null, 'x1 لسه في KV');
  const after = qArr(await qGet(s));
  check(after.length === 2 && !after.some((x) => x.id === 'x1'), 'بعد المسح: ' + JSON.stringify(after.map((x) => x.id)));
});

await test('T33', 'الطابور: بترفض عنصر من غير id أو مكرر أو مش مصفوفة', async () => {
  const s = await login(newIp());
  const r = await qGet(s);
  const bad = await qPut([{ id: 'a' }, { id: '' }], r.json.sha, s);
  check(bad.status === 400, 'من غير id: ' + bad.status);
  const dup = await qPut([{ id: 'a' }, { id: 'a' }], r.json.sha, s);
  check(dup.status === 400, 'مكرر: ' + dup.status);
  const notArr = await send(mk('/admin/api/file', {
    method: 'PUT', cookie: s.cookie, csrf: s.csrf,
    body: { path: 'data/news_queue.json', sha: r.json.sha, content: Buffer.from('{"a":1}', 'utf8').toString('base64'), message: 't' },
  }));
  check(notArr.status === 400, 'مش مصفوفة: ' + notArr.status);
  const still = qArr(await qGet(s));
  check(still.length === 2, 'الطابور اتغير بالغلط: ' + still.length);
});

const passed = results.filter((r) => r.ok).length;
const failed = results.length - passed;
const lines = [];
lines.push('نتيجة اختبار بوابة مباشر من أبوخليفة — ' + new Date().toISOString());
lines.push('Node ' + process.version + ' · Worker mb-gate 1.0.0 · PBKDF2 iterations ' + PBKDF2_ITER);
lines.push('عدد الاختبارات: ' + results.length + ' · نجح: ' + passed + ' · فشل: ' + failed);
lines.push('');
for (const r of results) lines.push((r.ok ? 'PASS' : 'FAIL') + '  ' + r.id + '  ' + r.name + (r.ok ? '' : '  -> ' + r.note));
lines.push('');
lines.push('طلبات GitHub اللي اتنفذت فعلاً: ' + ghCalls.length);
for (const c of ghCalls) lines.push('  PUT ' + c.path + '  (' + (c.message || '') + ')');
lines.push('');
lines.push('عمليات KV: put=' + kv.puts + ' delete=' + kv.dels);
const out = lines.join('\n');
console.log('\n' + lines.slice(0, 3).join('\n'));
writeFileSync(new URL('./test-output.txt', import.meta.url), out + '\n', 'utf8');
process.exit(failed ? 1 : 0);
