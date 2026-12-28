/* joy-pages.js — كل الأقسام + البحث + تعديل/شيل بيانات النشاط.
   قراءة واحدة لملفات البيانات، بحث محلي من غير أي طلب شبكة لكل حرف، ومفيش أي كتابة على الموقع. */
(function () {
  'use strict';

  var state = { data: null, promise: null, admin: '01006792727' };

  /* 17 قسم رئيسي فوق الـ30 قسم الحاليين. مفيش قسم بيتغير اسمه ولا نشاط بيتنقل. */
  var SECTIONS = [
    { id: 's1',  name: 'السوق التجاري',                cats: ['shops', 'market', 'mobiles', 'fashion', 'accessories', 'buysell', 'ads'] },
    { id: 's2',  name: 'العقارات',                     cats: ['propertyads', 'realestate'] },
    { id: 's3',  name: 'الوظائف وفرص العمل',            cats: [], note: 'القسم ده جديد ولسه مفيش فيه فئات. أول ما يوصل طلب وظيفة حقيقي بيتفتح.' },
    { id: 's4',  name: 'الصحة والطب',                  cats: ['health', 'pharmacy', 'labs'] },
    { id: 's5',  name: 'السيارات والمركبات',            cats: ['cars', 'industry'] },
    { id: 's6',  name: 'التعليم والتدريب',              cats: [], note: 'المدارس والحضانات مسجلة حاليًا في قسم «جهات ومؤسسات» اللي تحت.', links: [{ t: 'جهات ومؤسسات', h: '#s9' }] },
    { id: 's7',  name: 'الحرف والخدمات المهنية',        cats: ['build', 'crafts', 'personal', 'other', 'engineers', 'lawyers', 'designers'] },
    { id: 's8',  name: 'المطاعم والأطعمة',              cats: ['food'] },
    { id: 's9',  name: 'الخدمات الحكومية',              cats: ['gov', 'unions'], hotlines: true },
    { id: 's10', name: 'المواصلات والتنقل',             cats: ['transport'] },
    { id: 's11', name: 'الزراعة والثروة الحيوانية',      cats: ['agri'] },
    { id: 's12', name: 'الأسرة والمرأة والطفل',         cats: ['salon', 'hair', 'makeup', 'skincare'] },
    { id: 's13', name: 'المفقودات والمعثورات',          cats: [], note: 'قسم جديد. المفقودات بتتنشر هنا أول ما يبدأ العمل بيه، وبتتشال بعد ما ترجع لصاحبها.' },
    { id: 's14', name: 'الأماكن والخروجات',             cats: [], note: 'الأماكن والصور مسجلة حاليًا في المعرض.', links: [{ t: 'المعرض', h: 'gallery.html' }] },
    { id: 's15', name: 'الرياضة والشباب والمواهب',      cats: ['sport'] },
    { id: 's16', name: 'المناسبات',                     cats: [], note: 'قسم جديد: قاعات وتصوير وخدمات أفراح. لسه مفيش حد مسجل فيه.' },
    { id: 's17', name: 'الأخبار والإعلام',              cats: [], note: 'تاب الأخبار في الرئيسية بيجيب بوستات صفحة المنصة على فيسبوك.', links: [{ t: 'تاب الأخبار', h: 'index.html#news' }] }
  ];

  var ACK = '*إقرار الموافقة وإخلاء المسؤولية*\n\nأقر أنا صاحب النشاط أو المفوض عنه بصحة جميع البيانات المقدمة، وأوافق على نشرها عبر منصة «مباشر من أبوخليفة – دليلك».\n\nوأقر بأن دور المنصة يقتصر على عرض البيانات وتسهيل التواصل بين العملاء وأصحاب الأنشطة، ولا تتحمل المنصة مسؤولية أي اتفاقات أو تعاملات أو معاملات أو خلافات تنشأ بين الطرفين، وتظل المسؤولية على أطراف التعامل، كلٌ فيما يخصه، وفقًا للقانون.\n\nكما أوافق على الاحتفاظ بطلب التسجيل كإثبات للموافقة، ويحق لي طلب تعديل بياناتي أو حذفها خلال مدة أقصاها 3 أيام عمل من تقديم الطلب.\n\nأوافق على ما سبق وأتحمل مسؤولية صحة بياناتي.';
  var CONSENT_REMOVE = 'أنا صاحب النشاط أو المسؤول عنه، وأطلب شيل بياناته من مباشر من أبوخليفة. أوافق إنكم تتأكدوا من الطلب بالاتصال على الرقم اللي كتبته. وأعرف إن الشيل بيتم في مدة أقصاها 3 أيام عمل.';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function digits(s) { return String(s == null ? '' : s).replace(/\D/g, ''); }
  function intl(p) { var n = digits(p); return n && n.charAt(0) === '0' ? '2' + n : n; }
  function wa(num, text) { return 'https://wa.me/' + intl(num) + (text ? '?text=' + encodeURIComponent(text) : ''); }
  /* أرقام الخدمات القصيرة (إسعاف 123، مطافئ 180…) بتتطلب زي ما هي من غير كود دولة */
  function tel(p) { var n = digits(p); if (!n) return 'tel:'; return 'tel:' + (n.length <= 5 ? n : '+2' + n); }
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A').replace(/\u0624/g, '\u0648').replace(/\u0629/g, '\u0647')
      .replace(/[^0-9a-z\u0621-\u064A]+/g, ' ').trim();
  }
  function hue(id) { var h = 0, s = String(id || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % 9; }
  function fetchJson(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  function load() {
    if (state.promise) return state.promise;
    state.promise = Promise.all([fetchJson('data/directory.json'), fetchJson('data/data.json')]).then(function (res) {
      var d = res[0] || {};
      d.categories = d.categories || []; d.entries = (d.entries || []).filter(function (e) { return !e.hidden; }); d.subs = d.subs || {}; d.hotlines = d.hotlines || [];
      var st = (res[1] && res[1].settings) || {};
      if (st.waLink || st.phone1) state.admin = digits(st.waLink || st.phone1) || state.admin;
      d.settings = st;
      state.data = d;
      return d;
    });
    return state.promise;
  }
  function catOf(d, id) { var c = (d.categories || []).filter(function (x) { return x.id === id; })[0]; return c || { id: id, name: id, icon: '' }; }
  function counts(d) { var m = {}; (d.entries || []).forEach(function (e) { m[e.cat] = (m[e.cat] || 0) + 1; }); return m; }

  /* ---------------- كل الأقسام ---------------- */
  function renderSections(d) {
    var host = $('jp-sections'), jump = $('jp-jump'), bar = $('jp-summary');
    if (!host) return;
    var n = counts(d), total = (d.entries || []).length;
    var html = '', jmp = '';
    SECTIONS.forEach(function (sec, i) {
      var cats = sec.cats.map(function (id) { return catOf(d, id); }).filter(function (c) { return c && c.name; });
      var sum = cats.reduce(function (k, c) { return k + (n[c.id] || 0); }, 0);
      jmp += '<a href="#' + sec.id + '">' + esc(sec.name) + '</a>';
      html += '<section class="jp-sec" id="' + sec.id + '">' +
        '<div class="jp-sec-h"><span class="jp-num">' + (i + 1) + '</span><h2>' + esc(sec.name) + '</h2>' +
        '<span class="jp-total">' + (sum ? sum + ' نشاط' : 'لسه فاضي') + '</span></div>';
      /* لينك القسم الرئيسي: يفتح الدليل على أقسام القسم ده بس */
      if (sec.cats.length > 1) {
        html += '<a class="jp-sec-go" href="index.html?cats=' + sec.cats.map(encodeURIComponent).join(',') +
          '&label=' + encodeURIComponent(sec.name) + '#dir">اعرض اللي في القسم ده بس ‹</a>';
      }
      if (sec.note) html += '<p class="jp-note">' + esc(sec.note) + '</p>';
      if (cats.length) {
        html += '<div class="jp-cats">';
        cats.forEach(function (c) {
          var k = n[c.id] || 0;
          html += '<div class="jp-cat' + (k ? '' : ' is-empty') + '">' +
            '<a class="jp-cat-h" href="' + (c.page ? esc(c.page) : 'index.html?cat=' + encodeURIComponent(c.id) + '#dir') + '"><span class="jp-ic"><span class="jp-em">' + esc(c.icon || '•') + '</span>' +
            '<img src="assets/img/cat/' + encodeURIComponent(c.id) + '.svg" width="26" height="26" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>' +
            '<b>' + esc(c.name) + '</b>' + (c.sub ? '<small class="jp-cat-sub">' + esc(c.sub) + '</small>' : '') + '</a>' +
            (k ? '<span class="jp-badge">' + k + (k === 1 ? ' نشاط' : ' أنشطة') + '</span>'
               : '<span class="jp-badge empty">لسه مفيش حد مسجل هنا</span><a class="jp-btn sm" href="index.html#reg">سجّل نشاطك</a>') +
            '</div>';
        });
        html += '</div>';
      } else {
        html += '<p class="jp-empty">القسم ده لسه مفيش فيه فئات. عايز تسجل فيه أو تقترحه؟ ' +
          '<a href="' + wa(state.admin, 'عايز أسجل في قسم: ' + sec.name) + '" target="_blank" rel="noopener">كلمنا على واتساب</a></p>';
      }
      if (sec.hotlines && (d.hotlines || []).length) {
        html += '<div class="jp-hot-row">' + d.hotlines.map(function (h) {
          return '<a class="jp-hot" href="' + tel(h.num) + '"><b>' + esc(h.label) + '</b><span>' + esc(h.num) + '</span></a>';
        }).join('') + '</div>';
      }
      if (sec.links) {
        html += '<p class="jp-note" style="margin-top:10px">شوف كمان: ' + sec.links.map(function (l) {
          return '<a href="' + esc(l.h) + '">' + esc(l.t) + '</a>';
        }).join(' · ') + '</p>';
      }
      html += '</section>';
    });
    host.innerHTML = html;
    if (jump) jump.innerHTML = jmp;
    if (bar) bar.innerHTML = 'المقاس: <b>' + total + '</b> نشاط مسجل في <b>' + (d.categories || []).length +
      '</b> قسم فرعي، تحت <b>' + SECTIONS.length + '</b> قسم رئيسي. كل قسم فاضي مكتوب عليه بصراحة إنه فاضي.';
  }

  /* ---------------- البحث ---------------- */
  function entryCard(d, e) {
    var c = catOf(d, e.cat);
    var ph = (e.phones || []).filter(Boolean);
    var acts = '';
    if (ph.length) acts += '<a class="jp-btn sm wa" href="' + wa(ph[0], 'السلام عليكم، جاي من مباشر من أبوخليفة') + '" target="_blank" rel="noopener">واتساب</a>';
    if (ph.length) acts += '<a class="jp-btn sm ghost" href="' + tel(ph[0]) + '">اتصل ' + esc(ph[0]) + '</a>';
    acts += '<a class="jp-btn sm ghost" href="index.html#dir">الدليل</a>';
    var line = [e.sub, e.address, e.hours].filter(Boolean).map(esc).join(' · ');
    return '<article data-id="' + esc(e.id) + '" class="jp-card jc-' + hue(String(e.id).replace(/-\d+$/, '')) + '" style="--jc:var(--j-' + ['blue', 'teal', 'orange', 'pink', 'green', 'purple', 'sky', 'red', 'gold'][hue(String(e.id).replace(/-\d+$/, ''))] + ')">' +
      '<span class="jp-tag">' + esc(e.spec || c.name) + '</span>' +
      '<h3>' + esc(e.name) + '</h3>' +
      (line ? '<p>' + line + '</p>' : '') +
      (e.about ? '<p>' + esc(String(e.about).slice(0, 140)) + (String(e.about).length > 140 ? '…' : '') + '</p>' : '') +
      '<div class="jp-acts">' + acts + '</div></article>';
  }

  function doSearch(d, q) {
    var host = $('jp-results'), info = $('jp-res-info');
    if (!host) return;
    var nq = norm(q);
    if (!nq) {
      host.innerHTML = '<p class="jp-hint">اكتب اسم نشاط أو خدمة أو رقم تليفون.<br>البحث بيسامح في الهمزات والتاء المربوطة والمدود، فـ«ابو خليفه» بتلاقي «أبوخليفة».</p>';
      if (info) info.textContent = '';
      return;
    }
    var tokens = nq.split(' ').filter(Boolean), out = [];
    (d.entries || []).forEach(function (e) {
      if (window.MB_AREA && !MB_AREA.match(e)) return;
      var hay = norm([e.name, e.sub, e.spec, e.about, e.address, e.hours, catOf(d, e.cat).name, (e.phones || []).join(' '), e.whatsapp, e.price, e.area, e.rooms].join(' '));
      if (!tokens.every(function (t) { return hay.indexOf(t) > -1; })) return;
      var nn = norm(e.name);
      out.push({ e: e, s: nn.indexOf(nq) === 0 ? 0 : (nn.indexOf(nq) > -1 ? 1 : 2) });
    });
    out.sort(function (a, b) { return a.s - b.s || String(a.e.name).localeCompare(String(b.e.name), 'ar'); });
    var areaNow = (window.MB_AREA ? MB_AREA.get() : 'all');
    var areaPre = (areaNow !== 'all' && window.MB_AREA) ? MB_AREA.label(areaNow) + ' — ' : '';
    if (info) info.textContent = out.length ? (areaPre + (out.length === 1 ? 'نتيجة واحدة' : out.length + ' نتيجة')) : '';
    host.innerHTML = out.length
      ? out.slice(0, 80).map(function (x) { return entryCard(d, x.e); }).join('')
      : '<p class="jp-hint">مفيش نشاط بالاسم ده في الدليل.<br>لو انت صاحب النشاط، <a href="index.html#reg" style="color:#ffd75e">سجّله من هنا</a> وممكن نضيفه في نفس اليوم.</p>';
  }

  /* ---------------- الفورم ---------------- */
  function fillSelect(d, sel, placeholder) {
    if (!sel) return;
    var byCat = {};
    (d.entries || []).forEach(function (e) { (byCat[e.cat] = byCat[e.cat] || []).push(e); });
    var html = '<option value="">' + placeholder + '</option>';
    (d.categories || []).forEach(function (c) {
      var list = (byCat[c.id] || []).slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
      if (!list.length) return;
      html += '<optgroup label="' + esc(c.name) + '">' + list.map(function (e) {
        return '<option value="' + esc(e.id) + '">' + esc(e.name) + '</option>';
      }).join('') + '</optgroup>';
    });
    sel.innerHTML = html;
  }
  function entryById(d, id) { return (d.entries || []).filter(function (e) { return e.id === id; })[0] || null; }

  function currentBlock(d, e) {
    if (!e) return '';
    var rows = [
      ['الاسم', e.name], ['القسم', catOf(d, e.cat).name], ['الكود', e.id],
      ['الموبايل', (e.phones || []).join(' / ')], ['واتساب', e.whatsapp],
      ['العنوان', e.address], ['المواعيد', e.hours], ['نبذة', e.about]
    ].filter(function (r) { return r[1]; });
    return '<div class="jp-now">البيانات الحالية:<br>' + rows.map(function (r) {
      return '<b>' + esc(r[0]) + ':</b> ' + esc(r[1]);
    }).join('<br>') + '</div>';
  }

  function showPreview(msg) {
    var prev = $('jp-preview'), st = $('jp-status');
    if (prev) { prev.textContent = msg; prev.classList.add('on'); }
    if (st) st.textContent = '';
    return msg;
  }

  function bindEdit(d) {
    var form = $('jp-edit-form'); if (!form) return;
    var sel = $('jp-shop'), now = $('jp-now');
    fillSelect(d, sel, 'اختار النشاط بتاعك من القائمة');
    sel.addEventListener('change', function () {
      var e = entryById(d, sel.value);
      if (now) now.innerHTML = currentBlock(d, e);
      if (e) {
        var f = form.elements;
        if (f['phone1'] && !f['phone1'].value) f['phone1'].placeholder = (e.phones || [])[0] ? 'الحالي: ' + e.phones[0] : 'اكتب الرقم الجديد';
        if (f['hours'] && !f['hours'].value) f['hours'].placeholder = e.hours ? 'الحالي: ' + e.hours : 'مثال: من 9 ص لـ 10 م';
      }
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var err = $('jp-err'); if (err) err.textContent = '';
      var e = entryById(d, sel.value);
      if (!e) { if (err) err.textContent = 'اختار النشاط الأول من القائمة.'; return; }
      var f = form.elements, map = [
        ['name', 'الاسم'], ['phone1', 'الموبايل'], ['phone2', 'رقم تاني'], ['whatsapp', 'واتساب'],
        ['address', 'العنوان'], ['hours', 'المواعيد'], ['about', 'نبذة'], ['notes', 'ملاحظات']
      ], changes = [];
      map.forEach(function (m) {
        var v = f[m[0]] ? String(f[m[0]].value || '').trim() : '';
        if (v) changes.push(m[1] + ': ' + v);
      });
      if (!changes.length) { if (err) err.textContent = 'اكتب حاجة واحدة على الأقل محتاج تعدّلها.'; return; }
      if (!f['ok'] || !f['ok'].checked) { if (err) err.textContent = 'لازم توافق على الإقرار الأول — دوس على إقرار النشر وإخلاء المسؤولية تقراه'; return; }
      var msg = ['طلب تعديل بيانات نشاط في مباشر من أبوخليفة', '',
        'النشاط: ' + e.name, 'الكود: ' + e.id, 'القسم: ' + catOf(d, e.cat).name, '',
        'التعديلات المطلوبة:', changes.map(function (c) { return '- ' + c; }).join('\n'),
        '', ACK].join('\n');
      showPreview(msg);
      var link = $('jp-send');
      if (link) { link.href = wa(state.admin, msg); link.hidden = false; }
      var prev = $('jp-preview'); if (prev) prev.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    var copy = $('jp-copy');
    if (copy) copy.addEventListener('click', function () {
      var t = ($('jp-preview') || {}).textContent || '';
      if (!t) return;
      var done = function () { var s = $('jp-status'); if (s) s.textContent = 'اتنسخت. الصقها في أي مكان تحبه.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done).catch(done);
      else done();
    });
  }

  function bindRemove(d) {
    var form = $('jp-remove-form'); if (!form) return;
    var sel = $('jp-shop'), now = $('jp-now');
    fillSelect(d, sel, 'اختار النشاط من القائمة (أو اكتب اسمه تحت لو مش موجود)');
    sel.addEventListener('change', function () {
      var e = entryById(d, sel.value);
      if (now) now.innerHTML = currentBlock(d, e);
      var f = form.elements;
      if (e && f['phone'] && !f['phone'].value && (e.phones || [])[0]) f['phone'].value = e.phones[0];
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var err = $('jp-err'); if (err) err.textContent = '';
      var f = form.elements, e = entryById(d, sel.value);
      var name = e ? e.name : String((f['name'] && f['name'].value) || '').trim();
      if (!name) { if (err) err.textContent = 'اختار النشاط من القائمة أو اكتب اسمه.'; return; }
      var phone = digits(f['phone'] && f['phone'].value);
      if (phone.length < 8) { if (err) err.textContent = 'اكتب رقم الموبايل اللي نقدر نتأكد منه.'; return; }
      if (!f['ok'] || !f['ok'].checked) { if (err) err.textContent = 'لازم توافق على الجملة تحت قبل ما تبعت.'; return; }
      var reason = f['reason'] ? f['reason'].value : '';
      var notes = String((f['notes'] && f['notes'].value) || '').trim();
      var msg = ['طلب شيل بيانات من مباشر من أبوخليفة', '',
        'النشاط: ' + name,
        (e ? 'الكود: ' + e.id + '\nالقسم: ' + catOf(d, e.cat).name : 'الكود: مش في الدليل'),
        'السبب: ' + reason];
      if (notes) msg.push('ملاحظات: ' + notes);
      msg.push('رقم أأكد منه الطلب: ' + phone, '', CONSENT_REMOVE);
      msg = msg.join('\n');
      showPreview(msg);
      var link = $('jp-send');
      if (link) { link.href = wa(state.admin, msg); link.hidden = false; }
      var prev = $('jp-preview'); if (prev) prev.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    var copy = $('jp-copy');
    if (copy) copy.addEventListener('click', function () {
      var t = ($('jp-preview') || {}).textContent || '';
      if (!t) return;
      var done = function () { var s = $('jp-status'); if (s) s.textContent = 'اتنسخت. الصقها في أي مكان تحبه.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done).catch(done);
      else done();
    });
  }

  function bindSearch(d) {
    var input = $('jp-q'); if (!input) return;
    var t = null;
    var run = function () { doSearch(d, input.value); };
    input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 110); });
    input.addEventListener('search', run);
    var params = new URLSearchParams(location.search);
    var q = params.get('q');
    if (q) { input.value = q; }
    doSearch(d, input.value);
    input.focus({ preventScroll: true });
  }

  function start() {
    var want = $('jp-sections') || $('jp-q') || $('jp-edit-form') || $('jp-remove-form');
    if (!want) return;
    load().then(function (d) {
      if ($('jp-sections')) renderSections(d);
      if ($('jp-q')) bindSearch(d);
      if ($('jp-edit-form')) bindEdit(d);
      if ($('jp-remove-form')) bindRemove(d);
    }).catch(function () {
      var host = $('jp-sections') || $('jp-results');
      if (host) host.innerHTML = '<p class="jp-hint">مش قادرين نجيب البيانات دلوقتي. جرّب تحدّث الصفحة، أو <a href="index.html" style="color:#ffd75e">ارجع للرئيسية</a>.</p>';
    });
  }

  document.addEventListener('mb:area', function () {
    var q = document.getElementById('jp-q');
    if (q) q.dispatchEvent(new Event('input', { bubbles: true }));
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
