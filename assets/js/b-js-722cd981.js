/* bundle js: 6 files, generated 2026-12-16 */
/* ==== store.js ==== */
/* store.js — تحميل بيانات التطبيق من data/data.json (الملف هو قاعدة البيانات، على GitHub) */
window.MB = {
  async loadData() {
    const res = await fetch('data/data.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('تعذر تحميل البيانات');
    return res.json();
  },

  /* ثوابت منطقة الكتابة داخل الإطار (نِسَب من الصورة الأصلية 1054×1492) */
  FRAME_RECT: { x: 0.09, y: 0.19, w: 0.82, h: 0.64 }
};

;
/* ==== admin.js ==== */
/* admin.js — لوحة الأدمن: القراءة والكتابة على GitHub Contents API مباشرة. بدون قاعدة بيانات. */
(function () {
  'use strict';

  const DATA_PATH = 'data/data.json';
  const $ = (id) => document.getElementById(id);

  /* البوابة بتحقن window.MBGate في كل صفحة إدارة. من غيرها الصفحة دي مش محمية → بنقفلها. */
  const gate = window.MBGate;
  if (!window.__MB_GATE__ || !gate) {
    const card = $('login-card');
    if (card) {
      card.innerHTML = '<h2>الصفحة دي مش محمية</h2><div class="notice">لوحة الإدارة بقت بتفتح من بوابة الحماية بس. افتح اللينك الجديد اللي وصلك، أو اسأل إبراهيم عليه.</div>';
      card.classList.remove('hidden');
    }
    const pnl = $('panel'); if (pnl) pnl.classList.add('hidden');
    const lo = $('logout-btn'); if (lo) lo.style.display = 'none';
    return;
  }

  let data = null;
  let dataSha = null;

  /* ---------- القراءة والكتابة: عن طريق بوابة الحماية بس ----------
     نفس الشكل القديم (contents/<path>) عشان admin-dir.js و admin-log.js و admin-reviews.js
     تفضل شغالة زي ما هي من غير أي تعديل. */
  async function gh(path, opts) {
    const method = (opts && opts.method) || 'GET';
    let p = String(path || '').replace(/^contents\//, '').split('?')[0];
    if (!p) return gate.repo();
    if (method === 'PUT') {
      let b = (opts && opts.body) || {};
      if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
      const msg = b.message || ('admin: تحديث ' + p);
      if (/^assets\//.test(p)) return gate.upload(p, b.content, msg, b.sha);
      return gate.writeFile(p, b.content, b.sha, msg);
    }
    return gate.readFile(p);
  }

  function b64encodeUnicode(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }
  function b64decodeUnicode(b64) {
    return decodeURIComponent(escape(atob(b64.replace(/\n/g, ''))));
  }

  async function commitFile(path, base64Content, message) {
    if (/^assets\//.test(path)) return gate.upload(path, base64Content, message);
    let sha;
    try {
      const cur = await gh('contents/' + path);
      sha = cur.sha;
    } catch (e) { sha = undefined; /* ملف جديد */ }
    return gate.writeFile(path, base64Content, sha, message);
  }

  /* ---------- الدخول ---------- */
  function enter(file) {
    data = JSON.parse(b64decodeUnicode(file.content));
    dataSha = file.sha;
    $('login-card').classList.add('hidden');
    $('panel').classList.remove('hidden');
    fillSettings();
    fillPromo();
    renderPostList();
    window.MB = { gh: gh, commitFile: commitFile, enc: b64encodeUnicode, dec: b64decodeUnicode };
    document.dispatchEvent(new Event('mb-login'));
  }

  $('login-btn').addEventListener('click', async () => {
    const st = $('login-status');
    const pwEl = $('password');
    const pw = pwEl ? pwEl.value : '';
    if (!pw) { st.textContent = 'اكتب كلمة مرور الإدارة.'; st.className = 'status err'; return; }
    st.textContent = 'جاري التحقق...'; st.className = 'status';
    try {
      await gate.login(pw);
      if (pwEl) pwEl.value = '';
      st.textContent = 'تمام، بقرأ البيانات...';
      enter(await gh('contents/' + DATA_PATH));
    } catch (e) {
      st.textContent = 'فشل الدخول: ' + e.message;
      st.className = 'status err';
    }
  });

  /* الجلسة موجودة أصلاً (الصفحة بتيجي من البوابة) → بنحمّل البيانات على طول */
  (async () => {
    const s = await gate.ready;
    if (!s) return;
    try {
      enter(await gh('contents/' + DATA_PATH));
    } catch (e) {
      const st = $('login-status');
      if (st) { st.textContent = 'تعذر تحميل البيانات: ' + e.message; st.className = 'status err'; }
      $('login-card').classList.remove('hidden');
    }
  })();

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

  /* ---------- مساحة إعلان الرئيسية ---------- */
  function fillPromo() {
    const p = data.promo || {};
    $('pr-title').value = p.title || '';
    $('pr-link').value = p.link || '';
    $('pr-start').value = p.start || '';
    $('pr-end').value = p.end || '';
    const pv = $('pr-prev');
    const src = p.thumb || p.image || '';
    if (src) { pv.src = src; pv.style.display = 'block'; } else { pv.removeAttribute('src'); pv.style.display = 'none'; }
  }

  function collectPromo() {
    const p = data.promo || {};
    let link = $('pr-link').value.trim();
    if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
    data.promo = {
      image: p.image || '',
      thumb: p.thumb || '',
      title: $('pr-title').value.trim(),
      link: link,
      start: $('pr-start').value || '',
      end: $('pr-end').value || ''
    };
  }

  /* نسخة عرض 480 بكسل (نفس طريقة باقي الموقع)، والأصل بيتحفظ زي ما هو */
  function downscale(file, maxW) {
    return new Promise((res, rej) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const w = Math.min(maxW, img.naturalWidth);
        const h = Math.max(1, Math.round(img.naturalHeight * w / img.naturalWidth));
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.82).split(',')[1]);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('الصورة مش مقروءة')); };
      img.src = url;
    });
  }

  async function savePromoImage() {
    const f = $('pr-image').files[0];
    if (!f) return;
    if (f.size > 2.5 * 1024 * 1024) throw new Error('صورة الإعلان كبيرة. خليها أقل من 2.5 ميجا.');
    const id = String(Date.now());
    const ext = (f.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const orig = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result).split(',')[1]);
      r.onerror = rej;
      r.readAsDataURL(f);
    });
    const thumb = await downscale(f, 480);
    const upath = 'assets/uploads/promo-' + id + '.' + ext;
    const tpath = 'assets/thumbs/promo/promo-' + id + '.jpg';
    await commitFile(upath, orig, 'admin: صورة إعلان الرئيسية');
    await commitFile(tpath, thumb, 'admin: نسخة عرض إعلان الرئيسية');
    data.promo = Object.assign({}, data.promo || {}, { image: upath, thumb: tpath });
    $('pr-image').value = '';
    fillPromo();
  }

  $('pr-clear').addEventListener('click', () => {
    if (!confirm('تمسح إعلان الرئيسية؟')) return;
    data.promo = {};
    $('pr-image').value = '';
    fillPromo();
    $('save-status').textContent = 'اتمسح من الشاشة. دوس «حفظ كل التعديلات» عشان يتمسح من الموقع.';
    $('save-status').className = 'status';
  });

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
      await savePromoImage();
      collectPromo();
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

  /* ---------- الخروج ---------- */
  const outBtn = $('logout-btn');
  if (outBtn) {
    outBtn.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (confirm('تخرج من لوحة الإدارة؟')) gate.logout();
    });
  }
})();


;
/* ==== admin-dir.js ==== */
/* admin-dir.js: اعتماد وإخفاء ومسح الأنشطة. بيكتب data/directory.json على GitHub بالرمز بتاع صاحب المشروع بس. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const DIR = 'data/directory.json';
  let dir = null;
  let manual = false;
  const REPO_ED = 'https://github.com/ibrahimahmedkhalf-netizen/mubashir-abukhalifa/edit/main/data/directory.json';

  const NUM = (s) => String(s || '').replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[^\d+]/g, '');
  const clean = (v) => { v = String(v || '').trim(); return v === '-' || v === '—' ? '' : v; };

  async function loadDir() {
    if (manual) {
      const r = await fetch(DIR + '?t=' + Date.now(), { cache: 'no-store' });
      dir = { json: await r.json(), sha: '' };
      return dir;
    }
    const f = await MB.gh('contents/' + DIR);
    dir = { json: JSON.parse(MB.dec(f.content)), sha: f.sha };
    return dir;
  }
  async function saveDir(msg) {
    if (manual) {
      $('d-out-text').value = JSON.stringify(dir.json, null, 2);
      $('d-gh-edit').href = REPO_ED; $('d-out').classList.remove('hidden');
      $('d-out').scrollIntoView({ block: 'center' });
      return;
    }
    const res = await MB.gh('contents/' + DIR, { method: 'PUT', body: { message: msg, content: MB.enc(JSON.stringify(dir.json, null, 2)), sha: dir.sha } });
    dir.sha = res.content.sha;
  }
  function st(msg, cls) { const s = $('d-status'); s.textContent = msg; s.className = 'status ' + (cls || ''); }

  function fillCats() {
    $('d-cat').innerHTML = (dir.json.categories || []).map((c) => '<option value="' + c.id + '">' + c.name + '</option>').join('');
  }

  /* تحليل رسالة واتساب */
  function parse() {
    const t = $('d-paste').value.replace(/\r/g, '');
    if (!t.trim()) { st('الصق الرسالة الأول.', 'err'); return; }
    const map = {};
    const lines = t.split('\n').map((l) => l.trim()).filter(Boolean);
    const known = ['القسم', 'السعر', 'الاسم', 'المسؤول', 'موبايل', 'رقم تاني', 'واتساب النشاط', 'العنوان', 'لوكيشن', 'المواعيد', 'ملاحظات', 'الصور'];
    let specKey = '';
    lines.forEach((l) => {
      const i = l.indexOf(':'); if (i < 1) return;
      const k = l.slice(0, i).trim(), v = l.slice(i + 1).trim();
      if (known.indexOf(k) >= 0) map[k] = v; else if (!specKey && Object.keys(map).indexOf('القسم') >= 0) { specKey = k; map.__spec = v; }
    });
    const cats = dir.json.categories || [];
    const cat = cats.find((c) => c.name === (map['القسم'] || '').trim());
    if (cat) $('d-cat').value = cat.id;
    $('d-spec').value = clean(map.__spec);
    $('d-name').value = clean(map['الاسم']);
    const parts = [];
    if (clean(map['المسؤول'])) parts.push('المالك: ' + clean(map['المسؤول']));
    if (clean(map['ملاحظات'])) parts.push(clean(map['ملاحظات']));
    $('d-sub').value = parts.join(' — ');
    const pr = clean(map['السعر']); $('d-price').value = pr === 'عند الاتصال' ? '' : pr;
    $('d-phones').value = [map['موبايل'], map['رقم تاني']].map(clean).map(NUM).filter(Boolean).join(', ');
    $('d-wa').value = NUM(clean(map['واتساب النشاط']));
    $('d-addr').value = clean(map['العنوان']);
    $('d-maps').value = clean(map['لوكيشن']);
    $('d-hours').value = clean(map['المواعيد']);
    st(cat ? 'اتحللت. راجع البيانات وبعدين اضغط اعتماد.' : 'اتحللت بس القسم مش واضح. اختاره بإيدك.', cat ? 'ok' : 'err');
    $('d-name').scrollIntoView({ block: 'center' });
  }

  function resize(file, max, q) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => {
        const im = new Image();
        im.onload = () => {
          const k = Math.min(1, max / Math.max(im.width, im.height));
          const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', q).split(',')[1]);
        };
        im.onerror = rej; im.src = r.result;
      };
      r.onerror = rej; r.readAsDataURL(file);
    });
  }

  function reset() {
    ['d-paste', 'd-spec', 'd-name', 'd-sub', 'd-price', 'd-phones', 'd-wa', 'd-addr', 'd-maps', 'd-hours', 'd-edit', 'd-state', 'd-updated', 'd-expires', 'd-offer', 'd-offer-until'].forEach((i) => { $(i).value = ''; });
    $('d-verified').checked = false;
    $('d-logo').value = ''; $('d-photos').value = '';
    $('d-cancel').classList.add('hidden'); $('d-approve').textContent = '✅ اعتماد ونشر في التطبيق';
  }

  async function approve() {
    const name = $('d-name').value.trim();
    const phones = $('d-phones').value.split(/[,،\s]+/).map(NUM).filter(Boolean);
    if (name.length < 2) { st('اكتب الاسم.', 'err'); return; }
    if (!phones.length && !$('d-edit').value) { st('اكتب رقم موبايل واحد على الأقل.', 'err'); return; }
    const btn = $('d-approve'); btn.disabled = true; st('جاري النشر...');
    try {
      await loadDir();
      const editId = $('d-edit').value;
      let e = editId ? dir.json.entries.find((x) => x.id === editId) : null;
      const isNew = !e;
      if (isNew) e = { id: $('d-cat').value + '-' + Date.now().toString(36) };
      Object.assign(e, { cat: $('d-cat').value, spec: $('d-spec').value.trim(), name: name, sub: $('d-sub').value.trim(), address: $('d-addr').value.trim(), hours: $('d-hours').value.trim(), phones: phones, whatsapp: NUM($('d-wa').value), maps: $('d-maps').value.trim() });
      const price = $('d-price').value.trim(); if (price) e.price = price; else delete e.price;
      /* حقول جديدة (إضافة فقط): الحالة، الانتهاء، آخر تحديث، معتمد */
      const stVal = $('d-state').value;
      if (stVal) e.state = stVal; else delete e.state;
      const expVal = $('d-expires').value;
      if (expVal) e.expires = expVal; else delete e.expires;
      /* العرض: نص + تاريخ سريان (اختياري). فاضي = مفيش عرض، والنشاط بيفضل زي ما هو. */
      const oTxt = clean($('d-offer').value);
      const oUntil = $('d-offer-until').value || '';
      if (oTxt) e.offer = { text: oTxt, until: oUntil }; else delete e.offer;
      const updVal = $('d-updated').value || (isNew ? new Date().toISOString().slice(0, 10) : '');
      if (updVal) e.updated = updVal; else delete e.updated;
      if ($('d-verified').checked) e.verified = true; else delete e.verified;
      const base = 'assets/img/biz/' + e.id + '/';
      const lf = manual ? null : $('d-logo').files[0];
      if (lf) { await MB.commitFile(base + 'logo.jpg', await resize(lf, 256, 0.8), 'admin: لوجو ' + name); e.logo = e.id + '/logo.jpg'; }
      const pf = manual ? [] : Array.prototype.slice.call($('d-photos').files, 0, 6);
      if (pf.length) {
        const ph = e.photos || [];
        for (let i = 0; i < pf.length; i++) {
          let n = ph.length + 1; while (ph.indexOf(e.id + '/p' + n + '.jpg') >= 0) n++;
          await MB.commitFile(base + 'p' + n + '.jpg', await resize(pf[i], 1000, 0.75), 'admin: صورة ' + name);
          ph.push(e.id + '/p' + n + '.jpg');
        }
        e.photos = ph;
      }
      if (isNew) dir.json.entries.push(e);
      await loadDirKeepEdit(e);
      await saveDir('admin: ' + (isNew ? 'اعتماد ' : 'تعديل ') + name);
      st(manual ? 'الملف جاهز تحت. انسخه والصقه في محرر GitHub.' : 'اتنشر. هيظهر في التطبيق خلال دقيقة.', 'ok');
      reset(); render();
    } catch (err) { st('فشل: ' + err.message, 'err'); } finally { btn.disabled = false; }
  }
  /* لو حد غيّر الملف أثناء رفع الصور نعيد القراءة ونطبّق التعديل على النسخة الجديدة */
  async function loadDirKeepEdit(e) {
    if (manual) return;
    const mine = JSON.parse(JSON.stringify(e));
    const fresh = await MB.gh('contents/' + DIR);
    const j = JSON.parse(MB.dec(fresh.content));
    const i = j.entries.findIndex((x) => x.id === mine.id);
    if (i >= 0) j.entries[i] = mine; else j.entries.push(mine);
    dir = { json: j, sha: fresh.sha };
  }

  async function mutate(id, fn, msg) {
    try { await loadDir(); const i = dir.json.entries.findIndex((x) => x.id === id); if (i < 0) throw new Error('النشاط مش موجود'); fn(dir.json.entries, i); await saveDir(msg); render(); st(manual ? 'الملف الجاهز تحت. انسخه والصقه في محرر GitHub.' : 'تم. التغيير هيظهر في التطبيق خلال دقيقة.', 'ok'); }
    catch (e) { alert('فشل: ' + e.message); }
  }

  function render() {
    const L = $('d-list'); const es = dir.json.entries || [];
    if (!es.length) { L.innerHTML = '<p class="muted">مفيش أنشطة منشورة.</p>'; return; }
    L.innerHTML = '';
    es.forEach((e) => {
      const row = document.createElement('div'); row.className = 'admin-post';
      const t = document.createElement('span');
      t.textContent = e.name + ' (' + ((dir.json.categories.find((c) => c.id === e.cat) || {}).name || e.cat) + ')' + (e.hidden ? ' — مخفي' : '');
      if (e.hidden) t.style.opacity = '.55';
      const ops = document.createElement('span'); ops.className = 'ops';
      const mk = (txt, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = txt; b.type = 'button'; b.addEventListener('click', fn); ops.appendChild(b); };
      mk('تعديل', 'gray', () => edit(e));
      mk(e.hidden ? 'إظهار' : 'إخفاء', 'yellow', () => mutate(e.id, (a, i) => { if (a[i].hidden) delete a[i].hidden; else a[i].hidden = true; }, 'admin: ' + (e.hidden ? 'إظهار ' : 'إخفاء ') + e.name));
      mk('مسح', 'red', () => { if (confirm('تمسح "' + e.name + '" نهائيًا من التطبيق؟')) mutate(e.id, (a, i) => { a.splice(i, 1); }, 'admin: مسح ' + e.name); });
      row.appendChild(t); row.appendChild(ops); L.appendChild(row);
    });
  }

  function edit(e) {
    $('d-edit').value = e.id; $('d-cat').value = e.cat; $('d-spec').value = e.spec || ''; $('d-name').value = e.name || '';
    $('d-sub').value = e.sub || ''; $('d-price').value = e.price || ''; $('d-phones').value = (e.phones || []).join(', ');
    $('d-wa').value = e.whatsapp || ''; $('d-addr').value = e.address || ''; $('d-maps').value = e.maps || ''; $('d-hours').value = e.hours || '';
    $('d-state').value = e.state || ''; $('d-updated').value = e.updated || ''; $('d-expires').value = e.expires || ''; $('d-verified').checked = !!e.verified;
    $('d-offer').value = (e.offer && e.offer.text) || ''; $('d-offer-until').value = (e.offer && e.offer.until) || '';
    $('d-cancel').classList.remove('hidden'); $('d-approve').textContent = '💾 حفظ التعديل ونشره';
    st('بتعدّل: ' + e.name, ''); $('d-name').scrollIntoView({ block: 'center' });
  }

  document.addEventListener('mb-login', async () => {
    manual = false; $('d-manual-note').classList.add('hidden'); $('d-out').classList.add('hidden'); $('dir-card').classList.remove('hidden'); $('login-card').classList.add('hidden');
    try { await loadDir(); fillCats(); render(); } catch (e) { $('d-list').innerHTML = '<p class="status err">تعذر تحميل الأنشطة: ' + e.message + '</p>'; }
  });
  $('d-parse').addEventListener('click', () => { if (!dir) { st('سجّل دخول الأول.', 'err'); return; } parse(); });
  $('d-approve').addEventListener('click', approve);
  $('d-cancel').addEventListener('click', () => { reset(); st(''); });

  /* وضع النسخ: من غير تسجيل دخول ومن غير api.github.com */
  var mbManual = $('manual-btn');
  if (mbManual) mbManual.addEventListener('click', async () => {
    manual = true; $('dir-card').classList.remove('hidden'); $('d-manual-note').classList.remove('hidden');
    try { await loadDir(); fillCats(); render(); $('dir-card').scrollIntoView(); } catch (e) { $('d-list').innerHTML = '<p class="status err">تعذر تحميل الأنشطة: ' + e.message + '</p>'; }
  });
  $('d-copy').addEventListener('click', () => {
    const ta = $('d-out-text'); ta.select(); ta.setSelectionRange(0, 999999);
    const ok = () => { st('اتنسخ الملف. افتح محرر GitHub والصقه.', 'ok'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok).catch(() => { document.execCommand('copy'); ok(); });
    else { document.execCommand('copy'); ok(); }
  });

  /* اختبار الاتصال */
  if ($('diag-btn')) $('diag-btn').addEventListener('click', async () => {
    const out = $('diag-out'); const L = [];
    const show = () => { out.textContent = L.join('\n'); };
    const t = async (label, url, init) => {
      try { const r = await fetch(url, init); L.push((r.ok || r.status < 500 ? '✅ ' : '⚠️ ') + label + ': وصل (كود ' + r.status + ')'); return r; }
      catch (e) { L.push('❌ ' + label + ': ماوصلش (' + (e && e.message || 'network') + ')'); return null; }
      finally { show(); }
    };
    L.push('بختبر الاتصال...'); show();
    await t('موقع التطبيق نفسه', 'data/directory.json?t=' + Date.now(), { cache: 'no-store' });
    await t('github.com (الموقع)', 'https://github.com/favicon.ico', { mode: 'no-cors' });
    const z = await t('api.github.com (من غير رمز)', 'https://api.github.com/zen');
    const tk = (document.getElementById('token').value || '').replace(/[^A-Za-z0-9_]/g, '');
    if (tk) {
      const rp = (document.getElementById('repo').value || '').replace(/[^A-Za-z0-9_.\/-]/g, '') || 'ibrahimahmedkhalf-netizen/mubashir-abukhalifa';
      const H = { headers: { Authorization: 'Bearer ' + tk, Accept: 'application/vnd.github+json' } };
      const r1 = await t('الرمز + المستودع ' + rp, 'https://api.github.com/repos/' + rp, H);
      if (r1) {
        if (r1.status === 401) L.push('→ 401: الرمز نفسه مرفوض (غلط أو ناقص أو منتهي). اعمل رمز جديد.');
        else if (r1.status === 404) L.push('→ 404: الرمز سليم لكن مالوش وصول للمستودع ده. في Repository access اختار المستودع mubashir-abukhalifa على حسابك (ibrahimahmedkhalf-netizen) بالظبط.');
        else if (r1.status === 403) L.push('→ 403: الرمز ممنوع أو الطلبات كترت.');
        else if (r1.ok) {
          const r2 = await t('قراءة data/data.json', 'https://api.github.com/repos/' + rp + '/contents/data/data.json', H);
          if (r2 && r2.ok) L.push('→ القراءة شغالة. الكتابة محتاجة Contents: Read and write (لو اخترت Read-only هتفشل وقت الحفظ).');
          else if (r2) L.push('→ المستودع اتفتح بس الملف رجع كود ' + r2.status + '.');
        }
      }
    }
    L.push('');
    if (!z) L.push('الخلاصة: شبكتك أو موبايلك مانع api.github.com. جرّب بالترتيب: (1) غيّر من واي فاي لداتا الموبايل أو العكس. (2) اقفل Private DNS: الإعدادات ← الشبكة ← Private DNS ← إيقاف أو تلقائي. (3) اقفل موفر البيانات في كروم ومانع الإعلانات وأي VPN. (4) جرّب متصفح تاني. ولو برضه لأ، اضغط "وضع النسخ" تحت.');
    else L.push('الاتصال بـ GitHub شغال. لو الدخول فشل برضه، المشكلة في الرمز نفسه (الصلاحية أو المستودع).');
    show();
  });

  /* ---------- مسودات محلية: في متصفح صاحب المشروع بس، مش بتروح للمستودع ---------- */
  const DK = 'mb_admin_drafts';
  function draftsRead() { try { return JSON.parse(localStorage.getItem(DK) || '[]'); } catch (e) { return []; } }
  function draftsWrite(a) { try { localStorage.setItem(DK, JSON.stringify(a)); } catch (e) { st('المتصفح مش سامح بالتخزين المحلي.', 'err'); } }
  function fillFrom(d) {
    $('d-edit').value = '';
    $('d-cat').value = d.cat || $('d-cat').value;
    $('d-spec').value = d.spec || ''; $('d-name').value = d.name || ''; $('d-sub').value = d.sub || '';
    $('d-price').value = d.price || ''; $('d-phones').value = (d.phones || []).join(', ');
    $('d-wa').value = d.whatsapp || ''; $('d-addr').value = d.address || ''; $('d-maps').value = d.maps || '';
    $('d-hours').value = d.hours || ''; $('d-state').value = ''; $('d-updated').value = d.savedAt ? String(d.savedAt).slice(0, 10) : '';
    $('d-expires').value = ''; $('d-verified').checked = false;
    $('d-offer').value = ''; $('d-offer-until').value = '';
    $('d-cancel').classList.add('hidden'); $('d-approve').textContent = '✅ اعتماد ونشر في التطبيق';
  }
  function renderDrafts() {
    const box = $('d-drafts'); if (!box) return;
    const a = draftsRead();
    if (!a.length) { box.innerHTML = '<p class="muted">مفيش مسودات محلية.</p>'; return; }
    box.innerHTML = a.map((d, i) => '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid #eadfc0"><b style="flex:1">' + (d.name || '(بدون اسم)') + '</b><span class="muted" style="font-size:.8rem">' + String(d.savedAt || '').slice(0, 10) + '</span><button class="btn yellow" type="button" data-dl="' + i + '">تحميل في النموذج</button><button class="btn gray" type="button" data-dd="' + i + '">حذف</button></div>').join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-dl]'), (b) => b.addEventListener('click', () => { const d = draftsRead()[+b.getAttribute('data-dl')]; if (!d) return; fillFrom(d); st('المسودة اتحملت في النموذج. راجعها وبعدين اعتمد.', 'ok'); }));
    Array.prototype.forEach.call(box.querySelectorAll('[data-dd]'), (b) => b.addEventListener('click', () => { const a2 = draftsRead(); a2.splice(+b.getAttribute('data-dd'), 1); draftsWrite(a2); renderDrafts(); }));
  }
  function saveDraft() {
    const name = $('d-name').value.trim();
    if (name.length < 2) { st('اكتب الاسم الأول.', 'err'); return; }
    const d = { cat: $('d-cat').value, spec: $('d-spec').value.trim(), name: name, sub: $('d-sub').value.trim(), address: $('d-addr').value.trim(), hours: $('d-hours').value.trim(), phones: $('d-phones').value.split(/[,،\s]+/).map(NUM).filter(Boolean), whatsapp: NUM($('d-wa').value), maps: $('d-maps').value.trim(), price: $('d-price').value.trim(), savedAt: new Date().toISOString() };
    const a = draftsRead().filter((x) => x.name !== name);
    a.push(d); draftsWrite(a); renderDrafts();
    st('اتحفظت كمسودة محلية في المتصفح ده. مش هتتنشر لحد ما تعتمدها.', 'ok');
  }
  if ($('d-save-draft')) $('d-save-draft').addEventListener('click', saveDraft);
  renderDrafts();
})();

;
/* ==== admin-reviews.js ==== */
/* admin-reviews.js: اعتماد التقييمات قبل نشرها. بيكتب data/reviews.json على GitHub بالرمز بتاع صاحب المشروع بس. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const REV = 'data/reviews.json';
  const DIR = 'data/directory.json';
  const REPO_ED = 'https://github.com/ibrahimahmedkhalf-netizen/mubashir-abukhalifa/edit/main/data/reviews.json';

  let rev = null;     /* { json, sha } */
  let entries = [];   /* [{ id, name, cat }] */
  let manual = false;

  const lat = (s) => String(s || '').replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x660));
  const starsTxt = (n) => new Array(Math.round(n) + 1).join('★') + new Array(6 - Math.round(n)).join('☆');

  function st(msg, cls) { const s = $('r-status'); s.textContent = msg; s.className = 'status ' + (cls || ''); }

  async function readJson(path) {
    if (manual) {
      const r = await fetch(path + '?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('تعذر تحميل ' + path);
      return { json: await r.json(), sha: '' };
    }
    const f = await MB.gh('contents/' + path);
    return { json: JSON.parse(MB.dec(f.content)), sha: f.sha };
  }

  async function loadAll() {
    const d = await readJson(DIR);
    const cats = d.json.categories || [];
    entries = (d.json.entries || []).filter((e) => !e.hidden).map((e) => ({
      id: e.id, name: e.name || e.id, cat: (cats.find((c) => c.id === e.cat) || {}).name || e.cat || ''
    }));
    entries.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    fillEntries();
    rev = await readJson(REV);
    if (!rev.json.reviews) rev.json.reviews = [];
    render();
  }

  function fillEntries() {
    $('r-entry').innerHTML = entries.length
      ? entries.map((e) => '<option value="' + e.id + '">' + e.name + (e.cat ? ' — ' + e.cat : '') + '</option>').join('')
      : '<option value="">مفيش أنشطة منشورة</option>';
  }

  async function save(msg) {
    if (manual) {
      $('r-out-text').value = JSON.stringify(rev.json, null, 2);
      $('r-gh-edit').href = REPO_ED;
      $('r-out').classList.remove('hidden');
      $('r-out').scrollIntoView({ block: 'center' });
      return;
    }
    const res = await MB.gh('contents/' + REV, { method: 'PUT', body: { message: msg, content: MB.enc(JSON.stringify(rev.json, null, 2)), sha: rev.sha } });
    rev.sha = res.content.sha;
  }

  function today() {
    const d = new Date();
    const p = (n) => (n < 10 ? '0' + n : '' + n);
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function parseMsg() {
    let t = lat($('r-paste').value).replace(/\r/g, '').trim();
    if (!t) { st('الصق رسالة التقييم الأول.', 'err'); return; }
    t = t.replace(/^تقييم\s*[:：]\s*/, '');
    let stars = 0;
    const sm = t.match(/([1-5])\s*(?:نجوم|نجمة|نجمه|star)/);
    if (sm) stars = +sm[1];
    else { const c = (t.match(/★/g) || []).length; if (c) stars = Math.min(5, c); }
    const rest = t.replace(/([1-5])\s*(?:نجوم|نجمة|نجمه|star)/, '').split(/\s*[—–]\s*|\s+-\s+/).map((x) => x.trim()).filter(Boolean);
    const guess = rest.shift() || '';
    let hit = entries.find((e) => e.name.trim() === guess.trim());
    if (!hit && guess) hit = entries.find((e) => e.name.indexOf(guess) >= 0 || guess.indexOf(e.name) >= 0);
    if (hit) $('r-entry').value = hit.id;
    if (stars) $('r-stars').value = String(stars);
    $('r-text').value = rest.join(' — ').slice(0, 300);
    if (!$('r-date').value) $('r-date').value = today();
    st(hit ? 'اتحللت. راجعها وبعدين اضغط اعتماد.' : 'اتحللت، بس النشاط مش واضح. اختاره من القايمة.', hit ? 'ok' : 'err');
    $('r-entry').scrollIntoView({ block: 'center' });
  }

  async function add() {
    const entry = $('r-entry').value;
    const stars = +$('r-stars').value;
    const text = $('r-text').value.trim().slice(0, 300);
    const date = $('r-date').value;
    if (!entry) { st('اختار النشاط الأول.', 'err'); return; }
    if (!(stars >= 1 && stars <= 5)) { st('اختار عدد النجوم (من ١ لـ ٥).', 'err'); return; }
    const btn = $('r-add'); btn.disabled = true; st('جاري النشر...');
    try {
      if (!manual) { rev = await readJson(REV); if (!rev.json.reviews) rev.json.reviews = []; }
      const o = { entry: entry, stars: stars };
      if (text) o.text = text;
      if (date) o.date = date;
      rev.json.reviews.push(o);
      const name = (entries.find((e) => e.id === entry) || {}).name || entry;
      await save('admin: تقييم ' + name + ' — ' + stars + ' نجوم');
      st(manual ? 'الملف جاهز تحت. انسخه والصقه في محرر GitHub.' : 'اتنشر. التقييم هيظهر في صفحة النشاط خلال دقيقة.', 'ok');
      $('r-text').value = ''; $('r-paste').value = '';
      render();
    } catch (e) { st('فشل: ' + e.message, 'err'); }
    finally { btn.disabled = false; }
  }

  async function del(i) {
    const r = rev.json.reviews[i]; if (!r) return;
    const name = (entries.find((e) => e.id === r.entry) || {}).name || r.entry;
    if (!confirm('تمسح تقييم "' + name + '" (' + r.stars + ' نجوم) نهائيًا؟')) return;
    try {
      if (!manual) { rev = await readJson(REV); if (!rev.json.reviews) rev.json.reviews = []; }
      const j = rev.json.reviews.findIndex((x) => x.entry === r.entry && x.stars === r.stars && (x.text || '') === (r.text || '') && (x.date || '') === (r.date || ''));
      if (j < 0) throw new Error('التقييم مش موجود، حدّث الصفحة');
      rev.json.reviews.splice(j, 1);
      await save('admin: مسح تقييم ' + name);
      st(manual ? 'الملف الجاهز تحت. انسخه والصقه في محرر GitHub.' : 'اتمسح.', 'ok');
      render();
    } catch (e) { st('فشل: ' + e.message, 'err'); }
  }

  function render() {
    const L = $('r-list');
    const list = (rev && rev.json.reviews) || [];
    if (!list.length) { L.innerHTML = '<p class="muted">مفيش تقييمات منشورة لحد الآن.</p>'; return; }
    L.innerHTML = '';
    list.forEach((r, i) => {
      const row = document.createElement('div'); row.className = 'admin-post';
      row.style.display = 'block';
      const t = document.createElement('span');
      t.style.display = 'block'; t.style.marginBottom = '6px'; t.style.overflowWrap = 'anywhere';
      const name = (entries.find((e) => e.id === r.entry) || {}).name || r.entry;
      t.textContent = name + ' · ' + starsTxt(+r.stars || 0) + (r.text ? ' · ' + r.text : '') + (r.date ? ' · ' + r.date : '');
      const ops = document.createElement('span'); ops.className = 'ops';
      ops.style.display = 'block';
      const b = document.createElement('button'); b.className = 'btn red'; b.type = 'button'; b.textContent = 'مسح';
      b.addEventListener('click', () => del(i));
      ops.appendChild(b);
      row.appendChild(t); row.appendChild(ops); L.appendChild(row);
    });
  }

  document.addEventListener('mb-login', async () => {
    manual = false;
    $('r-manual-note').classList.add('hidden');
    $('r-out').classList.add('hidden');
    $('rev-card').classList.remove('hidden');
    if (!$('r-date').value) $('r-date').value = today();
    try { await loadAll(); } catch (e) { $('r-list').innerHTML = '<p class="status err">تعذر تحميل التقييمات: ' + e.message + '</p>'; }
  });

  /* وضع النسخ: من غير تسجيل دخول ومن غير api.github.com */
  var mbManual = $('manual-btn');
  if (mbManual) mbManual.addEventListener('click', async () => {
    manual = true;
    $('rev-card').classList.remove('hidden');
    $('r-manual-note').classList.remove('hidden');
    if (!$('r-date').value) $('r-date').value = today();
    try { await loadAll(); } catch (e) { $('r-list').innerHTML = '<p class="status err">تعذر تحميل التقييمات: ' + e.message + '</p>'; }
  });

  $('r-parse').addEventListener('click', () => { if (!rev) { st('افتح اللوحة الأول (دخول أو وضع النسخ).', 'err'); return; } parseMsg(); });
  $('r-add').addEventListener('click', add);
  $('r-copy').addEventListener('click', () => {
    const ta = $('r-out-text'); ta.select(); ta.setSelectionRange(0, 999999);
    const ok = () => { st('اتنسخ الملف. افتح محرر GitHub والصقه.', 'ok'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok).catch(() => { document.execCommand('copy'); ok(); });
    else { document.execCommand('copy'); ok(); }
  });
})();

;
/* ==== admin-log.js ==== */
/* admin-log.js — المرحلة ١: سجل التعديلات + سجل طلبات الشيل.
   بيكتب على GitHub Contents API عن طريق window.MB اللي admin.js بيعمله بعد الدخول.
   مفيش قاعدة بيانات: ملفين JSON في data/. السجل بيضيف بس، وقفل الطلب بيغيّر حالته مش بيمسحه. */
(function () {
  'use strict';

  var CHANGE_PATH = 'data/change_log.json';
  var REMOVE_PATH = 'data/removal_requests.json';
  var WORK_DAYS = 3; /* 3 أيام عمل */
  var $ = function (id) { return document.getElementById(id); };

  var change = null;
  var remove = null;
  var busy = false;

  /* ---------- تواريخ ---------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return iso(new Date()); }
  function nowISO() {
    var d = new Date();
    var off = -d.getTimezoneOffset();
    var s = off < 0 ? '-' : '+';
    var a = Math.abs(off);
    return iso(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + s + pad(Math.floor(a / 60)) + ':' + pad(a % 60);
  }
  function parseISO(v) {
    var p = String(v || '').split('-');
    return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1);
  }
  /* 3 أيام عمل: الجمعة (5) والسبت (6) مش أيام عمل */
  function addWorkDays(fromISO, n) {
    var d = parseISO(fromISO);
    var added = 0;
    while (added < n) {
      d.setDate(d.getDate() + 1);
      var w = d.getDay();
      if (w !== 5 && w !== 6) added++;
    }
    return iso(d);
  }
  function diffDays(aISO, bISO) {
    return Math.round((parseISO(bISO) - parseISO(aISO)) / 86400000);
  }
  function nextId(prefix, list) {
    var day = todayISO().replace(/-/g, '');
    var max = 0;
    (list || []).forEach(function (r) {
      var m = String(r && r.id || '').match(/^[a-z]+-(\d{8})-(\d+)$/);
      if (m && m[1] === day) max = Math.max(max, +m[2]);
    });
    return prefix + '-' + day + '-' + ('00' + (max + 1)).slice(-3);
  }

  /* ---------- الاتصال ---------- */
  function ready() {
    return !!(window.MB && window.MB.gh && window.MB.commitFile && window.MB.enc && window.MB.dec);
  }
  function say(el, msg, cls) {
    if (!el) return;
    el.textContent = msg;
    el.className = 'status ' + (cls || '');
  }

  function load() {
    if (!ready()) { render(); return; }
    window.MB.gh('contents/' + CHANGE_PATH).then(function (f) {
      try { change = JSON.parse(window.MB.dec(f.content || '{}')); } catch (e) { change = {}; }
      if (!change || !change.entries) change = { entries: [] };
      return window.MB.gh('contents/' + REMOVE_PATH);
    }).then(function (g) {
      try { remove = JSON.parse(window.MB.dec(g.content || '{}')); } catch (e) { remove = {}; }
      if (!remove || !remove.requests) remove = { requests: [] };
      render();
    }).catch(function () {
      render();
    });
  }

  function save(path, doc, message) {
    return window.MB.commitFile(path, window.MB.enc(JSON.stringify(doc, null, 2)), message);
  }

  /* ---------- العرض ---------- */
  function render() {
    var box = $('lg-open-list');
    if (!box) return;
    box.textContent = '';

    if (!ready()) {
      var p = document.createElement('p');
      p.className = 'muted';
      p.textContent = 'دخل من فوق الأول (رمز GitHub) عشان السجل يتحمّل.';
      box.appendChild(p);
      return;
    }
    if (!remove) {
      var p2 = document.createElement('p');
      p2.className = 'muted';
      p2.textContent = 'جاري تحميل السجل...';
      box.appendChild(p2);
      return;
    }

    var today = todayISO();
    var list = (remove.requests || []).filter(function (r) { return r.status !== 'closed'; })
      .sort(function (a, b) { return String(a.due_at).localeCompare(String(b.due_at)); });

    if (!list.length) {
      var p3 = document.createElement('p');
      p3.className = 'muted';
      p3.textContent = 'مفيش طلبات شيل مفتوحة دلوقتي.';
      box.appendChild(p3);
      return;
    }

    list.forEach(function (r) {
      var left = diffDays(today, r.due_at);
      var state = left > 0 ? ('فاضل ' + left + ' يوم') : (left === 0 ? 'مستحق النهاردة' : ('متأخر ' + (-left) + ' يوم'));
      var row = document.createElement('div');
      row.style.cssText = 'border:1px solid #2a3d63;border-radius:10px;padding:10px 12px;margin:8px 0;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap';

      var txt = document.createElement('div');
      txt.style.cssText = 'flex:1;min-width:180px';

      var t = document.createElement('div');
      t.style.cssText = 'font-weight:700';
      t.textContent = (r.entry || '—') + ' — ' + state;
      if (left < 0) t.style.color = '#ff9a9a';
      else if (left === 0) t.style.color = '#ffd166';

      var s = document.createElement('div');
      s.className = 'muted';
      s.style.fontSize = '13px';
      s.textContent = 'طلب: ' + (r.requested_at || '—') + ' · استحقاق: ' + (r.due_at || '—') + (r.note ? ' · ' + r.note : '');

      txt.appendChild(t);
      txt.appendChild(s);

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn small gray';
      b.textContent = 'تم الشيل';
      b.addEventListener('click', function () { closeRequest(r.id, b); });

      row.appendChild(txt);
      row.appendChild(b);
      box.appendChild(row);
    });
  }

  /* ---------- الإضافة ---------- */
  function addChange() {
    var st = $('lg-change-status');
    if (!ready()) { say(st, 'دخل من فوق الأول (رمز GitHub) عشان تقدر تسجل.', 'err'); return; }
    var entry = $('lg-entry').value.trim();
    var what = $('lg-change').value.trim();
    var msg = $('lg-msg').value.trim();
    var ok = $('lg-ok').value.trim();
    var when = $('lg-date').value || todayISO();
    if (!entry || !what) { say(st, 'اكتب النشاط واللي اتغير.', 'err'); return; }
    if (!ok) { say(st, 'اكتب الموافقة: مين وافق وإزاي (مكالمة/رسالة).', 'err'); return; }
    if (busy) return;
    busy = true;
    say(st, 'جاري الحفظ...');
    var rec = { id: nextId('chg', change && change.entries), at: when, entry: entry, change: what, message: msg, approval: ok, logged_at: nowISO() };
    if (!change) change = { entries: [] };
    change.entries.push(rec);
    save(CHANGE_PATH, change, 'سجل: تعديل اتنفذ — ' + entry).then(function () {
      say(st, 'اتسجل. رقمه ' + rec.id + '.', 'ok');
      $('lg-entry').value = ''; $('lg-change').value = ''; $('lg-msg').value = ''; $('lg-ok').value = '';
      busy = false;
    }).catch(function (e) {
      change.entries.pop();
      say(st, 'فشل الحفظ: ' + e.message, 'err');
      busy = false;
    });
  }

  function addRemove() {
    var st = $('lg-remove-status');
    if (!ready()) { say(st, 'دخل من فوق الأول (رمز GitHub) عشان تقدر تسجل.', 'err'); return; }
    var entry = $('lg-rentry').value.trim();
    var note = $('lg-rnote').value.trim();
    var when = $('lg-rdate').value || todayISO();
    if (!entry) { say(st, 'اكتب النشاط.', 'err'); return; }
    if (/\d{7,}/.test(note)) { say(st, 'شيل الأرقام من الملاحظة — المستودع عام. الأرقام تفضل في واتساب.', 'err'); return; }
    if (busy) return;
    busy = true;
    var due = addWorkDays(when, WORK_DAYS);
    say(st, 'جاري الحفظ...');
    var rec = { id: nextId('rem', remove && remove.requests), entry: entry, requested_at: when, due_at: due, status: 'open', closed_at: '', note: note, logged_at: nowISO() };
    if (!remove) remove = { requests: [] };
    remove.requests.push(rec);
    save(REMOVE_PATH, remove, 'سجل: طلب شيل — ' + entry).then(function () {
      say(st, 'اتسجل. الاستحقاق ' + due + ' (3 أيام عمل).', 'ok');
      $('lg-rentry').value = ''; $('lg-rnote').value = '';
      busy = false;
      render();
    }).catch(function (e) {
      remove.requests.pop();
      say(st, 'فشل الحفظ: ' + e.message, 'err');
      busy = false;
    });
  }

  function closeRequest(id, btn) {
    if (!ready() || busy || !remove) return;
    busy = true;
    if (btn) { btn.disabled = true; btn.textContent = '...'; }
    var rec = null;
    (remove.requests || []).forEach(function (r) { if (r.id === id) rec = r; });
    if (!rec) { busy = false; return; }
    var before = rec.status;
    rec.status = 'closed';
    rec.closed_at = todayISO();
    save(REMOVE_PATH, remove, 'سجل: تم شيل ' + (rec.entry || id)).then(function () {
      busy = false;
      render();
    }).catch(function (e) {
      rec.status = before;
      rec.closed_at = '';
      busy = false;
      if (btn) { btn.disabled = false; btn.textContent = 'تم الشيل'; }
      var st = $('lg-remove-status');
      say(st, 'فشل الحفظ: ' + e.message, 'err');
    });
  }

  /* ---------- التشغيل ---------- */
  function init() {
    if (!$('log-card')) return;
    if ($('lg-date')) $('lg-date').value = todayISO();
    if ($('lg-rdate')) $('lg-rdate').value = todayISO();

    $('lg-add-change').addEventListener('click', addChange);
    $('lg-add-remove').addEventListener('click', addRemove);

    function hint() {
      var d = $('lg-rdate').value || todayISO();
      $('lg-due-hint').textContent = 'الاستحقاق: ' + addWorkDays(d, WORK_DAYS) + ' (3 أيام عمل — الجمعة والسبت مش أيام عمل).';
    }
    $('lg-rdate').addEventListener('change', hint);
    hint();

    var refresh = $('lg-refresh');
    if (refresh) refresh.addEventListener('click', load);

    /* admin.js بيحط window.MB بعد الدخول، فبنجرب بعد شوية وكل مرة الصفحة ترجع للتركيز */
    setTimeout(load, 1200);
    window.addEventListener('focus', function () { if (ready() && !remove) load(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

;
/* ==== admin-talents.js ==== */
/* admin-talents.js — إضافة وتعديل ومسح مواهب «مواهب بلدنا» من لوحة الإدارة.
   الصور بتترفع على assets/img/talents/<id>/pN.jpg (كبيرة للتكبير) و tN.jpg (مصغرة للكارت)،
   والبيانات بتتكتب في data/talents.json بنفس شكل عناصر الدليل. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var FILE = 'data/talents.json';
  var BASE = 'assets/img/talents/';
  var MAXP = 6;
  var t = null;

  function mb() { return (window.MB && window.MB.gh && window.MB.commitFile) ? window.MB : null; }
  function st(msg, cls) { var s = $('t-status'); if (!s) return; s.textContent = msg; s.className = 'status ' + (cls || ''); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  async function load() {
    var m = mb();
    var card = $('tal-card');
    if (card) card.classList.remove('hidden');
    if (!m) { st('سجّل الدخول الأول عشان القائمة تتحمّل.', 'err'); return; }
    try {
      var f = await m.gh('contents/' + FILE);
      t = { json: JSON.parse(m.dec(f.content)), sha: f.sha };
    } catch (e) {
      t = { json: { items: [] }, sha: undefined };
    }
    if (!t.json.items) t.json.items = [];
    render();
  }

  /* نفس تصغير الصور اللي في admin-dir.js: JPEG بعرض أقصى، وخلفية بيضاء للشفاف */
  function resize(file, max, q) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () {
        var im = new Image();
        im.onload = function () {
          var k = Math.min(1, max / Math.max(im.width, im.height));
          var c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          var x = c.getContext('2d');
          x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
          x.drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', q).split(',')[1]);
        };
        im.onerror = rej; im.src = r.result;
      };
      r.onerror = rej; r.readAsDataURL(file);
    });
  }

  function reset() {
    ['t-name', 't-talent', 't-area', 't-about', 't-video', 't-page', 't-edit'].forEach(function (i) {
      var el = $(i); if (el) el.value = '';
    });
    var v = $('t-verified'); if (v) v.checked = false;
    var p = $('t-photos'); if (p) p.value = '';
    var c = $('t-cancel'); if (c) c.classList.add('hidden');
    var b = $('t-approve'); if (b) b.textContent = '✅ اعتماد الموهبة ونشرها في التطبيق';
  }

  async function approve() {
    var m = mb();
    if (!m) { st('مفيش اتصال بالبوابة. سجّل الدخول الأول.', 'err'); return; }
    var name = $('t-name').value.trim();
    if (name.length < 2) { st('اكتب الاسم.', 'err'); return; }
    var btn = $('t-approve'); btn.disabled = true; st('جاري الحفظ...');
    try {
      await load();
      var editId = $('t-edit').value;
      var e = editId ? t.json.items.filter(function (x) { return x.id === editId; })[0] : null;
      var isNew = !e;
      if (isNew) e = { id: 'tal-' + Date.now().toString(36), photos: [], thumbs: [] };
      e.kind = $('t-kind').value;
      e.talent = $('t-talent').value.trim();
      e.name = name;
      e.area = $('t-area').value.trim();
      e.about = $('t-about').value.trim();
      var vid = $('t-video') ? $('t-video').value.trim() : '';
      var pg = $('t-page') ? $('t-page').value.trim() : '';
      if (vid) e.video = vid; else delete e.video;
      if (pg) e.page = pg; else delete e.page;
        if ($('t-verified').checked) e.verified = true; else delete e.verified;
      e.updated = new Date().toISOString().slice(0, 10);

      var files = Array.prototype.slice.call($('t-photos').files || [], 0, MAXP);
      for (var i = 0; i < files.length; i++) {
        var n = (e.photos || []).length + 1;
        var big = BASE + e.id + '/p' + n + '.jpg';
        var sml = BASE + e.id + '/t' + n + '.jpg';
        await m.commitFile(big, await resize(files[i], 1000, 0.75), 'admin: صورة موهبة ' + name);
        await m.commitFile(sml, await resize(files[i], 480, 0.72), 'admin: مصغرة موهبة ' + name);
        e.photos = e.photos || []; e.thumbs = e.thumbs || [];
        e.photos.push(big); e.thumbs.push(sml);
      }
      if (isNew) t.json.items.push(e);

      var res = await m.gh('contents/' + FILE, {
        method: 'PUT',
        body: {
          message: 'admin: ' + (isNew ? 'إضافة' : 'تعديل') + ' موهبة ' + name,
          content: m.enc(JSON.stringify(t.json, null, 2)),
          sha: t.sha
        }
      });
      t.sha = (res && res.content && res.content.sha) || t.sha;
      st('اتحفظ. الموهبة هتظهر في المنصة خلال دقيقة.', 'ok');
      reset(); render();
    } catch (err) {
      st('فشل: ' + (err && err.message ? err.message : 'خطأ غير متوقع'), 'err');
    } finally {
      btn.disabled = false;
    }
  }

  function edit(e) {
    $('t-edit').value = e.id;
    $('t-kind').value = e.kind || 'فنية';
    $('t-talent').value = e.talent || '';
    $('t-name').value = e.name || '';
    $('t-area').value = e.area || '';
    $('t-about').value = e.about || '';
    $('t-video').value = e.video || '';
    $('t-page').value = e.page || '';
    $('t-verified').checked = !!e.verified;
    $('t-cancel').classList.remove('hidden');
    $('t-approve').textContent = '💾 حفظ التعديل';
    st('بتعدّل «' + e.name + '». الصور الجديدة بتتضاف على القديمة.', '');
    $('t-name').scrollIntoView({ block: 'center' });
  }

  async function remove(e) {
    var m = mb(); if (!m) return;
    if (!confirm('تمسح «' + e.name + '» من قسم المواهب؟ (الصور اللي على الموقع مش بتتمسح)')) return;
    try {
      await load();
      t.json.items = t.json.items.filter(function (x) { return x.id !== e.id; });
      var res = await m.gh('contents/' + FILE, {
        method: 'PUT',
        body: { message: 'admin: مسح موهبة ' + e.name, content: m.enc(JSON.stringify(t.json, null, 2)), sha: t.sha }
      });
      t.sha = (res && res.content && res.content.sha) || t.sha;
      st('اتمسحت.', 'ok'); render();
    } catch (err) { st('فشل: ' + (err && err.message ? err.message : 'خطأ'), 'err'); }
  }

  function render() {
    var L = $('t-list');
    if (!L) return;
    var items = (t && t.json && t.json.items) || [];
    if (!items.length) { L.innerHTML = '<p class="muted">مفيش مواهب منشورة لسه.</p>'; return; }
    L.innerHTML = '';
    items.forEach(function (e) {
      var row = document.createElement('div');
      row.className = 'admin-post';
      var tx = document.createElement('span');
      var np = (e.photos || []).length;
      tx.textContent = e.name + ' — ' + (e.talent || e.kind || '') +
        ' · ' + (np === 1 ? 'صورة واحدة' : np + ' صور') + (e.verified ? ' · معتمد' : '');
      var ops = document.createElement('span');
      ops.className = 'ops';
      var b1 = document.createElement('button');
      b1.className = 'btn gray'; b1.type = 'button'; b1.textContent = 'تعديل';
      b1.addEventListener('click', function () { edit(e); });
      var b2 = document.createElement('button');
      b2.className = 'btn red'; b2.type = 'button'; b2.textContent = 'مسح';
      b2.addEventListener('click', function () { remove(e); });
      ops.appendChild(b1); ops.appendChild(b2);
      row.appendChild(tx); row.appendChild(ops);
      L.appendChild(row);
    });
  }

  var ok = $('t-approve');
  if (ok) ok.addEventListener('click', approve);
  var cl = $('t-cancel');
  if (cl) cl.addEventListener('click', function () { reset(); st('', ''); });
  var rf = $('t-refresh');
  if (rf) rf.addEventListener('click', load);
  document.addEventListener('mb-login', load);
})();

;
