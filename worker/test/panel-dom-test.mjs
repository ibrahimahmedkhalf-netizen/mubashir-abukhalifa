/* panel-dom-test.mjs — بيحمّل الصفحات المعدّلة فعليًا في DOM وهمي (jsdom)
   وبيتحقق إن admin.html و news-post.html و news-review.html بتتكلم مع MBGate بس،
   وإن مفيش أي نداء لـ GitHub من المتصفح. */
import { readFileSync } from 'node:fs';
/* jsdom مش جزء من الوركر. للتشغيل: npm i jsdom في أي مجلد، وبعدين
   JSDOM_PATH=/path/to/node_modules/jsdom/lib/api.js node test/panel-dom-test.mjs */
const { JSDOM, VirtualConsole } = await import(process.env.JSDOM_PATH || 'jsdom');

const ROOT = new URL('../../', import.meta.url).pathname;
const results = [];
const calls = [];

const netCalls = [];
function gateStub(session = { authenticated: true, csrf: 'csrf-1' }) {
  return {
    ready: Promise.resolve(session),
    session: () => ({ authenticated: true, csrf: 'csrf-1' }),
    login: async (pw) => { calls.push(['login', pw]); return { authenticated: true }; },
    logout: () => { calls.push(['logout']); },
    repo: async () => { calls.push(['repo']); return { ok: true }; },
    readFile: async (p) => {
      calls.push(['read', p]);
      const txt = readFileSync(ROOT + p, 'utf8');
      return { content: Buffer.from(txt, 'utf8').toString('base64'), sha: 'sha-' + p, path: p };
    },
    writeFile: async (p, c, sha, m) => { calls.push(['write', p, sha, m, c]); return { content: { sha: 'new-' + p }, sha: 'new-' + p }; },
    upload: async (p, c, m) => { calls.push(['upload', p, m]); return { content: { sha: 'img' }, sha: 'img', url: 'https://x/' + p }; },
  };
}

async function load(file, session) {
  const vc = new VirtualConsole();
  vc.on('jsdomError', () => {});
  vc.on('error', () => {});
  const dom = await JSDOM.fromFile(ROOT + file, {
    runScripts: 'dangerously',
    resources: 'usable',
    url: 'file://' + ROOT + file,
    virtualConsole: vc,
    beforeParse(window) {
      window.__MB_GATE__ = 1;
      window.MBGate = gateStub(session);
      window.confirm = () => true;
      window.alert = () => {};
      window.fetch = async (u) => {
        netCalls.push(String(u));
        return { ok: true, json: async () => ({ publish_enabled: true, pages: [{ name: 'صفحة', place: 'abukhalifa', kind: 'local_unit' }] }) };
      };
    },
  });
  await new Promise((r) => setTimeout(r, 250));
  return dom;
}
function check(cond, msg) { if (!cond) throw new Error(msg); }
async function test(id, name, fn) {
  const rec = { id, name, ok: false, note: '' };
  try { await fn(); rec.ok = true; } catch (e) { rec.note = e.message; }
  results.push(rec);
  console.log((rec.ok ? 'PASS' : 'FAIL') + '  ' + id + '  ' + name + (rec.ok ? '' : '\n      -> ' + rec.note));
}

let dom;
await test('D01', 'admin.html: بيفتح اللوحة لوحده والجلسة موجودة', async () => {
  calls.length = 0;
  dom = await load('admin.html');
  const w = dom.window;
  check(!!w.__MB_GATE__, 'البوابة مش متصلة');
  const panel = w.document.getElementById('panel');
  check(!panel.classList.contains('hidden'), 'اللوحة لسه مخفية');
  const card = w.document.getElementById('login-card');
  check(card.classList.contains('hidden'), 'كارت الدخول لسه ظاهر');
  const title = w.document.getElementById('s-title').value;
  const data = JSON.parse(readFileSync(ROOT + 'data/data.json', 'utf8'));
  check(title === (data.settings.title || ''), 'اسم التطبيق مش متحمّل: ' + JSON.stringify(title));
});

await test('D02', 'admin.html: كل قراءة/كتابة بتمر على MBGate مش GitHub', async () => {
  const w = dom.window;
  check(!!w.MB && typeof w.MB.gh === 'function', 'window.MB مش موجود (admin-dir.js هيتعطل)');
  calls.length = 0;
  const f = await w.MB.gh('contents/data/directory.json');
  check(calls.some((c) => c[0] === 'read' && c[1] === 'data/directory.json'), 'القراءة مش رايحة للبوابة: ' + JSON.stringify(calls));
  check(JSON.parse(Buffer.from(f.content, 'base64').toString('utf8')).entries.length > 0, 'المحتوى مش راجع');
  calls.length = 0;
  await w.MB.gh('contents/data/data.json', { method: 'PUT', body: { message: 'm', content: 'e30=', sha: 'sha-x' } });
  check(calls.some((c) => c[0] === 'write' && c[1] === 'data/data.json' && c[2] === 'sha-x'), 'الكتابة مش رايحة للبوابة: ' + JSON.stringify(calls));
  calls.length = 0;
  await w.MB.commitFile('assets/uploads/p1.jpg', 'abc', 'صورة');
  check(calls.some((c) => c[0] === 'upload' && c[1] === 'assets/uploads/p1.jpg'), 'رفع الصورة مش رايح للبوابة: ' + JSON.stringify(calls));
});

await test('D03', 'admin.html: زرار الخروج بينهي الجلسة', async () => {
  const w = dom.window;
  calls.length = 0;
  const btn = w.document.getElementById('logout-btn');
  check(!!btn, 'مفيش زرار خروج');
  btn.click();
  check(calls.some((c) => c[0] === 'logout'), 'الخروج مش اتنفذ: ' + JSON.stringify(calls));
});

await test('D04', 'news-post.html: الحفظ في المراجعة بيكتب على البوابة', async () => {
  calls.length = 0;
  const d2 = await load('news-post.html');
  const w = d2.window;
  w.document.getElementById('title').value = 'خبر تجريبي';
  w.document.getElementById('raw').value = 'نص الخبر الأصلي';
  w.document.getElementById('queue').click();
  await new Promise((r) => setTimeout(r, 300));
  const wr = calls.find((c) => c[0] === 'write' && c[1] === 'data/news_queue.json');
  check(!!wr, 'مفيش كتابة على news_queue: ' + JSON.stringify(calls));
  const decoded = Buffer.from(wr[4], 'base64').toString('utf8');
  check(decoded.indexOf('خبر تجريبي') >= 0, 'العنوان مش في الملف اللي اتحفظ');
  const arr = JSON.parse(decoded);
  check(Array.isArray(arr) && arr[0].status === 'pending', 'الخبر مش متحفظ كمراجعة');
});

await test('D05', 'news-review.html: بيحمّل قائمة المراجعة من البوابة', async () => {
  calls.length = 0;
  const d3 = await load('news-review.html');
  await new Promise((r) => setTimeout(r, 200));
  check(calls.some((c) => c[0] === 'read' && c[1] === 'data/news_queue.json'), 'مفيش قراءة للقائمة: ' + JSON.stringify(calls));
  check(calls.some((c) => c[0] === 'read' && c[1] === 'data/news.json'), 'مفيش قراءة للأخبار');
  const loginPanel = d3.window.document.getElementById('login');
  check(loginPanel.style.display === 'none', 'لوحة الرمز القديمة لسه ظاهرة');
});

await test('D06', 'admin.html: الدخول بكلمة المرور لما مفيش جلسة', async () => {
  calls.length = 0;
  const d4 = await load('admin.html', null);
  const w = d4.window;
  const card = w.document.getElementById('login-card');
  check(!card.classList.contains('hidden'), 'كارت الدخول مخفي مع إن مفيش جلسة');
  const panel = w.document.getElementById('panel');
  check(panel.classList.contains('hidden'), 'اللوحة مفتوحة من غير جلسة!');
  const pw = w.document.getElementById('password');
  check(!!pw, 'مفيش خانة كلمة مرور');
  pw.value = 'some-password';
  w.document.getElementById('login-btn').click();
  await new Promise((r) => setTimeout(r, 300));
  check(calls.some((c) => c[0] === 'login' && c[1] === 'some-password'), 'الدخول مش اتبعت للبوابة: ' + JSON.stringify(calls));
});

await test('D07', 'مفيش أي نداء مباشر لـ api.github.com من أي صفحة', async () => {
  check(netCalls.length >= 0, 'x');
  const bad = netCalls.filter((u) => u.indexOf('api.github.com') >= 0);
  check(bad.length === 0, 'الصفحات بتكلم GitHub مباشرة: ' + JSON.stringify(bad));
  const src = readFileSync(ROOT + 'assets/js/admin.js', 'utf8') + readFileSync(ROOT + 'admin.html', 'utf8') + readFileSync(ROOT + 'news-post.html', 'utf8') + readFileSync(ROOT + 'news-review.html', 'utf8');
  check(src.indexOf('api.github.com') < 0, 'لسه فيه api.github.com في كود الصفحات');
  check(src.indexOf('mb_token') < 0, 'لسه فيه mb_token في كود الصفحات');
  check(src.indexOf('localStorage.setItem(LS_TOKEN') < 0, 'لسه بيحفظ توكن');
});

const failed = results.filter((r) => !r.ok).length;
console.log('\n' + results.length + ' اختبار DOM · نجح: ' + (results.length - failed) + ' · فشل: ' + failed);
process.exit(failed ? 1 : 0);
