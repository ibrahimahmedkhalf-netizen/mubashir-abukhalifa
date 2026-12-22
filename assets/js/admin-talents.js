/* admin-talents.js — إضافة وتعديل ومسح مواهب «مواهب بلدنا» من لوحة الإدارة.
   الصور بتترفع على assets/img/talents/<id>/pN.jpg (كبيرة للتكبير) و tN.jpg (مصغرة للكارت)،
   والبيانات بتتكتب في data/talents.json بنفس شكل عناصر الدليل. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var FILE = 'data/talents.json';
  var BASE = 'assets/img/talents/';
  var MAXP = 12;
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
    ['t-name', 't-talent', 't-area', 't-about', 't-edit', 't-sub', 't-video', 't-page', 't-s1t', 't-s1x', 't-s2t', 't-s2x', 't-s3t', 't-s3x'].forEach(function (i) {
      var el = $(i); if (el) el.value = '';
    });
    var v = $('t-verified'); if (v) v.checked = false;
    var ft = $('t-featured'); if (ft) ft.checked = false;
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
      e.category = $('t-cat') ? $('t-cat').value : '';
      e.sub = $('t-sub') ? $('t-sub').value.trim() : '';
      e.level = $('t-level') ? $('t-level').value : '';
      e.video = $('t-video') ? $('t-video').value.trim() : '';
      e.page = $('t-page') ? $('t-page').value.trim() : '';
      if ($('t-featured') && $('t-featured').checked) e.featured = true; else delete e.featured;
      if (!e.category) delete e.category;
      if (!e.sub) delete e.sub;
      if (!e.level) delete e.level;
      if (!e.video) delete e.video;
      if (!e.page) delete e.page;
      var smp = [];
      for (var k = 1; k <= 3; k++) {
        var st = $('t-s' + k + 't'), sx = $('t-s' + k + 'x');
        var txt = sx ? String(sx.value || '').trim() : '';
        if (!txt) continue;
        smp.push({ title: st ? String(st.value || '').trim() : '', text: txt.slice(0, 1200) });
      }
      if (smp.length) e.samples = smp; else delete e.samples;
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
    if ($('t-cat')) $('t-cat').value = e.category || '';
    if ($('t-sub')) $('t-sub').value = e.sub || '';
    if ($('t-level')) $('t-level').value = e.level || '';
    if ($('t-video')) $('t-video').value = e.video || '';
    if ($('t-page')) $('t-page').value = e.page || '';
    if ($('t-featured')) $('t-featured').checked = !!e.featured;
    for (var k = 1; k <= 3; k++) {
      var se = (e.samples || [])[k - 1] || {};
      var st = $('t-s' + k + 't'), sx = $('t-s' + k + 'x');
      if (st) st.value = se.title || '';
      if (sx) sx.value = se.text || '';
    }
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

    function loadCats() {
    var sel = $('t-cat');
    if (!sel) return;
    fetch('data/talents.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var cs = (d && d.categories) || [];
        var html = '<option value="">بدون تصنيف</option>';
        for (var i = 0; i < cs.length; i++) html += '<option value="' + cs[i].id + '">' + cs[i].name + '</option>';
        sel.innerHTML = html;
      })
      .catch(function () { });
  }
  var ok = $('t-approve');
  if (ok) ok.addEventListener('click', approve);
  var cl = $('t-cancel');
  if (cl) cl.addEventListener('click', function () { reset(); st('', ''); });
  var rf = $('t-refresh');
  if (rf) rf.addEventListener('click', load);
  loadCats();
  document.addEventListener('mb-login', load);
})();
