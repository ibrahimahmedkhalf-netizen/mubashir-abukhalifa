/* admin.js — لوحة الأدمن: القراءة والكتابة على GitHub Contents API مباشرة. بدون قاعدة بيانات. */
(function () {
  'use strict';

  const LS_REPO = 'mb_repo', LS_TOKEN = 'mb_token';
  const DATA_PATH = 'data/data.json';
  const $ = (id) => document.getElementById(id);

  let repo = localStorage.getItem(LS_REPO) || '';
  let token = localStorage.getItem(LS_TOKEN) || '';
  let data = null;
  let dataSha = null;

  if (repo) $('repo').value = repo;
  $('token').value = token;

  /* ---------- GitHub API ---------- */
  async function gh(path, opts) {
    let res;
    const method = (opts && opts.method) || 'GET';
    const url = 'https://api.github.com/repos/' + repo + (path ? '/' + path : '');
    const hdr = (scheme) => { const h = { Authorization: scheme + ' ' + token, Accept: 'application/vnd.github+json' }; if (opts && opts.body) h['Content-Type'] = 'application/json'; return h; };
    const mk = (scheme) => { const i = { method: method, headers: hdr(scheme) }; if (opts && opts.body) i.body = JSON.stringify(opts.body); return i; };
    const where = ' [' + method + ' ' + (path || 'repo') + ']';
    try {
      res = await fetch(url, mk('Bearer'));
    } catch (netErr) {
      try {
        res = await fetch(url, mk('token'));
      } catch (netErr2) {
        throw new Error('[شبكة] الطلب ماوصلش لـ GitHub خالص (' + (netErr2 && netErr2.message || 'network') + ')' + where + '. اضغط "اختبار الاتصال" أو استخدم وضع النسخ.');
      }
    }
    const json = await res.json().catch(() => ({}));
    const m = json.message ? ' (GitHub: ' + json.message + ')' : '';
    if (res.status === 401) throw new Error('[401 الرمز] الرمز غير صحيح أو منتهي أو اتنسخ ناقص. طوله ' + token.length + ' حرف. اعمل رمز جديد وانسخه كامل' + m + where);
    if (res.status === 404) throw new Error('[404 مستودع/صلاحية] GitHub مش لاقي المستودع "' + repo + '" بالرمز ده. غالبا الرمز متعمل على حساب أو مستودع تاني، أو اسم المستودع غلط' + m + where);
    if (res.status === 403) throw new Error('[403 صلاحية] الرمز مالوش صلاحية Contents: Read and write، أو في حد أقصى للطلبات' + m + where);
    if (!res.ok) throw new Error('[' + res.status + '] ' + (json.message || 'GitHub error') + where);
    return json;
  }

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
    token = $('token').value.replace(/[^A-Za-z0-9_]/g, '');
    const raw = $('token').value.trim();
    if (/^(AQ\.|AIza)/.test(raw)) { const st0 = $('login-status'); st0.textContent = 'ده مفتاح Gemini مش رمز GitHub. رمز GitHub بيبدأ بـ github_pat_ أو ghp_ أو gho_.'; st0.className = 'status err'; return; }
    if (!/^(github_pat_|ghp_|gho_|ghu_|ghs_)/.test(token)) { const st1 = $('login-status'); st1.textContent = 'الرمز شكله مش رمز GitHub (لازم يبدأ بـ github_pat_ أو ghp_ أو gho_). الطول اللي وصلنا: ' + token.length; st1.className = 'status err'; return; }
    repo = repo.replace(/^https?:\/\/github\.com\//i, '').replace(/[^A-Za-z0-9_.\/-]/g, '').replace(/\.git$/, '').replace(/\/+$/, '');
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { repo = 'ibrahimahmedkhalf-netizen/mubashir-abukhalifa'; $('repo').value = repo; }
    const st = $('login-status');
    if (!repo || !token) { st.textContent = 'اكتب المستودع والرمز.'; st.className = 'status err'; return; }
    st.textContent = 'جاري التحقق...'; st.className = 'status';
    try {
      await gh('');
      st.textContent = 'المستودع تمام، بقرأ الملف...';
      const file = await gh('contents/' + DATA_PATH);
      data = JSON.parse(b64decodeUnicode(file.content));
      dataSha = file.sha;
      localStorage.setItem(LS_REPO, repo);
      localStorage.setItem(LS_TOKEN, token);
      $('login-card').classList.add('hidden');
      $('panel').classList.remove('hidden');
      fillSettings();
      renderPostList();
      window.MB = { gh: gh, commitFile: commitFile, enc: b64encodeUnicode, dec: b64decodeUnicode };
      document.dispatchEvent(new Event('mb-login'));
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
    $('s-breaking').value = s.breaking || '';
  }
  function collectSettings() {
    const base = data.settings || {};
    data.settings = Object.assign({}, base, {
      title: $('s-title').value.trim(),
      tagline: $('s-tagline').value.trim(),
      about: $('s-about').value.trim(),
      phone1: $('s-phone1').value.trim(),
      phone2: $('s-phone2').value.trim(),
      email: $('s-email').value.trim(),
      breaking: $('s-breaking').value.trim()
    });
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
        $('p-source').value = p.source || '';
        $('p-editor').value = p.editor || '';
        $('p-urgent').checked = !!p.urgent;
        $('p-pinned').checked = !!p.pinned;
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
    $('p-source').value = ''; $('p-editor').value = ''; $('p-urgent').checked = false; $('p-pinned').checked = false;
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
      image: $('p-id').value ? (data.posts[+$('p-id').value].image || '') : '',
      source: $('p-source').value.trim(),
      editor: $('p-editor').value.trim(),
      urgent: !!$('p-urgent').checked,
      pinned: !!$('p-pinned').checked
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
