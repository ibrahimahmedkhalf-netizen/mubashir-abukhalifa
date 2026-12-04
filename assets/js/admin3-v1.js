/* admin.js — لوحة الأدمن: القراءة والكتابة على GitHub Contents API مباشرة. بدون قاعدة بيانات. */
(function () {
  'use strict';

  const LS_REPO = 'mb3_repo', LS_TOKEN = 'mb3_token';
  const DATA_PATH = 'data/data.json';
  const $ = (id) => document.getElementById(id);

  let repo = localStorage.getItem(LS_REPO) || '';
  let token = localStorage.getItem(LS_TOKEN) || '';
  let data = null;
  let dataSha = null;

  if (repo) $('repo').value = repo;
  $('token').value = token;

  /* ---------- GitHub API ---------- */
  function errText(e){ return (e && e.name ? e.name : 'Error') + ': ' + (e && e.message ? e.message : String(e)); }
  function xhrReq(method, url, headers, body) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open(method, url, true);
      Object.keys(headers || {}).forEach(function (k) { x.setRequestHeader(k, headers[k]); });
      x.onload = function () { resolve({ status: x.status, text: x.responseText }); };
      x.onerror = function () { reject(new Error('XHR network error (status ' + x.status + ')')); };
      x.ontimeout = function () { reject(new Error('XHR timeout')); };
      x.timeout = 20000;
      x.send(body || null);
    });
  }
  async function fetchReq(method, url, headers, body) {
    var init = { method: method, mode: 'cors', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' };
    if (headers && Object.keys(headers).length) init.headers = headers;
    if (body) init.body = body;
    var r = await fetch(url, init);
    return { status: r.status, text: await r.text() };
  }
  async function gh(path, opts) {
    const method = (opts && opts.method) || 'GET';
    const url = 'https://api.github.com/repos/' + repo + '/' + path;
    const body = opts && opts.body ? JSON.stringify(opts.body) : null;
    const attempts = [];
    const b64 = (s) => btoa(s);
    const variants = [
      ['fetch+Bearer', fetchReq, { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' }],
      ['fetch+token', fetchReq, { Authorization: 'token ' + token }],
      ['fetch+Basic(b64)', fetchReq, { Authorization: 'Basic ' + b64('x-access-token:' + token) }],
      ['xhr+Bearer', xhrReq, { Authorization: 'Bearer ' + token }],
      ['xhr+Basic(b64)', xhrReq, { Authorization: 'Basic ' + b64('x-access-token:' + token) }],
      ['xhr+token', xhrReq, { Authorization: 'token ' + token }]
    ];
    let res = null;
    for (const v of variants) {
      const h = Object.assign({}, v[2]);
      if (body) h['Content-Type'] = 'application/json';
      try { res = await v[1](method, url, h, body); break; }
      catch (e) { attempts.push(v[0] + ' => ' + errText(e)); }
    }
    if (!res) throw new Error('تعذر الاتصال بـ GitHub. تفاصيل تقنية: ' + attempts.join(' | '));
    let json = {}; try { json = JSON.parse(res.text); } catch (e) {}
    if (res.status === 401) throw new Error('HTTP 401: الرمز غير صحيح أو منتهي (طوله ' + token.length + ' حرف). ' + (json.message || ''));
    if (res.status === 404) throw new Error('HTTP 404: المستودع غير صحيح أو الرمز مالوش صلاحية عليه. لازم يكون على مستودع ' + repo + ' وصلاحية Contents: Read and write.');
    if (res.status === 403) throw new Error('HTTP 403: ' + (json.message || 'صلاحية غير كافية'));
    if (res.status < 200 || res.status >= 300) throw new Error('HTTP ' + res.status + ': ' + (json.message || ''));
    return json;
  }


  function tokenInfo(rawFull) {
    const t = rawFull.replace(/[^A-Za-z0-9_]/g, '');
    const cleaned = rawFull.trim();
    let type = 'other';
    if (/^github_pat_/.test(t)) type = 'github_pat_ (fine-grained)';
    else if (/^ghp_/.test(t)) type = 'ghp_ (classic)';
    else if (/^gho_/.test(t)) type = 'gho_';
    else if (/^(AQ\.|AIza)/.test(cleaned)) type = 'Gemini key (not GitHub)';
    const bad = [];
    for (let i = 0; i < rawFull.length; i++) {
      const c = rawFull.charCodeAt(i);
      if (!/[A-Za-z0-9_]/.test(rawFull[i])) bad.push('pos ' + i + ' U+' + c.toString(16).toUpperCase().padStart(4, '0'));
    }
    const dup = t.length > 0 && t.length % 2 === 0 && t.slice(0, t.length / 2) === t.slice(t.length / 2);
    return 'الطول الأصلي: ' + rawFull.length + ' | بعد التنظيف: ' + t.length + '\nالنوع: ' + type +
      '\nأحرف غريبة/مخفية: ' + (bad.length ? bad.length + ' (' + bad.slice(0, 8).join(', ') + ')' : 'لا يوجد') +
      (dup ? '\nتنبيه: الرمز يبدو ملصوق مرتين' : '') +
      '\n(المتوقع: github_pat_ طوله حوالي 93، ghp_ طوله 40)';
  }
  $('token').addEventListener('input', function () { $('token-info').textContent = tokenInfo($('token').value); });

  /* ---------- اختبار الاتصال (من غير رمز) ---------- */
  $('test-btn').addEventListener('click', async () => {
    const out = $('test-out');
    out.textContent = 'جاري الاختبار...';
    const lines = [];
    const rp = $('repo').value.trim() || 'ibrahimahmedkhalf-netizen/mubashir-abukhalifa';
    const tests = [
      ['1) fetch بسيط إلى api.github.com/zen', () => fetchReq('GET', 'https://api.github.com/zen')],
      ['2) fetch إلى المستودع (بدون رمز)', () => fetchReq('GET', 'https://api.github.com/repos/' + rp)],
      ['3) fetch مع هيدر Accept', () => fetchReq('GET', 'https://api.github.com/zen', { Accept: 'application/vnd.github+json' })],
      ['4) fetch مع هيدر Authorization وهمي', () => fetchReq('GET', 'https://api.github.com/zen', { Authorization: 'Bearer test' })],
      ['5) XHR بسيط', () => xhrReq('GET', 'https://api.github.com/zen')],
      ['6) fetch إلى raw.githubusercontent.com', () => fetchReq('GET', 'https://raw.githubusercontent.com/' + rp + '/main/README.md')],
      ['7) fetch مع رمز وهمي بنفس شكل github_pat_', () => fetchReq('GET', 'https://api.github.com/zen', { Authorization: 'Bearer ' + 'github_pat_' + 'A'.repeat(22) + '_' + 'B'.repeat(59) })],
      ['8) fetch مع رمز وهمي بنفس الشكل (Basic)', () => fetchReq('GET', 'https://api.github.com/zen', { Authorization: 'Basic ' + btoa('x-access-token:' + 'github_pat_' + 'A'.repeat(22) + '_' + 'B'.repeat(59)) })],
      ['9) fetch مع رمز وهمي بنفس شكل ghp_', () => fetchReq('GET', 'https://api.github.com/zen', { Authorization: 'token ghp_' + 'C'.repeat(36) })]
    ];
    for (const t of tests) {
      try { const r = await t[1](); lines.push(t[0] + ' → HTTP ' + r.status + (r.status < 500 ? ' ✔' : '')); }
      catch (e) { lines.push(t[0] + ' → فشل: ' + errText(e)); }
      out.textContent = lines.join('\n');
    }
    lines.push('المتصفح: ' + navigator.userAgent);
    out.textContent = lines.join('\n');
  });

  function b64encodeUnicode(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }
  function b64decodeUnicode(b64) {
    return decodeURIComponent(escape(atob(b64.replace(/\n/g, ''))));
  }

  async function commitFile(path, base64Content, message) {
    let sha;
    try {
      const cur = await gh('contents/' + path);
      sha = cur.sha;
    } catch (e) { sha = undefined; /* ملف جديد */ }
    const body = { message: message, content: base64Content };
    if (sha) body.sha = sha;
    return gh('contents/' + path, { method: 'PUT', body: body });
  }

  /* ---------- الدخول ---------- */
  $('login-btn').addEventListener('click', async () => {
    repo = $('repo').value.trim();
    const rawFull = $('token').value;
    token = rawFull.replace(/[^A-Za-z0-9_]/g, '');
    const raw = rawFull.trim();
    const st = $('login-status');
    const info = tokenInfo(rawFull);
    $('token-info').textContent = info;
    if (/^(AQ\.|AIza)/.test(raw)) { st.textContent = 'ده مفتاح Gemini مش رمز GitHub. رمز GitHub بيبدأ بـ github_pat_ أو ghp_ أو gho_.'; st.className = 'status err'; return; }
    if (!/^(github_pat_|ghp_|gho_|ghu_|ghs_)/.test(token)) { st.textContent = 'الرمز شكله مش رمز GitHub (لازم يبدأ بـ github_pat_ أو ghp_ أو gho_). الطول اللي وصلنا: ' + token.length; st.className = 'status err'; return; }
    repo = repo.replace(/\s+/g, '');
    if (!repo || !token) { st.textContent = 'اكتب المستودع والرمز.'; st.className = 'status err'; return; }
    st.textContent = 'جاري التحقق...'; st.className = 'status';
    try {
      await gh('');
      const file = await gh('contents/' + DATA_PATH);
      data = JSON.parse(b64decodeUnicode(file.content));
      dataSha = file.sha;
      localStorage.setItem(LS_REPO, repo);
      localStorage.setItem(LS_TOKEN, token);
      $('login-card').classList.add('hidden');
      $('panel').classList.remove('hidden');
      fillSettings();
      renderPostList();
    } catch (e) {
      st.textContent = 'فشل الدخول: ' + e.message;
      st.className = 'status err';
    }
  });

  /* ---------- الإعدادات ---------- */
  function fillSettings() {
    const s = data.settings || {};
    $('s-title').value = s.title || '';
    $('s-tagline').value = s.tagline || '';
    $('s-about').value = s.about || '';
    $('s-phone1').value = s.phone1 || '';
    $('s-phone2').value = s.phone2 || '';
    $('s-email').value = s.email || '';
  }
  function collectSettings() {
    data.settings = {
      title: $('s-title').value.trim(),
      tagline: $('s-tagline').value.trim(),
      about: $('s-about').value.trim(),
      phone1: $('s-phone1').value.trim(),
      phone2: $('s-phone2').value.trim(),
      email: $('s-email').value.trim()
    };
  }

  /* ---------- المنشورات ---------- */
  function renderPostList() {
    const list = $('post-list');
    const posts = data.posts || [];
    if (!posts.length) { list.innerHTML = '<p class="muted">مفيش منشورات لسه.</p>'; return; }
    list.innerHTML = '';
    posts.forEach((p, i) => {
      const row = document.createElement('div');
      row.className = 'admin-post';
      const title = document.createElement('span');
      title.textContent = (p.date ? p.date + ' — ' : '') + p.title;
      const ops = document.createElement('span');
      ops.className = 'ops';
      const edit = document.createElement('button');
      edit.className = 'btn gray'; edit.textContent = 'تعديل';
      edit.addEventListener('click', () => {
        $('p-id').value = String(i);
        $('p-title').value = p.title || '';
        $('p-body').value = p.body || '';
        $('p-date').value = p.date || '';
        $('cancel-edit').classList.remove('hidden');
      });
      const del = document.createElement('button');
      del.className = 'btn red'; del.textContent = 'مسح';
      del.addEventListener('click', () => {
        if (!confirm('تمسح المنشور ده؟')) return;
        data.posts.splice(i, 1);
        renderPostList();
      });
      ops.appendChild(edit); ops.appendChild(del);
      row.appendChild(title); row.appendChild(ops);
      list.appendChild(row);
    });
  }

  $('cancel-edit').addEventListener('click', () => {
    $('p-id').value = ''; $('p-title').value = ''; $('p-body').value = ''; $('p-date').value = ''; $('p-image').value = '';
    $('cancel-edit').classList.add('hidden');
  });

  $('add-post').addEventListener('click', async () => {
    const title = $('p-title').value.trim();
    const body = $('p-body').value.trim();
    if (!title || !body) { alert('اكتب العنوان والنص.'); return; }
    const post = {
      id: $('p-id').value ? (data.posts[+$('p-id').value].id || String(Date.now())) : String(Date.now()),
      title: title,
      body: body,
      date: $('p-date').value || new Date().toISOString().slice(0, 10),
      image: $('p-id').value ? (data.posts[+$('p-id').value].image || '') : ''
    };
    const imgFile = $('p-image').files[0];
    if (imgFile) {
      if (imgFile.size > 900 * 1024) { alert('الصورة كبيرة. خليها أقل من 900KB.'); return; }
      const b64 = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result).split(',')[1]);
        r.onerror = rej;
        r.readAsDataURL(imgFile);
      });
      const ext = (imgFile.name.split('.').pop() || 'jpg').toLowerCase();
      const path = 'assets/uploads/' + post.id + '.' + ext;
      await commitFile(path, b64, 'admin: صورة منشور ' + post.title);
      post.image = path;
    }
    if ($('p-id').value) data.posts[+$('p-id').value] = post;
    else (data.posts = data.posts || []).push(post);
    $('cancel-edit').click();
    renderPostList();
  });

  /* ---------- الحفظ ---------- */
  $('save-all').addEventListener('click', async () => {
    const st = $('save-status');
    st.textContent = 'جاري الحفظ...'; st.className = 'status';
    try {
      collectSettings();
      const content = b64encodeUnicode(JSON.stringify(data, null, 2));
      const res = await commitFile(DATA_PATH, content, 'admin: تحديث بيانات التطبيق');
      dataSha = res.content && res.content.sha;
      st.textContent = 'اتحفظ بنجاح. التعديلات هتظهر على الموقع خلال دقيقة.';
      st.className = 'status ok';
    } catch (e) {
      st.textContent = 'فشل الحفظ: ' + e.message;
      st.className = 'status err';
    }
  });
})();
