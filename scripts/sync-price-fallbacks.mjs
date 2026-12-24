#!/usr/bin/env node
/* scripts/sync-price-fallbacks.mjs
   بيخلي الأرقام الاحتياطية المكتوبة في index.html و economy.html مطابقة لـ data/prices.json،
   عشان الزائر اللي الجافاسكريبت عنده متعطل أو الشبكة بطيئة يشوف نفس الأرقام اللي في الملف.
   التشغيل: node scripts/sync-price-fallbacks.mjs   (من جذر المستودع)
   بعد التشغيل: node tests/run-all.mjs بيتأكد إن مفيش اختلاف. */

import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = ['index.html', 'economy.html'];

export function wantedFallbacks(prices) {
  const ar = (n) => Number(n).toLocaleString('ar-EG');
  return {
    'v-gold': ar(prices.gold.k21) + ' ج',
    'v-usd': Number(prices.usd.sell || prices.usd.buy).toFixed(2) + ' ج',
    'v-poultry': ar(prices.poultry.consumer_low) + '–' + ar(prices.poultry.consumer_high) + ' ج',
  };
}

const prices = JSON.parse(readFileSync(join(ROOT, 'data/prices.json'), 'utf8'));
const want = wantedFallbacks(prices);

let changed = 0;
for (const page of PAGES) {
  const file = join(ROOT, page);
  let html = readFileSync(file, 'utf8');
  let hits = 0;
  for (const [id, value] of Object.entries(want)) {
    const re = new RegExp('(id="' + id + '">)([^<]*)(<)');
    if (!re.test(html)) { console.error('!! مفيش خانة ' + id + ' في ' + page); process.exitCode = 1; continue; }
    html = html.replace(re, (_m, a, _old, c) => a + value + c);
    hits++;
  }
  if (hits) { writeFileSync(file, html); changed += hits; console.log(page + ': اتظبط ' + hits + ' خانة'); }
}

console.log('الأرقام الاحتياطية بقت: ذهب ' + want['v-gold'] + ' · دولار ' + want['v-usd'] + ' · دواجن ' + want['v-poultry']);
if (!changed) console.log('مفيش تغيير — كل الصفحات مطابقة أصلاً.');
