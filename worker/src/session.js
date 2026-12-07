/* session.js — جلسة موقّعة بكوكي HttpOnly + سجل في KV عشان الخروج يلغيها فعلاً. */
import { hmacB64url, timingSafeEqual, randomToken, sha256Hex, getCookie, HttpError } from './lib.js';

export const COOKIE = 'mb_sid';
export const SESSION_TTL = 12 * 60 * 60;   /* أقصى عمر للجلسة: 12 ساعة */
export const IDLE_TTL = 90 * 60;           /* لو مفيش نشاط 90 دقيقة: الجلسة تخلص */
const SEEN_REFRESH = 10 * 60;              /* تحديث وقت آخر نشاط كل 10 دقايق بالكتير */
const PREFIX = 'sess:';

function kv(env) {
  if (!env.MB_KV) throw new HttpError(500, 'kv_missing', 'إعداد الخادم ناقص (MB_KV)');
  return env.MB_KV;
}
function secret(env) {
  if (!env.SESSION_SECRET || String(env.SESSION_SECRET).length < 32) throw new HttpError(500, 'secret_missing', 'إعداد الخادم ناقص (SESSION_SECRET)');
  return env.SESSION_SECRET;
}

export async function csrfFor(env, sid) {
  return hmacB64url(secret(env), 'csrf|v1|' + sid);
}

function cookieString(value, maxAge) {
  const parts = [
    `${COOKIE}=${value}`,
    'Path=/',
    'HttpOnly',
    'Secure',
    'SameSite=Strict',
    `Max-Age=${maxAge}`,
  ];
  return parts.join('; ');
}
export const clearedCookie = () => cookieString('', 0);

export async function createSession(env, request) {
  const sid = randomToken(24);
  const now = Math.floor(Date.now() / 1000);
  const exp = now + SESSION_TTL;
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const ua = request.headers.get('User-Agent') || '';
  const rec = {
    iat: now,
    exp,
    seen: now,
    ip: (await sha256Hex(ip)).slice(0, 16),
    ua: (await sha256Hex(ua)).slice(0, 16),
  };
  await kv(env).put(PREFIX + sid, JSON.stringify(rec), { expirationTtl: SESSION_TTL });
  const sig = await hmacB64url(secret(env), `v1|${sid}|${exp}`);
  return {
    sid,
    exp,
    csrf: await csrfFor(env, sid),
    setCookie: cookieString(`${sid}.${exp}.${sig}`, SESSION_TTL),
  };
}

/* بيرجّع { sid, exp, csrf, record } أو null. أي خلل = null (يعني 401 عند المستدعي). */
export async function readSession(request, env) {
  const raw = getCookie(request, COOKIE);
  if (!raw) return null;
  const parts = String(raw).split('.');
  if (parts.length !== 3) return null;
  const [sid, expStr, sig] = parts;
  const exp = parseInt(expStr, 10);
  const now = Math.floor(Date.now() / 1000);
  if (!sid || !exp || exp < now) return null;
  const want = await hmacB64url(secret(env), `v1|${sid}|${exp}`);
  if (!timingSafeEqual(sig, want)) return null;
  const stored = await kv(env).get(PREFIX + sid);
  if (!stored) return null;                       /* اتلغت (خروج) أو انتهت */
  let rec;
  try { rec = JSON.parse(stored); } catch { return null; }
  if (rec.exp && rec.exp < now) { await kv(env).delete(PREFIX + sid); return null; }
  if (rec.seen && now - rec.seen > IDLE_TTL) { await kv(env).delete(PREFIX + sid); return null; }
  if (now - (rec.seen || 0) > SEEN_REFRESH) {
    rec.seen = now;
    await kv(env).put(PREFIX + sid, JSON.stringify(rec), { expirationTtl: Math.max(60, rec.exp - now) });
  }
  return { sid, exp, csrf: await csrfFor(env, sid), record: rec };
}

export async function destroySession(env, sid) {
  await kv(env).delete(PREFIX + sid);
}

/* كل تعديل لازم توكن CSRF بتاع نفس الجلسة */
export async function assertCsrf(request, env, session) {
  const sent = request.headers.get('X-MB-CSRF') || '';
  if (!sent) throw new HttpError(403, 'csrf_missing', 'توكن الحماية ناقص');
  const want = await csrfFor(env, session.sid);
  if (!timingSafeEqual(sent, want)) throw new HttpError(403, 'csrf_bad', 'توكن الحماية غير صحيح');
}

export async function requireSession(request, env) {
  const s = await readSession(request, env);
  if (!s) throw new HttpError(401, 'no_session', 'الجلسة انتهت أو مش موجودة');
  return s;
}
