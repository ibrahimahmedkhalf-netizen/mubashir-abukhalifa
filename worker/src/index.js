/* index.js — بوابة مباشر من أبوخليفة: الحارس الوحيد لكتابة لوحة الإدارة على GitHub.
   مفيش سر بيرجع في أي رد. مفيش سر بيتكتب في اللوج. */
import * as L from './lib.js';
import { createSession, readSession, requireSession, destroySession, assertCsrf, clearedCookie } from './session.js';
import { checkAllowed, recordFailure, clearFailures, failDelay } from './throttle.js';
import { readFile, writeFile } from './github.js';
import { isKvPath, readKvFile, writeKvFile } from './kv.js';
import { loginPageHtml, gateScript, htmlHeaders, NO_STORE } from './pages.js';

const VERSION = '1.0.0';
const ADMIN_PAGES = new Set(['admin.html', 'news-post.html', 'news-review.html']);
const DATA_MAX_BYTES = 512 * 1024;
const IMG_MAX_BYTES = 2.5 * 1024 * 1024;

const pagesBase = (env) => String(env.PAGES_BASE || 'https://ibrahimahmedkhalf-netizen.github.io/mubashir-abukhalifa').replace(/\/+$/, '');

function log(env, ev, extra) {
  const rec = { ev, t: new Date().toISOString(), ...(extra || {}) };
  console.log(JSON.stringify(rec));
}

function errorResponse(e) {
  if (e instanceof L.HttpError) {
    return L.jsonBody({ ok: false, error: e.code, message: e.message }, e.status);
  }
  console.log(JSON.stringify({ ev: 'unhandled', t: new Date().toISOString(), name: (e && e.name) || 'Error' }));
  return L.jsonBody({ ok: false, error: 'internal', message: 'خطأ غير متوقع' }, 500);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;
    try {
      if (p === '/' || p === '/admin') return L.redirect('/admin/');
      if (p === '/admin/' || p === '/admin/login') return await handleLoginPage(request, env);
      if (p === '/admin/_gate.js') {
        return new Response(gateScript(), {
          headers: { 'Content-Type': 'application/javascript; charset=utf-8', ...NO_STORE },
        });
      }
      if (p.startsWith('/admin/api/')) return await handleApi(request, env, url);
      if (p.startsWith('/admin/')) return await handleAdminPage(request, env, url);
      return L.jsonBody({ ok: false, error: 'not_found', message: 'مش موجود' }, 404);
    } catch (e) {
      return errorResponse(e);
    }
  },
};

/* ---------- صفحة الدخول ---------- */
async function handleLoginPage(request, env) {
  const s = await readSession(request, env);
  if (s) return L.redirect('/admin/admin.html');
  return new Response(loginPageHtml(pagesBase(env)), { headers: htmlHeaders() });
}

/* ---------- API ---------- */
async function handleApi(request, env, url) {
  const route = url.pathname.slice('/admin/api/'.length);
  const method = request.method.toUpperCase();

  if (route === 'health' && method === 'GET') {
    return L.jsonBody({ ok: true, service: 'mb-gate', version: VERSION });
  }
  if (route === 'login' && method === 'POST') return handleLogin(request, env);
  if (route === 'logout' && method === 'POST') return handleLogout(request, env);
  if (route === 'session' && method === 'GET') return handleSession(request, env);
  if (route === 'file' && method === 'GET') return handleRead(request, env, url);
  if (route === 'file' && method === 'PUT') return handleWrite(request, env);
  if (route === 'upload' && method === 'POST') return handleUpload(request, env);

  throw new L.HttpError(404, 'not_found', 'مسار غير معروف');
}

async function handleLogin(request, env) {
  L.assertSameOrigin(request);
  if (!L.parsePasswordHash(env.ADMIN_PASSWORD_HASH)) {
    throw new L.HttpError(500, 'config', 'إعداد الخادم ناقص (ADMIN_PASSWORD_HASH)');
  }
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const gate = await checkAllowed(env, ip);
  if (!gate.allowed) {
    log(env, 'login_throttled', { scope: gate.scope });
    return L.jsonBody(
      { ok: false, error: 'throttled', message: 'محاولات دخول كتير. استنى ' + Math.max(1, Math.ceil(gate.retry / 60)) + ' دقيقة وحاول تاني.', retry_after: gate.retry },
      429,
      { 'Retry-After': String(gate.retry) }
    );
  }
  const body = await L.readJsonBody(request, 4096);
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password || password.length > 200) {
    await recordFailure(env, ip);
    await failDelay();
    return L.jsonBody({ ok: false, error: 'bad_password', message: 'كلمة المرور غير صحيحة' }, 401);
  }
  const ok = await L.verifyPassword(password, env.ADMIN_PASSWORD_HASH);
  if (!ok) {
    await recordFailure(env, ip);
    await failDelay();
    log(env, 'login_fail', {});
    return L.jsonBody({ ok: false, error: 'bad_password', message: 'كلمة المرور غير صحيحة' }, 401);
  }
  await clearFailures(env, ip);
  const s = await createSession(env, request);
  log(env, 'login_ok', {});
  return L.jsonBody({ ok: true, csrf: s.csrf, expires_at: s.exp * 1000 }, 200, { 'Set-Cookie': s.setCookie });
}

async function handleLogout(request, env) {
  const s = await requireSession(request, env);
  L.assertSameOrigin(request);
  await assertCsrf(request, env, s);
  await destroySession(env, s.sid);
  log(env, 'logout', {});
  return L.jsonBody({ ok: true }, 200, { 'Set-Cookie': clearedCookie() });
}

async function handleSession(request, env) {
  const s = await readSession(request, env);
  if (!s) return L.jsonBody({ authenticated: false }, 401);
  return L.jsonBody({ authenticated: true, csrf: s.csrf, expires_at: s.exp * 1000 });
}

async function handleRead(request, env, url) {
  await requireSession(request, env);
  const path = L.assertSafePath(url.searchParams.get('path'), 'read');
  /* طابور الأخبار وسجل التغييرات في KV، أي ملف تاني زي ما هو في المستودع */
  const f = isKvPath(path) ? await readKvFile(env, path) : await readFile(env, path);
  if (!f) throw new L.HttpError(404, 'not_found', 'الملف مش موجود');
  return L.jsonBody({ ok: true, path, sha: f.sha, size: f.size, content: f.content });
}

async function handleWrite(request, env) {
  const s = await requireSession(request, env);
  L.assertSameOrigin(request);
  await assertCsrf(request, env, s);

  const body = await L.readJsonBody(request, 4 * 1024 * 1024);
  const path = L.assertSafePath(body.path, 'data');
  const content = String(body.content || '');
  if (!content) throw new L.HttpError(400, 'empty', 'مفيش محتوى');
  const bytes = L.bufFromB64(content);
  if (!bytes.length) throw new L.HttpError(400, 'empty', 'مفيش محتوى');
  if (bytes.length > DATA_MAX_BYTES) throw new L.HttpError(413, 'too_large', 'الملف أكبر من المسموح');

  let parsed;
  try { parsed = JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new L.HttpError(400, 'bad_json', 'المحتوى مش JSON صحيح — اتحفظش'); }
  if (parsed === null || typeof parsed !== 'object') throw new L.HttpError(400, 'bad_json', 'المحتوى مش JSON صحيح — اتحفظش');

  const kv = isKvPath(path);
  const cur = kv ? await readKvFile(env, path) : await readFile(env, path);
  const sentSha = body.sha ? String(body.sha) : '';
  if (cur) {
    if (!sentSha) {
      return L.jsonBody({ ok: false, error: 'sha_required', message: 'الملف موجود — لازم تحمّله الأول', sha: cur.sha }, 409);
    }
    if (sentSha !== cur.sha) {
      return L.jsonBody({ ok: false, error: 'sha_conflict', message: 'الملف اتغير من حد تاني — حمّل النسخة الجديدة', sha: cur.sha, content: cur.content }, 409);
    }
  } else if (sentSha) {
    return L.jsonBody({ ok: false, error: 'sha_conflict', message: 'الملف مش موجود بالنسخة اللي معاك', sha: null }, 409);
  }

  const msg = String(body.message || 'admin: تحديث ' + path).slice(0, 200);
  const out = kv
    ? await writeKvFile(env, { path, content, snapshotSha: cur ? cur.sha : '' })
    : await writeFile(env, { path, content, message: msg, sha: cur ? cur.sha : undefined });
  log(env, 'write_ok', { path, size: bytes.length, store: kv ? 'kv' : 'github' });
  return L.jsonBody({ ok: true, path, sha: out.sha, commit: out.commit, content: { sha: out.sha } });
}

async function handleUpload(request, env) {
  const s = await requireSession(request, env);
  L.assertSameOrigin(request);
  await assertCsrf(request, env, s);

  const body = await L.readJsonBody(request, 5 * 1024 * 1024);
  const path = L.assertSafePath(body.path, 'image');
  const content = String(body.content || '');
  if (!content) throw new L.HttpError(400, 'empty', 'مفيش صورة');
  const bytes = L.bufFromB64(content);
  if (!bytes.length) throw new L.HttpError(400, 'empty', 'مفيش صورة');
  if (bytes.length > IMG_MAX_BYTES) throw new L.HttpError(413, 'too_large', 'الصورة أكبر من 2.5 ميجا');
  L.assertImageBytes(path, bytes);

  const cur = await readFile(env, path);
  const sentSha = body.sha ? String(body.sha) : '';
  if (cur && sentSha !== cur.sha) {
    return L.jsonBody({ ok: false, error: 'exists', message: 'فيه ملف بنفس الاسم — غيّر الاسم', sha: cur.sha }, 409);
  }

  const msg = String(body.message || 'admin: صورة ' + path).slice(0, 200);
  const out = await writeFile(env, { path, content, message: msg, sha: cur ? cur.sha : undefined });
  log(env, 'upload_ok', { path, size: bytes.length });
  return L.jsonBody({ ok: true, path, sha: out.sha, url: pagesBase(env) + '/' + path, content: { sha: out.sha } });
}

/* ---------- صفحات الإدارة: كلها بتعدي من هنا ---------- */
async function handleAdminPage(request, env, url) {
  const rest = url.pathname.slice('/admin/'.length);
  const isAdminPage = ADMIN_PAGES.has(rest);
  const isAsset = rest.startsWith('assets/');
  if (!isAdminPage && !isAsset) {
    return L.redirect(pagesBase(env) + '/' + rest + url.search);
  }
  const s = await readSession(request, env);
  if (!s) return L.redirect('/admin/');

  let upstream;
  try {
    upstream = await fetch(pagesBase(env) + '/' + rest + url.search, {
      headers: { 'User-Agent': 'mubashir-gate/1.0' },
    });
  } catch {
    return new Response('تعذر تحميل الصفحة من الموقع', { status: 502, headers: htmlHeaders('text/plain; charset=utf-8') });
  }
  if (!upstream.ok) {
    return new Response('الصفحة مش موجودة على الموقع (' + upstream.status + ')', { status: 502, headers: htmlHeaders('text/plain; charset=utf-8') });
  }
  const ct = upstream.headers.get('Content-Type') || (isAdminPage ? 'text/html; charset=utf-8' : 'application/octet-stream');

  if (ct.indexOf('text/html') >= 0) {
    let html = await upstream.text();
    /* بنحقن سكربت البوابة في أول <head> عشان يشتغل قبل أي سكربت في الصفحة */
    if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (m) => m + '<script src="/admin/_gate.js"></script>');
    else html = '<script src="/admin/_gate.js"></script>' + html;
    return new Response(html, { headers: htmlHeaders('text/html; charset=utf-8') });
  }
  return new Response(upstream.body, { headers: { 'Content-Type': ct, ...NO_STORE } });
}
