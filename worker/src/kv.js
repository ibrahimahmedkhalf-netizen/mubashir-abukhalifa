/* kv.js — الملفين اللي مش لازم يكونوا مكشوفين على الموقع (طابور الأخبار وسجل التغييرات).

   سجل التغييرات: مفتاح واحد زي ما كان.
   طابور الأخبار: بقى **مفتاح لكل عنصر** (q:item:<id>) بدل مفتاح واحد فيه مصفوفة.
   ليه: مع المفتاح الواحد، أي كتابتين قريبين من بعض بيقروا نسخة قديمة وبيمسحوا شغل بعض
   (KV مفيهاش قفل ولا كتابة شرطية). لما كل عنصر ليه مفتاحه، الكتابات مش بتتصادم خالص.

   - q:item:<id>  = العنصر نفسه + _q {pos, rev}
   - q:rev        = رقم بيتزوّد مع كل كتابة (اللوحة بتشوفه كـsha = kv-<rev>)
   - q:mode       = 'items' يعني الطابور بقى مفاتيح منفصلة (قبل كده بنقرا المفتاح القديم)

   الرد لسه بنفس شكل GitHub (sha + content base64 + size) عشان اللوحة تفضل زي ما هي. */
import { HttpError, b64FromUtf8, utf8FromB64 } from './lib.js';

export const QUEUE_PATH = 'data/news_queue.json';
const KV_FILES = new Set([QUEUE_PATH, 'data/change_log.json']);
const ITEM_PREFIX = 'q:item:';
const REV_KEY = 'q:rev';
const MODE_KEY = 'q:mode';
const MODE_ITEMS = 'items';
const MAX_ITEMS = 2000;

export function isKvPath(path) {
  return KV_FILES.has(String(path || ''));
}

function ns(env) {
  const kv = env.MB_KV;
  if (!kv || typeof kv.get !== 'function' || typeof kv.put !== 'function') {
    throw new HttpError(500, 'kv_missing', 'إعداد الخادم ناقص (MB_KV)');
  }
  return kv;
}

const bodyKey = (p) => 'file:' + p;
const revKey = (p) => 'file:' + p + ':rev';
const itemKey = (id) => ITEM_PREFIX + id;

/* ---------- أدوات الطابور ---------- */

const revOf = (sha) => {
  const m = /^kv-(\d+)$/.exec(String(sha || ''));
  return m ? Number(m[1]) : null;
};

async function queueRev(env) {
  const kv = ns(env);
  const own = Number(await kv.get(REV_KEY)) || 0;
  if (own) return own;
  /* أول كتابة بعد الترحيل: بنكمل من رقم النسخة القديمة عشان الـsha ما يرجعش لورا */
  return Number(await kv.get(revKey(QUEUE_PATH))) || 0;
}

async function itemKeys(env) {
  const kv = ns(env);
  const out = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: ITEM_PREFIX, cursor });
    for (const k of page.keys) out.push(k.name);
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return out;
}

/* بيرجّع صفوف مرتبة: {id, pos, rev, item} */
async function readQueueRows(env) {
  const kv = ns(env);
  const names = await itemKeys(env);
  const rows = [];
  for (const name of names) {
    const raw = await kv.get(name);
    if (raw === null || raw === undefined) continue;
    let item;
    try { item = JSON.parse(String(raw)); } catch { continue; }
    if (!item || typeof item !== 'object') continue;
    const meta = item._q && typeof item._q === 'object' ? item._q : {};
    delete item._q;
    rows.push({
      id: name.slice(ITEM_PREFIX.length),
      pos: typeof meta.pos === 'number' ? meta.pos : Number.MAX_SAFE_INTEGER,
      rev: typeof meta.rev === 'number' ? meta.rev : 0,
      item,
    });
  }
  rows.sort((a, b) => (a.pos - b.pos) || String(a.id).localeCompare(String(b.id)));
  return rows;
}

async function readLegacyQueue(env) {
  const kv = ns(env);
  const raw = await kv.get(bodyKey(QUEUE_PATH));
  if (raw === null || raw === undefined) return null;
  const rev = Number(await kv.get(revKey(QUEUE_PATH))) || 0;
  const str = String(raw);
  return { sha: 'kv-' + rev, content: b64FromUtf8(str), size: new TextEncoder().encode(str).length };
}

/* ---------- القراءة ---------- */

export async function readKvFile(env, path) {
  if (path === QUEUE_PATH) {
    const mode = await ns(env).get(MODE_KEY);
    if (mode !== MODE_ITEMS) return await readLegacyQueue(env);
    const rows = await readQueueRows(env);
    const rev = await queueRev(env);
    const str = JSON.stringify(rows.map((r) => r.item));
    return { sha: 'kv-' + rev, content: b64FromUtf8(str), size: new TextEncoder().encode(str).length };
  }
  const kv = ns(env);
  const raw = await kv.get(bodyKey(path));
  if (raw === null || raw === undefined) return null;
  const str = String(raw);
  const rev = String((await kv.get(revKey(path))) || '0');
  return { sha: 'kv-' + rev, content: b64FromUtf8(str), size: new TextEncoder().encode(str).length };
}

/* ---------- الكتابة ---------- */

function cleanItems(items) {
  if (!Array.isArray(items)) throw new HttpError(400, 'bad_queue', 'الطابور لازم يكون مصفوفة — اتحفظش');
  if (items.length > MAX_ITEMS) throw new HttpError(413, 'too_many', 'عدد عناصر الطابور أكبر من المسموح');
  const seen = new Set();
  for (const it of items) {
    const id = it && typeof it === 'object' ? String(it.id || '').trim() : '';
    if (!id) throw new HttpError(400, 'bad_id', 'فيه عنصر من غير id — اتحفظش');
    if (id.length > 120 || /[\u0000-\u001f]/.test(id)) throw new HttpError(400, 'bad_id', 'فيه id غير صالح — اتحفظش');
    if (seen.has(id)) throw new HttpError(400, 'dup_id', 'فيه عنصرين بنفس الـid (' + id + ') — اتحفظش');
    seen.add(id);
  }
  return items;
}

/* كتابة اللوحة: بتكتب كل عنصر في مفتاحه، وبتشيل بس العناصر اللي كانت موجودة وقت ما اللوحة قرأت */
async function writeQueue(env, items, snapshotSha) {
  const kv = ns(env);
  const list = cleanItems(items);
  const rev = (await queueRev(env)) + 1;
  const snap = revOf(snapshotSha);
  const delLimit = snap === null ? rev : snap;

  const keep = new Set();
  for (let i = 0; i < list.length; i++) {
    const item = { ...list[i], _q: { pos: i, rev } };
    const id = String(list[i].id).trim();
    keep.add(id);
    await kv.put(itemKey(id), JSON.stringify(item));
  }

  /* اللي اتشال من اللوحة بيتمسح — بس لو كان موجود قبل ما اللوحة تقرا */
  const names = await itemKeys(env);
  for (const name of names) {
    const id = name.slice(ITEM_PREFIX.length);
    if (keep.has(id)) continue;
    const raw = await kv.get(name);
    let rowRev = 0;
    try {
      const parsed = JSON.parse(String(raw));
      rowRev = parsed && parsed._q && typeof parsed._q.rev === 'number' ? parsed._q.rev : 0;
    } catch { rowRev = 0; }
    if (rowRev <= delLimit) await kv.delete(name);
  }

  await kv.put(MODE_KEY, MODE_ITEMS);
  await kv.put(REV_KEY, String(rev));
  return { sha: 'kv-' + rev, commit: '' };
}

export async function writeKvFile(env, { path, content, snapshotSha }) {
  const text = utf8FromB64(content);
  if (path === QUEUE_PATH) {
    let parsed;
    try { parsed = JSON.parse(text); } catch { throw new HttpError(400, 'bad_json', 'محتوى الطابور مش JSON صحيح — اتحفظش'); }
    return await writeQueue(env, parsed, snapshotSha);
  }
  const kv = ns(env);
  const rev = (Number(await kv.get(revKey(path))) || 0) + 1;
  await kv.put(bodyKey(path), text);
  await kv.put(revKey(path), String(rev));
  return { sha: 'kv-' + rev, commit: '' };
}
