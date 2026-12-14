/* admin-reviews.js: اعتماد التقييمات قبل نشرها. بيكتب data/reviews.json على GitHub بالرمز بتاع صاحب المشروع بس. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const REV = 'preview/data/reviews.json';
  const DIR = 'preview/data/directory.json';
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
