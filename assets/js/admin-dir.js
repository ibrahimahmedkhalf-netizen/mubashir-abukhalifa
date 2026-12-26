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
    const tkEl = document.getElementById('token');
    const tk = tkEl ? (tkEl.value || '').replace(/[^A-Za-z0-9_]/g, '') : '';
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
