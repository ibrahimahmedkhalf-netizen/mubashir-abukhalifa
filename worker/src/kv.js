/* kv.js — الملفين اللي مش لازم يكونوا مكشوفين على الموقع (طابور الأخبار وسجل التغييرات)
   بقوا بيتخزنوا في Cloudflare KV بدل المستودع، عشان مفيش حد يقدر يفتحهم من لينك عام.
   الرد بنفس شكل رد GitHub بالظبط (sha + content base64 + size) عشان اللوحة تفضل شغالة زي ما هي. */
import { HttpError, b64FromUtf8, utf8FromB64 } from './lib.js';

const KV_FILES = new Set(['data/news_queue.json', 'data/change_log.json']);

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

/* زي readFile: { sha, content(base64), size } — أو null لو المفتاح مش موجود */
export async function readKvFile(env, path) {
  const kv = ns(env);
  const raw = await kv.get(bodyKey(path));
  if (raw === null || raw === undefined) return null;
  const str = String(raw);
  const rev = String((await kv.get(revKey(path))) || '0');
  return { sha: 'kv-' + rev, content: b64FromUtf8(str), size: new TextEncoder().encode(str).length };
}

/* زي writeFile: { sha, commit } — الرقم بيزيد مع كل كتابة عشان حماية التعارض تفضل شغالة */
export async function writeKvFile(env, { path, content }) {
  const kv = ns(env);
  const text = utf8FromB64(content);
  const rev = (Number(await kv.get(revKey(path))) || 0) + 1;
  await kv.put(bodyKey(path), text);
  await kv.put(revKey(path), String(rev));
  return { sha: 'kv-' + rev, commit: '' };
}
