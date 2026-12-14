/* craftsmen.js — صفحة قسم «الحرفيين والمهن الحرة».
   قراءة بس: data/craftsmen.json (المجموعات والتخصصات) + data/directory.json (الحرفيين المسجلين).
   مفيش أي كتابة على الموقع، ومفيش أي تعديل على بيانات قسم تاني. قسم المقاولات منفصل تمامًا.
   في وضع المعاينة (?demo=1) بيقرا كمان data/craftsmen.demo.json — بيانات تجريبية مكتوب عليها «عينة تجريبية». */
(function () {
  'use strict';

  var S = { gid: null, idx: null, q: '', demo: false };
  var C = null, D = null, ENTRIES = [], ADMIN = '01006792727';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function digits(s) { return String(s == null ? '' : s).replace(/\D/g, ''); }
  function intl(p) { var n = digits(p); return n && n.charAt(0) === '0' ? '2' + n : n; }
  function waHref(num, text) { return 'https://wa.me/' + intl(num) + (text ? '?text=' + encodeURIComponent(text) : ''); }
  function telHref(p) { var n = digits(p); return n ? 'tel:+2' + n : 'tel:'; }
  function fmtPhone(p) { var n = digits(p); return n.length === 11 ? n.slice(0, 4) + ' ' + n.slice(4, 7) + ' ' + n.slice(7) : n; }

  /* نفس تسامح البحث في المنصة: همزات وتاء مربوطة ومدود */
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A').replace(/\u0624/g, '\u0648').replace(/\u0629/g, '\u0647')
      .replace(/[^0-9a-z\u0621-\u064A]+/g, ' ').trim();
  }

  function groupById(id) {
    if (!C || !C.groups) return null;
    for (var i = 0; i < C.groups.length; i++) if (C.groups[i].id === id) return C.groups[i];
    return null;
  }
  function inSection(e) {
    if (!e) return false;
    var ok = { craftsmen: 1, crafts: 1 };   /* crafts = القسم القديم اللي اتدمج في القسم ده */
    if (ok[e.cat]) return true;
    return Array.isArray(e.cats) && e.cats.some(function (c) { return ok[c]; });
  }
  function forSpec(gname, spec) { return ENTRIES.filter(function (e) { return e.spec === gname && e.craft === spec; }); }
  function countGroup(g) {
    var n = 0;
    ENTRIES.forEach(function (e) { if (e.spec === g.name) n++; });
    return n;
  }
  function totalSpecs() { return (C.groups || []).reduce(function (a, g) { return a + (g.items || []).length; }, 0); }

  /* ---------- الشاشة الأولى: ١٣ مجموعة ---------- */
  function viewGroups() {
    var html = '<div class="cm-grid">';
    html += C.groups.map(function (g) {
      var n = countGroup(g);
      return '<a class="cm-card" href="#/g/' + esc(g.id) + '">' +
        '<span class="cm-ic"><img src="assets/img/cat/' + esc(g.ic) + '.svg" alt="" width="30" height="30" loading="lazy"></span>' +
        '<span class="cm-nm">' + esc(g.name) + '</span>' +
        '<span class="cm-meta"><span class="cm-n">' + g.items.length + '</span> تخصص' +
          (n ? ' · <span class="cm-n">' + n + '</span> حرفي' : '') + '</span>' +
        '</a>';
    }).join('');
    html += '</div>';
    return html;
  }

  /* ---------- شاشة المجموعة: التخصصات اللي تحتها ---------- */
  function viewGroup(g) {
    var html = '<a class="cm-back" href="#/">‹ كل المجموعات</a>' +
      '<div class="cm-ghead"><span class="cm-gic"><img src="assets/img/cat/' + esc(g.ic) + '.svg" alt="" width="28" height="28" loading="lazy"></span>' +
      '<div><h2>' + esc(g.name) + '</h2><p>' + g.items.length + ' تخصص · ' + countGroup(g) + ' حرفي مسجل</p></div></div>' +
      '<ul class="cm-specs">';
    html += g.items.map(function (p, i) {
      var n = forSpec(g.name, p).length;
      return '<li><a href="#/g/' + esc(g.id) + '/' + i + '">' + esc(p) +
        '<span class="cm-arrow">‹</span>' +
        '<span class="cm-cnt' + (n ? '' : ' zero') + '">' + (n ? n : 'لسه') + '</span></a></li>';
    }).join('');
    html += '</ul>';
    return html;
  }

  function crCard(e) {
    var facts = [];
    if (e.exp) facts.push('<span class="cm-fact">خبرة ' + esc(e.exp) + ' سنة</span>');
    if (e.basis) facts.push('<span class="cm-fact">' + esc(e.basis) + '</span>');
    if (e.homes === true) facts.push('<span class="cm-fact">بيجي للبيت</span>');
    if (e.coverage) facts.push('<span class="cm-fact">بيشتغل في: ' + esc(e.coverage) + '</span>');
    var acts = '';
    (e.phones || []).filter(Boolean).forEach(function (p) {
      acts += '<a href="' + esc(telHref(p)) + '">اتصل <bdi dir="ltr">' + esc(fmtPhone(p)) + '</bdi></a>';
    });
    if (e.whatsapp) acts += '<a class="wa" href="' + esc(waHref(e.whatsapp, 'السلام عليكم، جاي من مباشر من أبوخليفة')) + '" target="_blank" rel="noopener">واتساب</a>';
    var letter = String(e.name || '').trim().charAt(0) || '•';
    var av = e.logo
      ? '<span class="cm-av has-img"><img src="' + esc(e.logo) + '" alt="' + esc('لوجو ' + e.name) + '" loading="lazy" decoding="async"></span>'
      : '<span class="cm-av">' + esc(letter) + '</span>';
    return '<div class="cm-cr">' + (e.test ? '<div class="cm-rib">عينة تجريبية</div>' : '') +
      '<div class="cm-cr-top">' + av +
      '<div><h3>' + esc(e.name) + '</h3><span class="cm-tag">' + esc(e.craft || '') + '</span></div></div>' +
      (e.zone ? '<p class="cm-zone">' + esc(e.zone) + '</p>' : '') +
      (e.about ? '<p>' + esc(e.about) + '</p>' : '') +
      (facts.length ? '<div class="cm-facts">' + facts.join('') + '</div>' : '') +
      (acts ? '<div class="cm-acts">' + acts + '</div>' : '') +
      '</div>';
  }

  /* ---------- شاشة التخصص ---------- */
  function viewSpec(g, idx) {
    var p = g.items[idx];
    var list = forSpec(g.name, p);
    var html = '<a class="cm-back" href="#/g/' + esc(g.id) + '">‹ ' + esc(g.name) + '</a>' +
      '<h2 class="cm-stitle">' + esc(p) + '</h2>';
    if (list.length) {
      html += list.map(crCard).join('');
    } else {
      html += '<div class="cm-empty"><img class="cm-eic" src="assets/img/cat/engineers.svg" alt="" width="44" height="44">' +
        '<h3>لسه مفيش حرفي مسجل في «' + esc(p) + '»</h3>' +
        '<p>أول ما حرفي في التخصص ده يسجل، هيظهر هنا بأرقامه ومناطق شغله.<br>لو انت حرفي في التخصص ده، سجّل بياناتك وهنراجعها قبل النشر.</p>' +
        '<button type="button" class="jp-btn sm" data-reg="' + esc(g.id) + '|' + idx + '">سجّل مهنتك في «' + esc(p) + '»</button></div>';
    }
    return html;
  }

  /* ---------- نتايج البحث ---------- */
  function viewSearch(q) {
    var words = q.split(' ').filter(Boolean);
    var hits = [];
    C.groups.forEach(function (g) {
      g.items.forEach(function (p, i) {
        var hay = norm(g.name + ' ' + p);
        if (words.every(function (w) { return hay.indexOf(w) !== -1; })) hits.push({ g: g, p: p, i: i });
      });
    });
    if (!hits.length) {
      return '<div class="cm-empty"><img class="cm-eic" src="assets/img/cat/other.svg" alt="" width="44" height="44"><h3>مفيش تخصص بالاسم ده</h3>' +
        '<p>جرّب كلمة تانية، أو اختار من المجموعات الـ' + C.groups.length + '.</p>' +
        '<button type="button" class="jp-btn sm" data-clear="1">✕ شيل البحث</button></div>';
    }
    return '<a class="cm-back" href="#/" data-clear="1">‹ كل المجموعات</a>' +
      '<p class="cm-crumb">' + hits.length + ' تخصص مطابق لـ «' + esc(q) + '»</p>' +
      '<ul class="cm-specs">' + hits.map(function (h) {
        var n = forSpec(h.g.name, h.p).length;
        return '<li><a href="#/g/' + esc(h.g.id) + '/' + h.i + '">' + esc(h.p) +
          '<span class="cm-crumb" style="margin:0 0 0 8px;font-size:.7rem">' + esc(h.g.name) + '</span>' +
          '<span class="cm-arrow">‹</span><span class="cm-cnt' + (n ? '' : ' zero') + '">' + (n ? n : 'لسه') + '</span></a></li>';
      }).join('') + '</ul>';
  }

  function render() {
    if (!C || !C.groups) return;
    var view = $('cm-view');
    var g = S.gid ? groupById(S.gid) : null;
    if (S.q) {
      view.innerHTML = viewSearch(S.q);
    } else if (g && S.idx != null && g.items[S.idx] !== undefined) {
      view.innerHTML = viewSpec(g, S.idx);
    } else if (g) {
      view.innerHTML = viewGroup(g);
    } else {
      view.innerHTML = viewGroups();
    }
    var sum = $('cm-summary');
    if (sum) {
      sum.innerHTML = '<b>' + C.groups.length + '</b> مجموعة · <b>' + totalSpecs() + '</b> تخصص · <b>' + ENTRIES.length + '</b> حرفي مسجل' +
        (S.demo ? ' · <span style="color:#ffd75e">وضع معاينة ببيانات تجريبية</span>' : '');
    }
    var q = $('cm-q');
    if (q && S.q && q.value !== S.q) q.value = S.q;
  }

  /* ---------- التنقل ---------- */
  function route(scroll) {
    var h = String(location.hash || '').replace(/^#/, '');
    var m = h.match(/^\/g\/([A-Za-z0-9_-]+)(?:\/(\d+))?$/);
    if (m) { S.gid = m[1]; S.idx = m[2] === undefined ? null : parseInt(m[2], 10); }
    else { S.gid = null; S.idx = null; }
    render();
    if (scroll !== false) window.scrollTo(0, 0);
  }

  /* ---------- الاستمارة ---------- */
  function fillSelects() {
    var gs = $('cm-f-group'), ss = $('cm-f-spec');
    if (!gs || !ss) return;
    gs.innerHTML = '<option value="">اختار المجموعة</option>' + C.groups.map(function (g) {
      return '<option value="' + esc(g.id) + '">' + esc(g.name) + '</option>';
    }).join('');
    ss.innerHTML = '<option value="">اختار التخصص</option>';
    gs.addEventListener('change', function () {
      var g = groupById(gs.value);
      ss.innerHTML = '<option value="">اختار التخصص</option>' + (g ? g.items.map(function (p) {
        return '<option value="' + esc(p) + '">' + esc(p) + '</option>';
      }).join('') : '');
    });
  }

  function prefill(gid, idx) {
    var g = groupById(gid);
    if (!g) return;
    var gs = $('cm-f-group'), ss = $('cm-f-spec');
    gs.value = g.id;
    gs.dispatchEvent(new Event('change'));
    ss.value = g.items[idx] || '';
    var reg = $('cm-reg');
    if (reg) reg.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function regMessage(f) {
    var lines = [];
    lines.push('تسجيل حرفي في قسم «الحرفيين والمهن الحرة» — مباشر من أبوخليفة');
    lines.push('');
    lines.push('الاسم: ' + f.name);
    lines.push('المهنة والتخصص: ' + f.group + ' — ' + f.spec);
    lines.push('رقم الهاتف: ' + f.phone);
    lines.push('منطقة العمل: ' + f.zone);
    lines.push('اليومية أم المقاولة: ' + f.basis);
    lines.push('خدمة منزلية: ' + f.homes);
    if (f.exp) lines.push('سنوات الخبرة: ' + f.exp);
    lines.push('صور من أعماله: ' + (f.photos ? 'هبعت ' + f.photos + ' صورة على واتساب' : 'هبعتهم على واتساب'));
    lines.push('');
    lines.push('أوافق إن المنصة تنشر بياناتي (الاسم، المهنة، الأرقام، المنطقة، الخبرة، الصور) بعد المراجعة، وأعرف إن ليا الحق أطلب تعديلها أو شيلها في أي وقت.');
    return lines.join('\n');
  }

  function bindForm() {
    var form = $('cm-form');
    if (!form) return;
    var err = $('cm-err'), prev = $('cm-prev'), send = $('cm-send'), done = $('cm-done');
    var photos = $('cm-f-photos'), note = $('cm-f-photos-note');
    var cnt = $('cm-photo-cnt');
    if (photos) photos.addEventListener('change', function () {
      var n = photos.files ? photos.files.length : 0;
      if (cnt) cnt.textContent = n ? 'اخترت ' + n + ' صورة' : 'لسه مختارتش صور';
      if (note) note.textContent = n ? 'هنطلبهم منك على واتساب بعد ما تبعت البيانات.' : 'وهنطلبهم منك على واتساب بعد ما تبعت البيانات.';
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var g = groupById(form.elements.group.value);
      var f = {
        name: (form.elements.name.value || '').trim(),
        group: g ? g.name : '',
        spec: form.elements.spec.value || '',
        phone: digits(form.elements.phone.value),
        zone: (form.elements.zone.value || '').trim(),
        basis: (form.querySelector('input[name="basis"]:checked') || {}).value || '',
        homes: (form.querySelector('input[name="homes"]:checked') || {}).value || '',
        photos: photos && photos.files ? photos.files.length : 0,
        exp: (form.elements.exp.value || '').trim()
      };
      err.textContent = '';
      if (!f.name) { err.textContent = 'اكتب اسم الحرفي.'; return; }
      if (!f.group || !f.spec) { err.textContent = 'اختار المجموعة والتخصص.'; return; }
      if (f.phone.length < 8) { err.textContent = 'اكتب رقم هاتف صحيح.'; return; }
      if (!f.zone) { err.textContent = 'اكتب منطقة العمل.'; return; }
      if (!f.basis) { err.textContent = 'اختار: باليومية أم بالمقاولة؟'; return; }
      if (!f.homes) { err.textContent = 'اختار: هل يقدم خدمة منزلية؟'; return; }
      if (!form.elements.ok.checked) { err.textContent = 'لازم توافق على النشر قبل ما تبعت.'; return; }
      var msg = regMessage(f);
      prev.textContent = msg;
      prev.hidden = false;
      send.href = waHref(ADMIN, msg);
      send.hidden = false;
      done.hidden = true;
      send.onclick = function () { setTimeout(function () { done.hidden = false; }, 400); };
    });
  }

  function getJson(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  function start() {
    if (!$('cm-view')) return;
    var p = new URLSearchParams(location.search);
    S.demo = p.get('demo') === '1';
    if (S.demo && $('cm-demo')) $('cm-demo').hidden = false;
    if (p.get('q')) S.q = norm(p.get('q'));

    var reqs = [getJson('preview/data/craftsmen.json'), getJson('preview/data/directory.json'), getJson('preview/data/data.json')];
    if (S.demo) reqs.push(getJson('preview/data/craftsmen.demo.json'));

    Promise.all(reqs).then(function (res) {
      C = res[0] || { groups: [] };
      D = res[1] || { entries: [] };
      var settings = (res[2] && res[2].settings) || {};
      if (settings.phone1) ADMIN = settings.phone1;
      ENTRIES = (D.entries || []).filter(inSection);
      if (S.demo && res[3] && res[3].entries) ENTRIES = ENTRIES.concat(res[3].entries);
      fillSelects();
      bindForm();
      route(false);
    }).catch(function () {
      $('cm-view').innerHTML = '<p class="jp-hint">مش قادرين نجيب البيانات دلوقتي. جرّب تحدّث الصفحة.</p>';
    });

    var q = $('cm-q');
    if (q) {
      var t = null;
      q.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () {
          S.q = norm(q.value);
          if (S.q) { location.hash = '#/'; }
          render();
        }, 120);
      });
    }

    window.addEventListener('hashchange', function () { route(); });

    document.addEventListener('click', function (ev) {
      var reg = ev.target.closest && ev.target.closest('[data-reg]');
      if (reg) {
        var parts = reg.getAttribute('data-reg').split('|');
        prefill(parts[0], parseInt(parts[1], 10));
        return;
      }
      var clr = ev.target.closest && ev.target.closest('[data-clear]');
      if (clr) {
        S.q = '';
        if (q) q.value = '';
        if (clr.tagName === 'BUTTON') { render(); return; }
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
