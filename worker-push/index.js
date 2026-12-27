/* mb-push — وركر إشعارات الويبه لمباشر من أبوخليفة (Cloudflare Workers + KV، خطة مجانية).
   - POST /subscribe   {sub}                → يخزّن اشتراك المتصفح
   - POST /unsubscribe {endpoint}           → يشيل الاشتراك
   - POST /send        {title,body,url}     → يحفظ آخر رسالة + يجهّز طابور إرسال (محتاج توكن)
   - GET  /latest                           → آخر رسالة (الـSW بيقراها وقت الإشعار)
   - GET  /health                           → {ok:true}
   - cron كل دقيقة: يبعت لـ٤٥ مشترك في الدورة (حد الـsubrequests في الخطة المجانية = 50).
   البوش بيتبعت فاضي (بدون payload) عشان ما نحتاجش تشفير؛ النص بييجي من /latest. */
const SITE = 'https://ibrahimahmedkhalf-netizen.github.io';
const ALLOW = [SITE, 'http://localhost:8101', 'http://127.0.0.1:8101'];
const CHUNK = 45;

function b64url(buf) {
  let s = '';
  const b = new Uint8Array(buf);
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function originOf(req) {
  const o = req.headers.get('Origin') || '';
  return ALLOW.indexOf(o) >= 0 ? o : SITE;
}
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': origin || SITE,
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Cache-Control': 'no-store'
    }
  });
}
async function keyFor(endpoint) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return 's:' + b64url(h).slice(0, 32);
}

async function vapidAuth(endpoint, env) {
  const aud = new URL(endpoint).origin;
  const now = Math.floor(Date.now() / 1000);
  const enc = (o) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned = enc({ typ: 'JWT', alg: 'ES256' }) + '.' +
    enc({ aud: aud, exp: now + 12 * 3600, sub: env.VAPID_SUBJECT || 'mailto:ibrahim.ahmed.khalf@gmail.com' });
  const key = await crypto.subtle.importKey(
    'jwk', JSON.parse(env.VAPID_PRIVATE_JWK),
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(unsigned));
  return 'vapid t=' + unsigned + '.' + b64url(sig) + ', k=' + env.VAPID_PUBLIC_KEY;
}

async function pushOne(sub, env) {
  const auth = await vapidAuth(sub.endpoint, env);
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: { Authorization: auth, TTL: '86400', Urgency: 'normal' }
  });
  return r.status;
}

async function drain(env) {
  const list = await env.MB_PUSH.list({ prefix: 'q:', limit: 1 });
  if (!list.keys.length) return { sent: 0, done: true };
  const k = list.keys[0].name;
  const ids = JSON.parse((await env.MB_PUSH.get(k)) || '[]');
  let sent = 0, dropped = 0;
  for (const id of ids) {
    const raw = await env.MB_PUSH.get('s:' + id);
    if (!raw) continue;
    const sub = JSON.parse(raw);
    try {
      const st = await pushOne(sub, env);
      if (st === 404 || st === 410) { await env.MB_PUSH.delete('s:' + id); dropped++; }
      else sent++;
    } catch (e) { /* شبكة: نسيب الاشتراك */ }
  }
  await env.MB_PUSH.delete(k);
  return { sent: sent, dropped: dropped, done: false };
}

export default {
  async fetch(req, env) {
    const origin = originOf(req);
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return json({ ok: true }, 204, origin);

    if (url.pathname === '/health') return json({ ok: true, now: Date.now() }, 200, origin);

    if (url.pathname === '/latest') {
      const v = await env.MB_PUSH.get('latest');
      return json(v ? JSON.parse(v) : { title: 'مباشر من أبوخليفة', body: 'في جديد على المنصة', url: './' }, 200, origin);
    }

    if (url.pathname === '/subscribe' && req.method === 'POST') {
      const body = await req.json().catch(() => null);
      const sub = body && body.sub;
      if (!sub || !sub.endpoint) return json({ ok: false, error: 'no endpoint' }, 400, origin);
      const id = await keyFor(sub.endpoint);
      await env.MB_PUSH.put(id, JSON.stringify({ endpoint: sub.endpoint, keys: sub.keys || {}, ts: Date.now() }));
      return json({ ok: true }, 200, origin);
    }

    if (url.pathname === '/unsubscribe' && req.method === 'POST') {
      const body = await req.json().catch(() => null);
      if (!body || !body.endpoint) return json({ ok: false }, 400, origin);
      await env.MB_PUSH.delete(await keyFor(body.endpoint));
      return json({ ok: true }, 200, origin);
    }

    if (url.pathname === '/send' && req.method === 'POST') {
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      if (!env.ADMIN_TOKEN || tok !== env.ADMIN_TOKEN) return json({ ok: false, error: 'auth' }, 401, origin);
      const body = await req.json().catch(() => null) || {};
      const msg = {
        title: body.title || 'مباشر من أبوخليفة',
        body: body.body || 'في جديد على المنصة',
        url: body.url || './',
        ts: Date.now()
      };
      await env.MB_PUSH.put('latest', JSON.stringify(msg));
      const all = [];
      let cursor;
      do {
        const page = await env.MB_PUSH.list({ prefix: 's:', cursor: cursor, limit: 1000 });
        for (const k of page.keys) all.push(k.name.slice(2));
        cursor = page.list_complete ? null : page.cursor;
      } while (cursor);
      let chunks = 0;
      for (let i = 0; i < all.length; i += CHUNK) {
        await env.MB_PUSH.put('q:' + String(Date.now()) + ':' + String(i / CHUNK).padStart(4, '0'),
          JSON.stringify(all.slice(i, i + CHUNK)));
        chunks++;
      }
      return json({ ok: true, subs: all.length, chunks: chunks }, 200, origin);
    }

    return json({ ok: false, error: 'not found' }, 404, origin);
  },

  async scheduled(evt, env, ctx) {
    ctx.waitUntil(drain(env));
  }
};
