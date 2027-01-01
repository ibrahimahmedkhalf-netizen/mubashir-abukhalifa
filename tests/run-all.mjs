#!/usr/bin/env node
/* tests/run-all.mjs — اختبارات آلية للمنصة كلها بأمر واحد.
   التشغيل:  node tests/run-all.mjs        (من جذر المستودع)
   اختياري:  PUPPETEER_CORE=/path/to/puppeteer-core node tests/run-all.mjs   لاختبارات المتصفح
   مفيش أي اعتماد خارجي مطلوب. اللي بيحتاج متصفح بيقول «متخطّى» لو مش موجود. */

import { readFileSync, existsSync, statSync, createReadStream, readdirSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const R = (p) => join(ROOT, p);
const read = (p) => readFileSync(R(p), 'utf8');
const json = (p) => JSON.parse(read(p));

let pass = 0, fail = 0, skip = 0;
const failures = [];
function ok(name) { pass++; console.log('  ✅ ' + name); }
function bad(name, detail) { fail++; failures.push(name + ' — ' + detail); console.log('  ❌ ' + name + '  →  ' + detail); }
function skipped(name, why) { skip++; console.log('  ⏭️  ' + name + ' (متخطّى: ' + why + ')'); }
function check(name, fn) { try { fn(); ok(name); } catch (e) { bad(name, e.message); } }
function assert(cond, msg) { if (!cond) throw new Error(msg); }
/* نفس منطق الموقع في directory.js: المسار إما assets/... كامل أو نسبي جوه assets/uploads */
/* نفس منطق assets/js/directory.js: المسار إما assets/... كامل أو نسبي جوه assets/img/biz */
const fullImg = (p) => (/^(https?:|assets\/)/.test(String(p || '')) ? String(p) : 'assets/img/biz/' + p);
/* المصغّر لصور assets/uploads بس — صور img/biz بتفضل زي ما هي */
const thumbOf = (p) => { const s = fullImg(p); return s.indexOf('assets/uploads/') === 0 ? s.replace('assets/uploads/', 'assets/thumbs/').replace(/\.(jpe?g|png)$/i, '.webp') : null; };
function group(title) { console.log('\n■ ' + title); }

/* ═══════════ ١) البيانات ═══════════ */
group('١) البيانات سليمة والأعداد صح');

const dir = json('data/directory.json');
const newsFile = json('data/news.json');
const news = Array.isArray(newsFile) ? newsFile : (newsFile.items || []);
const dataFile = json('data/data.json');
const craftsmen = json('data/craftsmen.json');

check('directory.json فيه كل المفاتيح المطلوبة', () => {
  for (const k of ['categories', 'specialties', 'hotlines', 'entries', 'subs']) assert(k in dir, 'مفتاح ناقص: ' + k);
  assert(Array.isArray(dir.entries), 'entries مش مصفوفة');
});
check('عدد الأنشطة أكبر من صفر', () => assert(dir.entries.length > 0, 'مفيش أنشطة'));
check('كل نشاط ليه id واسم وقسم موجود في الأقسام', () => {
  const cats = new Set(dir.categories.map((c) => c.id));
  for (const e of dir.entries) {
    assert(e.id, 'نشاط من غير id: ' + JSON.stringify(e).slice(0, 60));
    assert(e.name && String(e.name).trim(), 'نشاط من غير اسم: ' + e.id);
    assert(e.cat && cats.has(e.cat), 'قسم مش موجود: ' + e.cat + ' في ' + e.id);
  }
});
check('مفيش id مكرر في الأنشطة', () => {
  const seen = new Set();
  for (const e of dir.entries) { assert(!seen.has(e.id), 'id مكرر: ' + e.id); seen.add(e.id); }
});
check('كل قسم ليه id واسم', () => {
  for (const c of dir.categories) { assert(c.id && c.name, 'قسم ناقص: ' + JSON.stringify(c).slice(0, 60)); }
});
check('كل صور الأنشطة واللوجوهات موجودة على القرص', () => {
  const missing = [];
  for (const e of dir.entries) {
    if (e.logo) { const p = fullImg(e.logo); if (!existsSync(R(p))) missing.push(p); }
    for (const ph of (e.photos || [])) { const p = fullImg(ph); if (!existsSync(R(p))) missing.push(p); }
  }
  assert(!missing.length, missing.length + ' ملف ناقص، أولهم: ' + missing.slice(0, 3).join(', '));
});
check('كل صورة نشاط ليها مصغّر في assets/thumbs (زي ما الكارت بيطلبها)', () => {
  const missing = [];
  for (const e of dir.entries) {
    const list = [];
    if (e.logo) list.push(e.logo);
    for (const ph of (e.photos || [])) list.push(ph);
    for (const rel of list) {
      const thumb = thumbOf(rel);
      if (thumb && !existsSync(R(thumb))) missing.push(thumb);
    }
  }
  assert(!missing.length, missing.length + ' مصغّر ناقص (الكارت هيحمّل الصورة الأصلية): ' + missing.slice(0, 3).join(', '));
});
check('عدادات دليلك مطابقة للصفوف (directory.html و daleel.html)', () => {
  const ar = (x) => String(x).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  for (const f of ['directory.html', 'daleel.html']) {
    const html = read(f);
    const rows = (html.match(/class="drow/g) || []).length;
    const reg = (html.match(/class="drow"[^>]*data-kind="reg"/g) || []).length;
    const head = ar((html.match(/id="d-count">\s*([0-9٠-٩]+)/) || [])[1]);
    const all = ar((html.match(/data-g="all">الكل <small>([0-9٠-٩]+)/) || [])[1]);
    const rg = ar((html.match(/data-g="__reg">المسجل بنفسه <small>([0-9٠-٩]+)/) || [])[1]);
    assert(head === String(rows), f + ': العنوان مكتوب ' + head + ' والصفوف ' + rows);
    assert(all === String(rows), f + ': شريحة «الكل» مكتوبة ' + all + ' والصفوف ' + rows);
    assert(rg === String(reg), f + ': شريحة «المسجل» مكتوبة ' + rg + ' والمسجل ' + reg);
  }
});
check('daleel.html فيه نفس صفوف directory.html', () => {
  const a = (read('directory.html').match(/class="drow/g) || []).length;
  const b = (read('daleel.html').match(/class="drow/g) || []).length;
  assert(a === b, 'directory.html فيه ' + a + ' وdaleel.html فيه ' + b);
});
check('كارت «دليلك» في الرئيسية مطابق للصفوف', () => {
  const ar = (x) => String(x).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const rows = (read('directory.html').match(/class="drow/g) || []).length;
  const groups = (read('directory.html').match(/class="card dgroup"/g) || []).length;
  const m = read('index.html').match(/<b>دليلك<\/b><small>([0-9٠-٩]+) نشاط في ([0-9٠-٩]+) نوع/);
  assert(m, 'مفيش كارت دليلك في الرئيسية');
  assert(ar(m[1]) === String(rows), 'الرئيسية مكتوب فيها ' + ar(m[1]) + ' والصفوف ' + rows);
  assert(ar(m[2]) === String(groups), 'الرئيسية مكتوب فيها ' + ar(m[2]) + ' نوع والأقسام ' + groups);
});
check('كل نشاط مسجل في directory.json ظاهر في دليلك', () => {
  const norm = (x) => String(x).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\w\u0600-\u06FF]+/g, ' ').trim().toLowerCase();
  const html = read('directory.html');
  const regs = new Set([...html.matchAll(/data-k="([^"]+)" data-kind="reg"/g)].map((m) => norm(m[1])));
  const missing = dir.entries.filter((e) => !regs.has(norm(e.name)));
  assert(!missing.length, missing.length + ' نشاط مسجل مش في دليلك: ' + missing.slice(0, 4).map((e) => e.name).join(' / '));
});
check('sitemap.xml: ملفات موجودة، صفحات الأنشطة كلها، ومفيش صفحات داخلية', () => {
  const base = 'https://ibrahimahmedkhalf-netizen.github.io/mubashir-abukhalifa/';
  const xml = read('sitemap.xml');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert(locs.length > 100, 'الـsitemap فيه ' + locs.length + ' لينك بس');
  const dead = locs.filter((u) => { const p = u.replace(base, ''); return p && !existsSync(R(p)); });
  assert(!dead.length, dead.length + ' لينك مش موجود على القرص: ' + dead.slice(0, 3).join(', '));
  const internal = ['admin.html', 'edit.html', 'news-review.html', 'studio.html', 'assistant.html'];
  const listed = internal.filter((p) => locs.indexOf(base + p) >= 0);
  assert(!listed.length, 'صفحات داخلية في الـsitemap: ' + listed.join(', '));
  const projects = readdirSync(R('project')).filter((f) => f.endsWith('.html'));
  const miss = projects.filter((f) => locs.indexOf(base + 'project/' + f) < 0);
  assert(!miss.length, miss.length + ' صفحة نشاط مش في الـsitemap: ' + miss.slice(0, 3).join(', '));
});
check('أرقام الواتساب كلها على الرقم الجديد (والظاهر في النص زي ما هو)', () => {
  /* قاعدة إبراهيم (١٩ ديسمبر، مؤكدة مرتين): الرقم الظاهر في النصوص يفضل 01006792727،
     وكل لينكات wa.me على 01287796297. الفحص ده يمنع أي لينك واتساب يرجع للرقم القديم. */
  const files = ['index.html', 'contact.html', 'about.html', 'advertise.html', 'register.html', 'install.html', 'complaints.html', 'remove.html', 'edit.html', 'directory.html', 'jobs.html', 'talents.html'];
  const wrong = [];
  for (const f of files) {
    const html = read(f);
    for (const m of html.matchAll(/wa\.me\/(\d{10,15})/g)) if (m[1] !== '201287796297') wrong.push(f + ': ' + m[1]);
  }
  assert(!wrong.length, 'لينكات واتساب مش على الرقم الجديد: ' + wrong.slice(0, 4).join(' | '));
  assert(read('contact.html').indexOf('01006792727') >= 0, 'الرقم الظاهر اختفى من صفحة «اتصل بنا»');
});
check('كل صفحات الأخبار (news-*.html) موجودة في الـsitemap', () => {
  const base = 'https://ibrahimahmedkhalf-netizen.github.io/mubashir-abukhalifa/';
  const locs = new Set([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  const pages = readdirSync(R('.'), { withFileTypes: true }).filter((d) => d.isFile() && /^news-.*\.html$/.test(d.name) && d.name !== 'news-review.html').map((d) => d.name);
  const miss = pages.filter((p) => !locs.has(base + p));
  assert(!miss.length, miss.length + ' صفحة خبر مش في الـsitemap: ' + miss.slice(0, 3).join(', '));
});
check('عداد الأخبار في news.html مطابق لعدد الكروت', () => {
  const html = read('news.html');
  const label = (html.match(/<span class="more">\s*([0-9٠-٩]+)\s*خبر/) || [])[1];
  const cards = (html.match(/class="news-card/g) || []).length;
  assert(label != null, 'مفيش عداد خبر في news.html');
  assert(String(label).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)) === String(cards), 'العداد مكتوب ' + label + ' والكروت ' + cards);
});
check('الأخبار: كل خبر ليه id وعنوان ونص وتاريخ، والصور موجودة', () => {
  assert(news.length > 0, 'مفيش أخبار');
  const seen = new Set();
  for (const n of news) {
    assert(n.id, 'خبر من غير id');
    assert(!seen.has(n.id), 'id خبر مكرر: ' + n.id); seen.add(n.id);
    assert(n.title && n.body, 'خبر ناقص: ' + n.id);
    assert(n.published_at || n.date, 'خبر من غير تاريخ (published_at/date): ' + n.id);
    if (n.image && !/^https?:/.test(n.image)) assert(existsSync(R(n.image)), 'صورة الخبر مش موجودة: ' + n.image);
  }
});
check('البوستات والإعلانات والسلايدات صورها موجودة', () => {
  const miss = [];
  for (const p of (dataFile.posts || [])) if (p.image && !/^https?:/.test(p.image) && !existsSync(R(p.image))) miss.push(p.image);
  for (const a of (dataFile.ads || [])) if (a.image && !existsSync(R(a.image))) miss.push(a.image);
  for (const s of (dataFile.slides || [])) if (s.image && !existsSync(R(s.image))) miss.push(s.image);
  assert(!miss.length, 'ناقص: ' + miss.slice(0, 3).join(', '));
});
check('قسم الحرفيين فيه مجموعات وتخصصات', () => {
  assert(Array.isArray(craftsmen.groups) && craftsmen.groups.length > 0, 'مفيش مجموعات');
  const items = craftsmen.groups.reduce((n, g) => n + (g.items || []).length, 0);
  assert(items > 0, 'مفيش تخصصات');
});
check('كل ملفات data/*.json صيغتها صحيحة', () => {
  const files = ['data/data.json', 'data/directory.json', 'data/news.json', 'data/crafts.json', 'data/craftsmen.json', 'data/prices.json', 'data/reviews.json', 'data/removal_requests.json'];
  for (const f of files) if (existsSync(R(f))) json(f);
});

/* ═══════════ ٢) المراجع ═══════════ */
group('٢) المراجع والملفات المتشارة');

const htmlFiles = (await readdir(ROOT)).filter((f) => f.endsWith('.html'));
const jsFiles = (await readdir(R('assets/js'))).filter((f) => f.endsWith('.js')).map((f) => 'assets/js/' + f);

check('كل ملف أصول ليه نسخة واحدة (?v=) في كل الصفحات', () => {
  /* المهم إن الملف الواحد ما يتطلبش بنسختين مختلفتين — النسخ المختلفة بين
     ملفات مختلفة عادي، كل ملف ليه رقمه. */
  const per = new Map();
  for (const f of [...htmlFiles, ...jsFiles, 'sw.js']) {
    const s = read(f);
    for (const m of s.matchAll(/([^"'\s()]+?)\?v=([A-Za-z0-9._-]+)/g)) {
      const file = m[1].split('/').pop();
      if (!per.has(file)) per.set(file, new Set());
      per.get(file).add(m[2]);
    }
  }
  const bad = [...per.entries()].filter(([, v]) => v.size > 1).map(([k, v]) => k + ': ' + [...v].join('/'));
  assert(!bad.length, bad.length + ' ملف بنسختين، أولهم: ' + bad.slice(0, 3).join(' | '));
});
check('كل ملف متشار ليه في أي صفحة موجود على القرص', () => {
  const missing = [];
  for (const f of htmlFiles) {
    const s = read(f);
    for (const m of s.matchAll(/(?:src|href)="([^"?#]+)(?:\?[^"]*)?"/g)) {
      let u = m[1];
      if (/^(https?:|mailto:|tel:|data:|#|\/\/)/.test(u)) continue;
      if (/['"`+$<>()]/.test(u)) continue;   /* لينكات بتتبني جوه سكربت الصفحة، مش مسار ثابت */
      u = u.replace(/^\/mubashir-abukhalifa\//, '').replace(/^\//, '');
      if (!u || u.endsWith('/')) continue;
      if (!existsSync(R(u))) missing.push(f + ' → ' + u);
    }
  }
  assert(!missing.length, missing.length + ' مرجع ناقص، أولهم: ' + missing.slice(0, 3).join(' | '));
});
check('قايمة SHELL في sw.js كلها ملفات موجودة', () => {
  const s = read('sw.js');
  const m = s.match(/const SHELL = \[(.*?)\];/s);
  assert(m, 'مفيش SHELL');
  const items = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  const missing = items.filter((it) => it !== './' && !existsSync(R(it.split('?')[0])));
  assert(!missing.length, missing.length + ' ناقص: ' + missing.slice(0, 3).join(', '));
});
check('نسخ الأصول في قايمة sw.js هي نفس النسخ اللي الصفحات بتطلبها', () => {
  const sw = read('sw.js');
  assert(/const V = '[^']+'/.test(sw), 'مفيش const V');
  const shell = (sw.match(/const SHELL = \[(.*?)\];/s) || [])[1] || '';
  const pages = htmlFiles.map(read).join('\n');
  const bad = [];
  for (const m of shell.matchAll(/'([^']+\?v=[^']+)'/g)) {
    const [path, ver] = m[1].split('?v=');
    /* لو الصفحات بتطلب نفس الملف بنسخة تانية، يبقى الكاش هيفضل نسخة قديمة */
    const used = new Set([...pages.matchAll(new RegExp(path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\?v=([A-Za-z0-9._-]+)', 'g'))].map((x) => x[1]));
    for (const u of used) if (u !== ver) bad.push(path + ': sw=' + ver + ' pages=' + u);
  }
  assert(!bad.length, bad.length + ' نسخة مختلفة بين sw.js والصفحات: ' + bad.slice(0, 3).join(' | '));
});
check('كل صفحة خبر فيها صف مشاركة وأيقونات تواصل', () => {
  const arts = htmlFiles.filter((f) => /^news-|^news\//.test(f) && /<article/.test(read(f)) && !/http-equiv="refresh"/.test(read(f)));
  assert(arts.length >= 8, 'عدد صفحات الأخبار ' + arts.length);
  const bad = [];
  for (const f of arts) {
    const s = read(f);
    if (!/wa\.me\/\?text=/.test(s)) bad.push(f + ': مفيش مشاركة واتساب');
    if (!/facebook\.com\/sharer/.test(s)) bad.push(f + ': مفيش مشاركة فيسبوك');
    if (!/t\.me\/share/.test(s)) bad.push(f + ': مفيش مشاركة تليجرام');
  }
  assert(!bad.length, bad.length + ' صفحة ناقصة: ' + bad.slice(0, 3).join(' | '));
});
check('كل صفحة خبر بتشارك رابطها هي نفسه', () => {
  const bad = [];
  for (const f of htmlFiles.filter((x) => /<article class="art">/.test(read(x)))) {
    const s = read(f);
    const og = (s.match(/<meta property="og:url" content="([^"]+)"/) || [])[1] || '';
    const shr = (s.match(/data-shr-url="([^"]+)"/) || [])[1] || '';
    if (!og || shr !== og) bad.push(f + ': ' + shr + ' ≠ ' + og);
  }
  assert(!bad.length, bad.slice(0, 3).join(' | '));
});
check('index.html فيه قائمة التنقّل وزرار فتحها', () => {
  const s = read('index.html');
  assert(/id="mb-nav"/.test(s), 'مفيش قائمة #mb-nav');
  assert(/id="nav-toggle"/.test(s), 'مفيش زرار #nav-toggle');
});

/* ═══════════ ٣) البوابة ═══════════ */
group('٣) بوابة الحماية (اختبارات الوركر)');
{
  const r = spawnSync(process.execPath, [R('worker/test/run-tests.mjs')], { encoding: 'utf8', timeout: 120000 });
  const out = (r.stdout || '') + (r.stderr || '');
  const m = out.match(/عدد الاختبارات: (\d+) · نجح: (\d+) · فشل: (\d+)/);
  if (!m) bad('اختبارات الوركر اشتغلت', 'مفيش ملخص في المخرجات');
  else if (m[3] !== '0') bad('اختبارات الوركر', 'فشل ' + m[3] + ' من ' + m[1] + '\n' + out.split('\n').filter((l) => l.startsWith('FAIL')).slice(0, 5).join('\n'));
  else ok('اختبارات الوركر: ' + m[1] + ' اختبار كلهم ناجحين');
}

/* ═══════════ ٤) الموقع (سيرفر محلي + HTTP) ═══════════ */
group('٤) الصفحات والملفات (سيرفر محلي)');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.m4a': 'audio/mp4', '.md': 'text/markdown; charset=utf-8' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  const f = R(p === '/' ? 'index.html' : p.replace(/^\//, ''));
  if (!f.startsWith(ROOT) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'Content-Type': MIME[extname(f).toLowerCase()] || 'application/octet-stream' });
  createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;

const get = async (p) => { const r = await fetch(base + p); return { status: r.status, type: r.headers.get('content-type') || '', text: await r.text() }; };

for (const f of htmlFiles) {
  const r = await get('/' + f);
  if (r.status !== 200) bad('صفحة ' + f, 'حالة ' + r.status);
  else if (!/text\/html/.test(r.type)) bad('صفحة ' + f, 'نوع المحتوى ' + r.type);
  else if (/<title>\s*<\/title>/i.test(r.text)) bad('صفحة ' + f, 'عنوان فاضي');
  else ok('صفحة ' + f + ' بتفتح');
}

/* الفحص الحقيقي للأصول تحت، بشكل غير متزامن */
{
  const urls = new Set();
  for (const f of htmlFiles) {
    for (const m of read(f).matchAll(/(?:src|href)="([^"#]+)"/g)) {
      let u = m[1];
      if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(u)) continue;
      if (/['"`+$<>()]/.test(u)) continue;
      u = u.replace(/^\/mubashir-abukhalifa\//, '').replace(/^\//, '');
      if (!u || u.endsWith('/')) continue;
      urls.add('/' + u);
    }
  }
  let badCount = 0, first = '';
  for (const u of urls) { const r = await fetch(base + u); if (r.status !== 200) { badCount++; if (!first) first = u + ' → ' + r.status; } }
  if (badCount) bad('كل الأصول المتشارة بترجع 200 (' + urls.size + ' ملف)', badCount + ' فشل، أولهم ' + first);
  else ok('كل الأصول المتشارة بترجع 200 (' + urls.size + ' ملف)');
}
{
  const r = await get('/data/directory.json');
  const j = JSON.parse(r.text);
  if (r.status !== 200 || !Array.isArray(j.entries)) bad('data/directory.json بيوصل صح', 'حالة ' + r.status);
  else ok('data/directory.json بيوصل صح (' + j.entries.length + ' نشاط)');
  const n = await get('/data/news.json');
  const nf = JSON.parse(n.text); const list = Array.isArray(nf) ? nf : (nf.items || []);
  if (n.status !== 200 || !list.length) bad('data/news.json بيوصل صح', 'حالة ' + n.status);
  else ok('data/news.json بيوصل صح (' + list.length + ' خبر)');
  const miss = await get('/no-such-page-xyz');
  if (miss.status !== 404) bad('صفحة مش موجودة بترجع 404', 'رجعت ' + miss.status);
  else ok('صفحة مش موجودة بترجع 404');
}

/* ═══════════ ٥) المتصفح (اختياري) ═══════════ */
group('٥) المتصفح: الرئيسية ودليلك والبحث والأخبار (اختياري)');
let puppeteer = null;
async function loadPuppeteer() {
  try { return (await import('puppeteer-core')).default; } catch {}
  const p = process.env.PUPPETEER_CORE;
  if (!p) return null;
  try {
    const req = createRequire(p.endsWith('.js') ? p : join(p, 'package.json'));
    const m = req(p);
    return m.default || m;
  } catch { return null; }
}
puppeteer = await loadPuppeteer();
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
/* الأرقام ممكن تيجي عربية أو إنجليزية */
const num = (t) => { const m = String(t || '').match(/[0-9٠-٩]+/); if (!m) return null; return Number(m[0].replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))); };
if (!puppeteer || !existsSync(CHROME)) {
  skipped('اختبارات المتصفح', !puppeteer ? 'مفيش puppeteer-core' : 'مفيش متصفح على ' + CHROME);
} else {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    const p = await b.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

    /* ١) الرئيسية: شرايط الأنشطة + قائمة الموبايل */
    await p.goto(base + '/index.html', { waitUntil: 'load', timeout: 60000 });
    await sleep(1200);
    const home = await p.evaluate(() => ({
      acts: document.querySelectorAll('.act-track .act').length,
      proj: [...new Set([...document.querySelectorAll('a[href*="project/"]')].map((a) => a.getAttribute('href')))],
    }));
    if (home.acts < 10) bad('الرئيسية فيها شرايط أنشطة', 'ظهر ' + home.acts + ' كارت');
    else ok('الرئيسية فيها شرايط أنشطة (' + home.acts + ' كارت)');

    /* شاشة تهنئة رأس السنة (لو ظاهرة) بتقفل بأي لمسة — بنشيلها قبل اختبار القائمة */
    await p.evaluate(() => { const n = document.getElementById('ny27'); if (n && n.parentNode) n.parentNode.removeChild(n); });
    await p.click('#nav-toggle');
    await sleep(400);
    const nav = await p.evaluate(() => { const n = document.getElementById('mb-nav'); return { d: getComputedStyle(n).display, links: n.querySelectorAll('a').length }; });
    if (nav.d === 'none' || nav.links < 5) bad('قائمة الموبايل بتفتح', nav.d + ' / ' + nav.links + ' روابط');
    else ok('قائمة الموبايل بتفتح (' + nav.links + ' روابط)');

    /* ٢) كل لينك نشاط في الرئيسية بيرجع 200 */
    const deadActs = [];
    for (const h of home.proj) { const r = await fetch(base + '/' + h); if (r.status !== 200) deadActs.push(h + ' → ' + r.status); }
    if (deadActs.length) bad('كل لينكات الأنشطة في الرئيسية بتفتح', deadActs.slice(0, 3).join(', '));
    else ok('كل لينكات الأنشطة في الرئيسية بتفتح (' + home.proj.length + ')');

    /* ٣) دليلك: العدد المعروض = عدد الصفوف، والبحث بينزّل العدد */
    await p.goto(base + '/directory.html', { waitUntil: 'load', timeout: 60000 });
    await sleep(1200);
    const d1 = await p.evaluate(() => ({
      count: (document.getElementById('d-count') || {}).textContent,
      rows: document.querySelectorAll('#d-list .drow').length,
    }));
    if (num(d1.count) !== d1.rows) bad('عدد دليلك مطابق للصفوف', num(d1.count) + ' مكتوب مقابل ' + d1.rows + ' صف');
    else ok('عدد دليلك مطابق للصفوف (' + d1.rows + ')');
    await p.focus('#dq');
    await p.keyboard.type('صيدلية', { delay: 30 });
    await sleep(1000);
    const d2 = await p.evaluate(() => (document.getElementById('d-count') || {}).textContent);
    if (!(num(d2) > 0 && num(d2) < num(d1.count))) bad('بحث دليلك بينزّل النتايج', num(d1.count) + ' → ' + num(d2));
    else ok('بحث دليلك بينزّل النتايج (' + num(d1.count) + ' → ' + num(d2) + ')');

    /* ٤) البحث بيرجع نتايج */
    const q = String(dir.entries[0].name).split(' ')[0];
    const sr = await p.goto(base + '/search.html?q=' + encodeURIComponent(q), { waitUntil: 'load', timeout: 60000 });
    await sleep(1500);
    const results = await p.evaluate(() => document.querySelectorAll('#results a[href]').length);
    if (sr.status() !== 200 || results < 1) bad('البحث بيرجع نتايج', 'نتايج: ' + results + ' لكلمة ' + q);
    else ok('البحث بيرجع نتايج (' + results + ' نتيجة لكلمة «' + q + '»)');

    /* ٥) الأخبار: كل كارت بيفتح */
    await p.goto(base + '/news.html', { waitUntil: 'load', timeout: 60000 });
    await sleep(1200);
    const newsLinks = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="news-"]')].map((a) => a.getAttribute('href')))]);
    const deadNews = [];
    for (const h of newsLinks) { const r = await fetch(base + '/' + h); if (r.status !== 200) deadNews.push(h + ' → ' + r.status); }
    if (!newsLinks.length) bad('تبويب الأخبار فيه كروت', 'مفيش كروت');
    else if (deadNews.length) bad('كل كارت خبر بيفتح', deadNews.slice(0, 3).join(', '));
    else ok('كل كارت خبر بيفتح (' + newsLinks.length + ')');

    if (errs.length) bad('صفر أخطاء JavaScript', errs.slice(0, 2).join(' | '));
    else ok('صفر أخطاء JavaScript');
  } catch (e) {
    bad('اختبارات المتصفح', String(e).slice(0, 160));
  } finally { await b.close(); }
}

/* ═══════════ ٦) الأرقام الاحتياطية للأسعار ═══════════ */
group('٦) الأرقام الاحتياطية للأسعار مطابقة لـ data/prices.json');

const pricesJson = json('data/prices.json');
const arNum = (n) => Number(n).toLocaleString('ar-EG');
const fallbackOf = (file, id) => {
  const m = read(file).match(new RegExp('id="' + id + '">([^<]*)<'));
  assert(m, 'مفيش خانة ' + id + ' في ' + file);
  return String(m[1]).trim();
};
check('ذهب عيار 21 الاحتياطي مطابق للملف في index و economy', () => {
  const want = arNum(pricesJson.gold.k21) + ' ج';
  for (const f of ['index.html', 'economy.html']) {
    const got = fallbackOf(f, 'v-gold');
    assert(got === want, f + ': «' + got + '» ≠ «' + want + '»');
  }
});
check('الدولار الاحتياطي مطابق للملف في index و economy', () => {
  const want = Number(pricesJson.usd.sell || pricesJson.usd.buy).toFixed(2) + ' ج';
  for (const f of ['index.html', 'economy.html']) {
    const got = fallbackOf(f, 'v-usd');
    assert(got === want, f + ': «' + got + '» ≠ «' + want + '»');
  }
});
check('الدواجن الاحتياطية مطابقة للملف في index و economy', () => {
  const want = arNum(pricesJson.poultry.consumer_low) + '–' + arNum(pricesJson.poultry.consumer_high) + ' ج';
  for (const f of ['index.html', 'economy.html']) {
    const got = fallbackOf(f, 'v-poultry');
    assert(got === want, f + ': «' + got + '» ≠ «' + want + '»');
  }
});

server.close();


/* ═══════════ الملخص ═══════════ */
console.log('\n──────────────────────────────');
console.log('النتيجة: نجح ' + pass + ' · فشل ' + fail + ' · متخطّى ' + skip);
if (fail) { console.log('\nاللي فشل:'); for (const f of failures) console.log('  - ' + f); }
process.exit(fail ? 1 : 0);
