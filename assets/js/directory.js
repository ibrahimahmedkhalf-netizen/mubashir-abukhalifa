/* directory.js — دليل أبوخليفة: الأقسام، البحث، أزرار الاتصال، وتسجيل الأنشطة */
(function () {
  'use strict';

  const S = { data: null, settings: {}, cat: 'all', spec: 'all', q: '' };
  const $ = (id) => document.getElementById(id);

  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* تطبيع العربي: نشيل التشكيل ونوحّد الألف والياء والتاء المربوطة */
  const norm = (s) => String(s || '').toLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ئ/g, 'ي').replace(/ؤ/g, 'و').replace(/ة/g, 'ه')
    .replace(/[^\u0600-\u06FF0-9a-z\s]/g, ' ')
    .replace(/\s+/g, ' ').trim();

  function intl(p) {
    let d = String(p || '').replace(/\D/g, '');
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.charAt(0) === '0') d = '20' + d.slice(1);
    return d;
  }
  const telHref = (p) => 'tel:+' + intl(p);
  const waHref = (p) => 'https://wa.me/' + intl(p);

  function fmtPhone(p) {
    const d = String(p || '').replace(/\D/g, '');
    if (d.length === 11) return d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7);
    return d;
  }

  function catOf(id) {
    return ((S.data && S.data.categories) || []).find((c) => c.id === id) || { id: id, name: id, icon: '' };
  }

  /* ---------- عرض الأقسام والتخصصات ---------- */
  function renderChips(scrollActive) {
    const cats = [{ id: 'all', name: 'كل الأقسام' }].concat(S.data.categories || []);
    $('dir-chips').innerHTML = cats
      .map((c) => '<button class="chip' + (S.cat === c.id ? ' on' : '') + '" data-cat="' + esc(c.id) + '">' + esc(c.name) + '</button>')
      .join('');

    const specBox = $('dir-specs');
    if (S.cat === 'doctors') {
      const specs = S.data.specialties || [];
      specBox.classList.remove('hidden');
      specBox.innerHTML = ['<button class="chip spec' + (S.spec === 'all' ? ' on' : '') + '" data-spec="all">كل التخصصات</button>']
        .concat(specs.map((s) => '<button class="chip spec' + (S.spec === s ? ' on' : '') + '" data-spec="' + esc(s) + '">' + esc(s) + '</button>'))
        .join('');
    } else {
      specBox.classList.add('hidden');
      specBox.innerHTML = '';
    }

    /* خلّي القسم المختار ظاهر في الشريط */
    const on = scrollActive && document.querySelector('#dir-chips .chip.on');
    if (on && on.scrollIntoView) {
      try { on.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {}
    }
  }

  /* ---------- عرض النتائج ---------- */
  function matches(e) {
    if (S.cat !== 'all' && e.cat !== S.cat) return false;
    if (S.cat === 'doctors' && S.spec !== 'all' && e.spec !== S.spec) return false;
    if (!S.q) return true;
    const hay = norm([e.name, e.spec, e.sub, e.address, (e.tags || []).join(' '), (e.phones || []).join(' ')].join(' '));
    return S.q.split(' ').every((w) => hay.indexOf(w) !== -1);
  }

  const IMG_DIR = 'assets/img/biz/';
  const imgSrc = (p) => (/^(https?:|assets\/)/.test(p) ? p : IMG_DIR + p);

  function logoHtml(e, cls) {
    const letter = (String(e.name || '').replace(/^(د\.|دكتور|الدكتور|صيدلية|محل|مستشفى)\s*/, '').trim().charAt(0)) || '•';
    const ph = '<span class="logo-ph">' + esc(letter) + '</span>';
    if (e.logo) {
      return '<span class="biz-logo ' + cls + '"><img src="' + esc(imgSrc(e.logo)) + '" alt="' + esc('لوجو ' + e.name) + '" loading="lazy" onerror="this.parentNode.innerHTML=this.parentNode.dataset.ph" data-x="1"></span>'
        .replace('<span class="biz-logo ' + cls + '">', '<span class="biz-logo ' + cls + '" data-ph="' + esc(ph) + '">');
    }
    return '<span class="biz-logo ' + cls + '">' + ph + '</span>';
  }

  function actsHtml(e) {
    const phones = (e.phones || []).filter(Boolean);
    let acts = phones
      .map((p) => '<a class="call" href="' + esc(telHref(p)) + '">📞 ' + esc(fmtPhone(p)) + '</a>')
      .join('');
    if (e.whatsapp) acts += '<a class="wa" href="' + esc(waHref(e.whatsapp)) + '" target="_blank" rel="noopener">واتساب</a>';
    if (e.maps) acts += '<a href="' + esc(e.maps) + '" target="_blank" rel="noopener">📍 الموقع</a>';
    return acts;
  }

  function entryHtml(e) {
    const cat = catOf(e.cat);
    const tag = e.spec || cat.name;
    const photos = (e.photos || []).filter(Boolean);
    const acts = actsHtml(e);
    let strip = '';
    if (photos.length) {
      strip = '<div class="thumbs">' + photos.slice(0, 3).map((p, i) => {
        const more = i === 2 && photos.length > 3 ? '<em>+' + (photos.length - 3) + '</em>' : '';
        return '<span class="th"><img src="' + esc(imgSrc(p)) + '" alt="" loading="lazy">' + more + '</span>';
      }).join('') + '</div>';
    }
    return '<div class="entry" data-id="' + esc(e.id) + '">' +
      '<div class="e-head" data-open="' + esc(e.id) + '">' + logoHtml(e, 'sm') +
      '<div class="e-title"><h3>' + esc(e.name) + '</h3><span class="tag">' + esc(tag) + '</span></div></div>' +
      (e.sub ? '<div class="meta">' + esc(e.sub) + '</div>' : '') +
      (e.address ? '<div class="meta">📍 ' + esc(e.address) + '</div>' : '') +
      (e.hours ? '<div class="meta">🕒 ' + esc(e.hours) + '</div>' : '') +
      strip +
      (acts ? '<div class="acts">' + acts + '</div>' : '') +
      '<button class="more" data-open="' + esc(e.id) + '">التفاصيل والصور ‹</button>' +
      '</div>';
  }

  /* ---------- نافذة التفاصيل والمعرض ---------- */
  function openDetail(id) {
    const e = ((S.data && S.data.entries) || []).find((x) => x.id === id);
    if (!e) return;
    const cat = catOf(e.cat);
    const photos = (e.photos || []).filter(Boolean);
    const gallery = photos.length
      ? '<h4>صور من شغلنا</h4><div class="gallery">' + photos.map((p) =>
          '<img src="' + esc(imgSrc(p)) + '" alt="' + esc(e.name) + '" loading="lazy" data-zoom="' + esc(imgSrc(p)) + '">').join('') + '</div>'
      : '<div class="no-photos">📷 لسه مفيش صور شغل لـ ' + esc(e.name) + '.<br>صاحب النشاط يقدر يبعت لوجو وصور شغله من تبويب "سجّل".</div>';
    $('dir-modal-body').innerHTML =
      '<div class="d-head">' + logoHtml(e, 'lg') + '<div><h2>' + esc(e.name) + '</h2><span class="tag">' + esc(e.spec || cat.name) + '</span></div></div>' +
      (e.sub ? '<p class="d-line">' + esc(e.sub) + '</p>' : '') +
      (e.address ? '<p class="d-line">📍 ' + esc(e.address) + '</p>' : '') +
      (e.hours ? '<p class="d-line">🕒 ' + esc(e.hours) + '</p>' : '') +
      '<div class="acts d-acts">' + actsHtml(e) + '</div>' + gallery;
    $('dir-modal').classList.add('open');
    document.body.classList.add('noscroll');
  }
  function closeDetail() {
    $('dir-modal').classList.remove('open');
    $('dir-zoom').classList.remove('open');
    document.body.classList.remove('noscroll');
  }

  function emptyHtml() {
    const cat = S.cat === 'all' ? null : catOf(S.cat);
    const what = S.q ? 'مفيش نتيجة للبحث ده' : (cat ? 'قسم ' + cat.name + ' لسه فاضي' : 'لسه مفيش حد مسجل');
    return '<div class="empty">' +
      '<div class="big">' + (S.q ? '🔍' : '📭') + '</div>' +
      '<h3>' + esc(what) + '</h3>' +
      '<p>' + (S.q ? 'جرّب تكتب اسم تاني أو تختار قسم تاني.' : 'كن أول واحد يسجّل بياناته، وبعد المراجعة هتظهر هنا بصورتك وأرقامك.') + '</p>' +
      '<button class="btn yellow" data-goto="tab-reg" style="margin-top:12px">➕ سجّل نشاطك</button>' +
      '</div>';
  }

  function renderList() {
    const items = ((S.data && S.data.entries) || []).filter(matches);
    $('dir-count').textContent = items.length ? items.length + ' نتيجة' : '';
    $('dir-list').innerHTML = items.length ? items.map(entryHtml).join('') : emptyHtml();
  }

  function renderHotlines() {
    const hot = (S.data && S.data.hotlines) || [];
    $('dir-hot').innerHTML = hot
      .map((h) => '<a href="' + esc(telHref(h.num)) + '">' + esc(h.num) + '<span>' + esc(h.label) + '</span></a>')
      .join('');
  }

  function renderCatGrid() {
    const grid = $('cat-grid');
    if (!grid) return;
    grid.innerHTML = (S.data.categories || [])
      .map((c) => '<button class="cat-tile" data-cat="' + esc(c.id) + '"><span class="ic">' + esc(c.icon || '•') + '</span><b>' + esc(c.name) + '</b></button>')
      .join('');
  }

  /* ---------- التسجيل ---------- */
  function fillSelects() {
    const catSel = $('reg-cat');
    catSel.innerHTML = '<option value="">اختار نوع النشاط</option>' +
      (S.data.categories || []).map((c) => '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>').join('');
    $('reg-spec').innerHTML = '<option value="">اختار التخصص</option>' +
      (S.data.specialties || []).map((s) => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('');
  }

  function syncSpec() {
    $('reg-spec-wrap').classList.toggle('hidden', $('reg-cat').value !== 'doctors');
  }

  const FIELDS = ['reg-cat', 'reg-spec', 'reg-name', 'reg-owner', 'reg-phone1', 'reg-phone2', 'reg-addr', 'reg-hours', 'reg-notes'];

  function saveDraft() {
    const d = {};
    FIELDS.forEach((f) => { d[f] = $(f).value; });
    try { localStorage.setItem('mb_reg_draft', JSON.stringify(d)); } catch (e) {}
  }

  function loadDraft() {
    try {
      const d = JSON.parse(localStorage.getItem('mb_reg_draft') || '{}');
      FIELDS.forEach((f) => { if (d[f]) $(f).value = d[f]; });
    } catch (e) {}
  }

  function buildMessage() {
    const cat = catOf($('reg-cat').value);
    const lines = [
      'تسجيل جديد في مباشر من أبوخليفة',
      '',
      'القسم: ' + cat.name,
      'التخصص: ' + ($('reg-cat').value === 'doctors' ? ($('reg-spec').value || 'غير محدد') : '-'),
      'الاسم: ' + $('reg-name').value.trim(),
      'المسؤول: ' + ($('reg-owner').value.trim() || '-'),
      'موبايل: ' + $('reg-phone1').value.trim(),
      'رقم تاني: ' + ($('reg-phone2').value.trim() || '-'),
      'العنوان: ' + $('reg-addr').value.trim(),
      'المواعيد: ' + ($('reg-hours').value.trim() || '-'),
      'ملاحظات: ' + ($('reg-notes').value.trim() || '-'),
      'الصور: ' + ($('reg-pics').checked ? 'هبعت لوجو وصور شغل في رسالة جاية على نفس الشات' : 'مفيش صور دلوقتي')
    ];
    return lines.join('\n');
  }

  function validate() {
    const err = $('reg-err');
    err.textContent = '';
    if (!$('reg-cat').value) { err.textContent = 'اختار نوع النشاط الأول.'; return false; }
    if ($('reg-cat').value === 'doctors' && !$('reg-spec').value) { err.textContent = 'اختار التخصص.'; return false; }
    if ($('reg-name').value.trim().length < 3) { err.textContent = 'اكتب اسم النشاط أو الدكتور.'; return false; }
    const p = $('reg-phone1').value.replace(/\D/g, '');
    if (p.length < 8) { err.textContent = 'اكتب رقم موبايل صح (11 رقم).'; return false; }
    if ($('reg-addr').value.trim().length < 3) { err.textContent = 'اكتب العنوان.'; return false; }
    if (!$('reg-ok').checked) { err.textContent = 'لازم توافق على ظهور بياناتك في التطبيق.'; return false; }
    return true;
  }

  function review() {
    if (!validate()) return;
    const msg = buildMessage();
    const owner = String((S.settings && S.settings.phone1) || '01006792727').replace(/\D/g, '');
    $('reg-preview').textContent = msg;
    $('reg-wa').href = 'https://wa.me/' + intl(owner) + '?text=' + encodeURIComponent(msg);
    $('reg-mail').href = 'mailto:' + ((S.settings && S.settings.email) || '') +
      '?subject=' + encodeURIComponent('تسجيل نشاط في مباشر من أبوخليفة') +
      '&body=' + encodeURIComponent(msg);
    $('reg-send-card').classList.remove('hidden');
    $('reg-status').textContent = '';
    saveDraft();
    $('reg-send-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function copyMsg() {
    const msg = $('reg-preview').textContent;
    const done = () => { $('reg-status').textContent = 'اتنسخت. الصقها في أي مكان تحبه.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).then(done).catch(fallback);
    } else { fallback(); }
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = msg;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { $('reg-status').textContent = 'مش قادر ينسخ. اختار الكلام بإيدك وانسخه.'; }
      document.body.removeChild(ta);
    }
  }

  /* ---------- الأحداث ---------- */
  function bind() {
    $('dir-chips').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-cat]');
      if (!b) return;
      S.cat = b.dataset.cat;
      S.spec = 'all';
      renderChips(true);
      renderList();
    });

    $('dir-specs').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-spec]');
      if (!b) return;
      S.spec = b.dataset.spec;
      renderChips(true);
      renderList();
    });

    $('dir-q').addEventListener('input', (ev) => {
      S.q = norm(ev.target.value);
      renderList();
    });

    const grid = $('cat-grid');
    if (grid) {
      grid.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-cat]');
        if (!b) return;
        S.cat = b.dataset.cat;
        S.spec = 'all';
        S.q = '';
        $('dir-q').value = '';
        if (window.MB && window.MB.goTab) window.MB.goTab('tab-dir');
        renderChips(true);
        renderList();
      });
    }

    $('dir-list').addEventListener('click', (ev) => {
      if (ev.target.closest('.acts a')) return;
      const b = ev.target.closest('[data-open]');
      if (b) openDetail(b.dataset.open);
    });
    $('dir-modal').addEventListener('click', (ev) => {
      const z = ev.target.closest('[data-zoom]');
      if (z) { $('dir-zoom-img').src = z.dataset.zoom; $('dir-zoom').classList.add('open'); return; }
      if (ev.target.closest('[data-close]') || ev.target === $('dir-modal')) closeDetail();
    });
    $('dir-zoom').addEventListener('click', () => $('dir-zoom').classList.remove('open'));
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeDetail(); });

    document.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-goto]');
      if (!b) return;
      if (window.MB && window.MB.goTab) window.MB.goTab(b.dataset.goto);
    });

    $('reg-cat').addEventListener('change', () => { syncSpec(); saveDraft(); });
    FIELDS.forEach((f) => { const el = $(f); if (el) el.addEventListener('input', saveDraft); });
    $('reg-review').addEventListener('click', review);
    $('reg-copy').addEventListener('click', copyMsg);
  }

  window.MBDir = {
    init(settings) {
      S.settings = settings || {};
      loadDraft();
      fetch('data/directory.json?t=' + Date.now(), { cache: 'no-store' })
        .then((r) => { if (!r.ok) throw new Error('fail'); return r.json(); })
        .then((d) => {
          S.data = d || {};
          renderChips();
          renderList();
          renderHotlines();
          renderCatGrid();
          fillSelects();
          loadDraft();
          syncSpec();
          bind();
        })
        .catch(() => {
          $('dir-list').innerHTML = '<p class="muted">حصلت مشكلة في تحميل الأقسام. جرّب تحديث الصفحة.</p>';
        });
    }
  };
})();
