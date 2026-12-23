#!/usr/bin/env node
/* tests/run-all.mjs — اختبارات آلية للمنصة كلها بأمر واحد.
   التشغيل:  node tests/run-all.mjs        (من جذر المستودع)
   اختياري:  PUPPETEER_CORE=/path/to/puppeteer-core node tests/run-all.mjs   لاختبارات المتصفح
   مفيش أي اعتماد خارجي مطلوب. اللي بيحتاج متصفح بيقول «متخطّى» لو مش موجود. */

import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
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
group('٥) المتصفح: الدليل والبحث والتنقّل (اختياري)');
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
    await p.goto(base + '/index.html', { waitUntil: 'load', timeout: 60000 });
    await p.waitForFunction(() => document.querySelectorAll('#dir-list .entry').length > 0, { timeout: 30000 }).catch(() => {});
    const cards = await p.evaluate(() => document.querySelectorAll('#dir-list .entry').length);
    if (cards !== dir.entries.length) bad('الدليل بيعرض كل الأنشطة', 'ظهر ' + cards + ' من ' + dir.entries.length);
    else ok('الدليل بيعرض كل الأنشطة (' + cards + ')');

    const dirShare = await p.evaluate(() => {
      const es = [...document.querySelectorAll('#dir-list .entry')];
      return { entries: es.length, withRow: es.filter((e) => e.querySelector('.shr-row .shr-i-wa') && e.querySelector('.shr-row .shr-i-fb') && e.querySelector('.shr-row .shr-i-tg') && e.querySelector('.shr-row [data-shr-copy]')).length };
    });
    if (dirShare.withRow !== dirShare.entries) bad('كل كارت نشاط فيه صف أيقونات مشاركة', 'ظهر في ' + dirShare.withRow + ' من ' + dirShare.entries);
    else ok('كل كارت نشاط فيه صف أيقونات مشاركة (' + dirShare.withRow + ')');


    // اختيار قسم ينزل على النتايج
    const before = await p.evaluate(() => Math.round(scrollY));
    await p.evaluate(() => { const t = document.querySelector('[data-sc]'); if (t) t.click(); });
    await sleep(1500);
    const afterClick = await p.evaluate(() => ({ tab: (document.querySelector('.tab.active') || {}).id, listTop: Math.round(document.getElementById('dir-list').getBoundingClientRect().top) }));
    if (afterClick.tab !== 'tab-dir') bad('اختيار قسم بيفتح تاب الأقسام', 'التاب: ' + afterClick.tab);
    else if (afterClick.listTop > 400) bad('القسم بينزل على النتايج', 'القايمة على بُعد ' + afterClick.listTop + 'px من أول الشاشة');
    else ok('القسم بينزل على النتايج (القايمة على بُعد ' + afterClick.listTop + 'px)');

    // البحث بيرجع نتايج
    const sampleName = dir.entries[0].name.split(' ')[0];
    const sr = await p.goto(base + '/search.html?q=' + encodeURIComponent(sampleName), { waitUntil: 'load', timeout: 60000 });
    await sleep(2500);
    const results = await p.evaluate(() => document.querySelectorAll('#jp-results .jp-card, #jp-results article').length);
    if (sr.status() !== 200 || results < 1) bad('البحث بيرجع نتايج', 'نتايج: ' + results + ' لكلمة ' + sampleName);
    else ok('البحث بيرجع نتايج (' + results + ' نتيجة لكلمة «' + sampleName + '»)');

    await p.goto(base + '/index.html#news', { waitUntil: 'load', timeout: 60000 });
    await p.waitForFunction(() => document.querySelectorAll('#posts .pn-row').length > 5, { timeout: 30000 }).catch(() => {});
    await sleep(1200);
    const newsShare = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('#posts .pn-row')];
      const withRow = cards.filter((c) => {
        const w = c.closest('.shr-wrap');
        const r = w && w.querySelector('.shr-row');
        return !!(r && r.querySelector('.shr-i-wa') && r.querySelector('.shr-i-fb') && r.querySelector('.shr-i-tg') && r.querySelector('[data-shr-copy]'));
      }).length;
      return { cards: cards.length, withRow };
    });
    if (!newsShare.cards || newsShare.withRow !== newsShare.cards) bad('كل كارت خبر فيه صف أيقونات مشاركة', 'ظهر في ' + newsShare.withRow + ' من ' + newsShare.cards);
    else ok('كل كارت خبر فيه صف أيقونات مشاركة (' + newsShare.withRow + ')');

    const shareLink = await p.evaluate(() => {
      const card = [...document.querySelectorAll('#posts .pn-row')].find((c) => /news-.*\.html$/.test(c.getAttribute('href') || ''));
      if (!card) return null;
      const w = card.closest('.shr-wrap');
      const wa = w.querySelector('.shr-i-wa').getAttribute('href');
      return { ok: decodeURIComponent(wa).indexOf(card.getAttribute('href')) >= 0 };
    });
    if (shareLink && !shareLink.ok) bad('رابط المشاركة بيوّدي على صفحة الخبر', 'الرابط مش جوه لينك الخبر');
    else if (shareLink) ok('رابط المشاركة بيوّدي على صفحة الخبر');

    if (errs.length) bad('صفر أخطاء JavaScript', errs.slice(0, 2).join(' | '));
    else ok('صفر أخطاء JavaScript');
  } catch (e) {
    bad('اختبارات المتصفح', String(e).slice(0, 160));
  } finally { await b.close(); }
}

server.close();

/* ═══════════ الملخص ═══════════ */
console.log('\n──────────────────────────────');
console.log('النتيجة: نجح ' + pass + ' · فشل ' + fail + ' · متخطّى ' + skip);
if (fail) { console.log('\nاللي فشل:'); for (const f of failures) console.log('  - ' + f); }
process.exit(fail ? 1 : 0);
