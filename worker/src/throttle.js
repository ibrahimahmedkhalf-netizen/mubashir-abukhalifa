/* throttle.js — حد لمحاولات الدخول، مخزّن في KV عشان يشتغل على كل نسخ الوركر مش على نسخة واحدة. */
import { sha256Hex, HttpError } from './lib.js';

const MAX_FAILS = 5;             /* 5 محاولات غلط من نفس الجهاز */
const LOCK_SECONDS = 15 * 60;    /* قفل ربع ساعة */
const GLOBAL_MAX = 40;           /* 40 فشل في الساعة على مستوى الموقع كله */
const GLOBAL_LOCK = 10 * 60;

const ipKey = async (ip) => 'rl:ip:' + (await sha256Hex(ip || 'unknown')).slice(0, 24);

function kv(env) {
  if (!env.MB_KV) throw new HttpError(500, 'kv_missing', 'إعداد الخادم ناقص (MB_KV)');
  return env.MB_KV;
}
async function readRec(env, key) {
  try { return JSON.parse((await kv(env).get(key)) || 'null'); } catch { return null; }
}

export async function checkAllowed(env, ip) {
  const now = Date.now();
  const rec = await readRec(env, await ipKey(ip));
  if (rec && rec.until && rec.until > now) return { allowed: false, retry: Math.ceil((rec.until - now) / 1000), scope: 'ip' };
  const g = await readRec(env, 'rl:global');
  if (g && g.until && g.until > now) return { allowed: false, retry: Math.ceil((g.until - now) / 1000), scope: 'global' };
  return { allowed: true };
}

export async function recordFailure(env, ip) {
  const now = Date.now();
  const key = await ipKey(ip);
  const rec = (await readRec(env, key)) || { n: 0, until: 0 };
  rec.n = (rec.n || 0) + 1;
  if (rec.n >= MAX_FAILS) { rec.until = now + LOCK_SECONDS * 1000; rec.n = 0; }
  await kv(env).put(key, JSON.stringify(rec), { expirationTtl: LOCK_SECONDS + 60 });

  const g = (await readRec(env, 'rl:global')) || { n: 0, window: now, until: 0 };
  if (now - (g.window || 0) > 60 * 60 * 1000) { g.n = 0; g.window = now; }
  g.n = (g.n || 0) + 1;
  if (g.n >= GLOBAL_MAX) { g.until = now + GLOBAL_LOCK * 1000; g.n = 0; }
  await kv(env).put('rl:global', JSON.stringify(g), { expirationTtl: 60 * 60 });
}

export async function clearFailures(env, ip) {
  await kv(env).delete(await ipKey(ip));
}

/* تأخير ثابت عند الفشل: بيوحّد زمن الرد فمش بيبان الفرق بين كلمة غلط وكلمة صح */
export const failDelay = () => new Promise((r) => setTimeout(r, 450));
