/* lib.js — أدوات مشفرة/مساعدات عامة لبوابة مباشر من أبوخليفة. مفيش أي سر بيتطبع أو بيترجع. */
export const enc = new TextEncoder();

/* ---------- base64 / base64url ---------- */
export function b64FromBuf(buf) {
  const b = new Uint8Array(buf);
  let s = '';
  const CH = 0x8000;
  for (let i = 0; i < b.length; i += CH) s += String.fromCharCode.apply(null, b.subarray(i, i + CH));
  return btoa(s);
}
export function bufFromB64(b64) {
  let bin;
  try { bin = atob(String(b64).replace(/\s/g, '')); }
  catch { throw new HttpError(400, 'bad_base64', 'المحتوى مش بصيغة صحيحة'); }
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export function b64urlFromBuf(buf) {
  return b64FromBuf(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function bufFromB64url(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  return bufFromB64(s + pad);
}
export const b64FromUtf8 = (str) => b64FromBuf(enc.encode(str));
export const utf8FromB64 = (b64) => new TextDecoder().decode(bufFromB64(b64));

/* ---------- HMAC / hash ---------- */
export async function hmacB64url(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return b64urlFromBuf(sig);
}
export async function sha256Hex(str) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(String(str)));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
/* مقارنة بوقت ثابت (بتقارن كل البايتات مهما كان الفرق) */
export function timingSafeEqual(a, b) {
  const x = enc.encode(String(a == null ? '' : a));
  const y = enc.encode(String(b == null ? '' : b));
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

/* ---------- كلمة المرور: PBKDF2-SHA256 ----------
   الصيغة المخزنة: pbkdf2$sha256$<iterations>$<saltB64>$<hashB64>
   عدد التكرارات مكتوب جوه الصيغة، فلو حبينا نزوّده بعدين مش محتاجين نغيّر الكود. */
export async function pbkdf2B64(password, saltB64, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: bufFromB64(saltB64), iterations, hash: 'SHA-256' }, key, 256);
  return b64FromBuf(bits);
}
export function parsePasswordHash(stored) {
  const p = String(stored || '').split('$');
  if (p.length !== 5 || p[0] !== 'pbkdf2' || p[1] !== 'sha256') return null;
  const iterations = parseInt(p[2], 10);
  if (!iterations || iterations < 1000 || iterations > 1000000) return null;
  return { iterations, saltB64: p[3], hashB64: p[4] };
}
export async function verifyPassword(password, stored) {
  const p = parsePasswordHash(stored);
  if (!p) return false;
  const got = await pbkdf2B64(password, p.saltB64, p.iterations);
  return timingSafeEqual(got, p.hashB64);
}
export function randomToken(nBytes = 32) {
  const b = new Uint8Array(nBytes);
  crypto.getRandomValues(b);
  return b64urlFromBuf(b);
}

/* ---------- cookies ---------- */
export function getCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

/* ---------- HTTP ---------- */
export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function jsonBody(obj, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...extraHeaders,
    },
  });
}
export const redirect = (to, status = 302) => new Response(null, { status, headers: { Location: to, 'Cache-Control': 'no-store' } });

export function originOf(request) {
  try { return new URL(request.url).origin; } catch { return ''; }
}
/* كل طلب بيغيّر حاجة لازم يجي من نفس أصل البوابة (دفاع CSRF إضافي فوق الكوكي والتوكن) */
export function assertSameOrigin(request) {
  const o = request.headers.get('Origin');
  if (o && o !== originOf(request)) throw new HttpError(403, 'bad_origin', 'طلب من أصل غير مسموح');
  const s = request.headers.get('Sec-Fetch-Site');
  if (s && s !== 'same-origin' && s !== 'none') throw new HttpError(403, 'bad_origin', 'طلب من أصل غير مسموح');
}

export async function readJsonBody(request, maxBytes = 4 * 1024 * 1024) {
  const ct = request.headers.get('Content-Type') || '';
  if (!/^application\/json\b/i.test(ct)) throw new HttpError(415, 'bad_content_type', 'لازم JSON');
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, 'too_large', 'الطلب أكبر من المسموح');
  try { return JSON.parse(text); } catch { throw new HttpError(400, 'bad_json', 'صيغة الطلب غير صحيحة'); }
}

/* ---------- سياسة المسارات ---------- */
const DATA_RE = /^data\/[a-z0-9][a-z0-9_\-]*\.json$/;
const IMG_RE = /^assets\/(img|uploads|thumbs)\/[A-Za-z0-9][A-Za-z0-9._\/-]*\.(jpg|jpeg|png|webp)$/;

export function assertSafePath(path, kind) {
  const p = String(path || '');
  if (!p || p.length > 200) throw new HttpError(400, 'bad_path', 'مسار غير صالح');
  if (p.includes('..') || p.startsWith('/') || p.includes('//') || p.includes('\\')) throw new HttpError(400, 'bad_path', 'مسار غير صالح');
  if (kind === 'data') {
    if (!DATA_RE.test(p)) throw new HttpError(400, 'bad_path', 'الكتابة مسموحة على ملفات data/*.json بس');
    return p;
  }
  if (kind === 'image') {
    if (!IMG_RE.test(p)) throw new HttpError(400, 'bad_path', 'مسار الصورة غير مسموح');
    return p;
  }
  if (kind === 'read') {
    if (DATA_RE.test(p) || IMG_RE.test(p)) return p;
    throw new HttpError(400, 'bad_path', 'مسار غير مسموح');
  }
  throw new HttpError(400, 'bad_path', 'مسار غير مسموح');
}

const MAGIC = {
  jpg: [[0xff, 0xd8, 0xff]],
  jpeg: [[0xff, 0xd8, 0xff]],
  png: [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  webp: [[0x52, 0x49, 0x46, 0x46]],
};
export function assertImageBytes(path, bytes) {
  const ext = path.split('.').pop().toLowerCase();
  const sigs = MAGIC[ext];
  if (!sigs) throw new HttpError(400, 'bad_image', 'نوع الصورة غير مدعوم');
  const ok = sigs.some((sig) => sig.every((v, i) => bytes[i] === v));
  if (!ok) throw new HttpError(400, 'bad_image', 'الملف مش صورة ' + ext + ' حقيقية');
  if (ext === 'webp') {
    const tag = String.fromCharCode(...bytes.slice(8, 12));
    if (tag !== 'WEBP') throw new HttpError(400, 'bad_image', 'الملف مش صورة webp حقيقية');
  }
  return true;
}
