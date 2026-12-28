#!/usr/bin/env node
/* scripts/sync-counts.mjs — بيظبط كل العدادات المكتوبة في الصفحات من المحتوى نفسه.
   التشغيل: node scripts/sync-counts.mjs        (من جذر المستودع)
   بيشتغل على: عدادات «دليلك» (directory.html و daleel.html)، كارت «دليلك» في الرئيسية، وعداد الأخبار في news.html.
   مفيش أي اعتماد خارجي. */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const R = (p) => join(ROOT, p);
const read = (p) => readFileSync(R(p), 'utf8');
const write = (p, s) => writeFileSync(R(p), s);
const AR = (s) => String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
let changed = 0;

/* ١) دليلك: العنوان + شرائح الفلتر + عدّاد كل مجموعة */
for (const f of ['directory.html', 'daleel.html']) {
  if (!existsSync(R(f))) continue;
  let s = read(f);
  const rows = (s.match(/class="drow/g) || []).length;
  const reg = (s.match(/class="drow"[^>]*data-kind="reg"/g) || []).length;
  const before = s;
  s = s.replace(/(id="d-count">)\s*[0-9٠-٩]+ نشاط/, `$1${rows} نشاط`);
  s = s.replace(/(data-g="all">الكل <small>)[0-9٠-٩]+(<\/small>)/, `$1${rows}$2`);
  s = s.replace(/(data-g="__reg">المسجل بنفسه <small>)[0-9٠-٩]+(<\/small>)/, `$1${reg}$2`);
  s = s.replace(/(data-g="__un">لسه مش مسجل <small>)[0-9٠-٩]+(<\/small>)/, `$1${rows - reg}$2`);
  s = s.replace(/<div class="card dgroup" data-group="[^"]+">.*?<\/ul>/gs, (block) => {
    const n = (block.match(/class="drow/g) || []).length;
    return block.replace(/(<h3>[^<]*<small>\()[0-9٠-٩]+(\)<\/small>)/, `$1${n}$2`);
  });
  if (s !== before) { write(f, s); changed++; console.log('  ✔ ' + f + ': ' + rows + ' نشاط (' + reg + ' مسجل)'); }
}

/* ٢) كارت دليلك في الرئيسية */
{
  const dirHtml = read('directory.html');
  const rows = (dirHtml.match(/class="drow/g) || []).length;
  const groups = (dirHtml.match(/class="card dgroup"/g) || []).length;
  const before = read('index.html');
  const after = before.replace(/(<b>دليلك<\/b><small>)[0-9٠-٩]+ نشاط في [0-9٠-٩]+ نوع/, `$1${rows} نشاط في ${groups} نوع`);
  if (after !== before) { write('index.html', after); changed++; console.log('  ✔ index.html: ' + rows + ' نشاط في ' + groups + ' نوع'); }
}

/* ٣) عدّاد الأخبار في news.html */
{
  let s = read('news.html');
  const cards = (s.match(/class="news-card/g) || []).length;
  const before = s;
  s = s.replace(/(<span class="more">\s*)[0-9٠-٩]+(\s*خبر)/, `$1${cards}$2`);
  if (s !== before) { write('news.html', s); changed++; console.log('  ✔ news.html: ' + cards + ' خبر'); }
}

console.log(changed ? 'اتظبط ' + changed + ' ملف.' : 'كل العدادات مظبوطة، مفيش تغيير.');
