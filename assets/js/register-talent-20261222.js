/* register-talent-20261222.js — نموذج تسجيل موهبة (٥ خطوات) — المرحلة ٢.
   مفيش أي تخزين على الموقع: البيانات بتتحول لرسالة واتساب على إدارة المنصة بس.
   تحت ١٨ سنة: موافقة ولي الأمر إلزامية، وبيانات التواصل مبتظهرش على المنصة أبدًا. */
(function () {
  'use strict';

  var ADMIN = '201287796297';
  var NL = String.fromCharCode(10);
  var TOTAL = 5;
  var step = 1;
  var cats = [];

  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function checked(id) { var e = $(id); return !!(e && e.checked); }
  var ARD = { '\u0660': '0', '\u0661': '1', '\u0662': '2', '\u0663': '3', '\u0664': '4', '\u0665': '5', '\u0666': '6', '\u0667': '7', '\u0668': '8', '\u0669': '9', '\u06F0': '0', '\u06F1': '1', '\u06F2': '2', '\u06F3': '3', '\u06F4': '4', '\u06F5': '5', '\u06F6': '6', '\u06F7': '7', '\u06F8': '8', '\u06F9': '9' };
  function latin(s) { return String(s == null ? '' : s).replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (c) { return ARD[c] || c; }); }
  function digits(s) { return latin(s).replace(/[^0-9]/g, ''); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* تاريخ الميلاد: يوم (أرقام) + شهر (قائمة) + سنة (أرقام) — بيتقبل أرقام عربية أو إنجليزية.
     تحت الخانة بيظهر التاريخ بالعربي كامل (١٥ مارس ٢٠٠٥)، ولو ناقص أو مش منطقي بيظهر سطر أحمر. */
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function arDigits(n) { return String(n).replace(/[0-9]/g, function (c) { return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.charAt(+c); }); }
  function birthParts() {
    return {
      d: parseInt(digits(val('rt-birth-d')), 10) || 0,
      m: parseInt(val('rt-birth-m'), 10) || 0,
      y: parseInt(digits(val('rt-birth-y')), 10) || 0
    };
  }
  function parseBirth() {
    var p = birthParts();
    if (!p.d || !p.m || !p.y) return null;
    if (p.y < 1900 || p.y > new Date().getFullYear()) return null;
    if (p.m < 1 || p.m > 12) return null;
    var dim = new Date(p.y, p.m, 0).getDate();
    if (p.d < 1 || p.d > dim) return null;
    if (new Date(p.y, p.m - 1, p.d).getTime() > Date.now()) return null;
    return p;
  }
  function birthText() { var b = parseBirth(); return b ? (pad2(b.d) + '/' + pad2(b.m) + '/' + b.y) : ''; }
  function birthLong() { var b = parseBirth(); return b ? (arDigits(b.d) + ' ' + MONTHS[b.m - 1] + ' ' + arDigits(b.y)) : ''; }
  function ageFromBirth() {
    var b = parseBirth();
    if (!b) return 0;
    var n = new Date(), a = n.getFullYear() - b.y;
    if (n.getMonth() + 1 < b.m || (n.getMonth() + 1 === b.m && n.getDate() < b.d)) a--;
    return a;
  }
  var ageAuto = false, settingAge = false;
  function birthUI() {
    var out = $('rt-birth-out'), err = $('rt-birth-err'), p = birthParts();
    var b = parseBirth();
    if (out) { out.textContent = b ? birthLong() : ''; out.style.display = b ? 'block' : 'none'; }
    var partial = !!(p.d || p.m || p.y);
    if (err) err.style.display = (partial && !b) ? 'block' : 'none';
    var d = $('rt-birth-d'), y = $('rt-birth-y');
    if (d) d.setAttribute('aria-invalid', (partial && !b) ? 'true' : 'false');
    if (y) y.setAttribute('aria-invalid', (partial && !b) ? 'true' : 'false');
    if (b) {
      var ageEl = $('rt-age');
      if (ageEl && (ageAuto || !ageEl.value.trim())) {
        settingAge = true;
        ageEl.value = String(ageFromBirth());
        ageAuto = true;
        settingAge = false;
      }
    }
    guardianCheck();
    return !!b;
  }
  /* السن المعتمد: من تاريخ الميلاد لو مكتمل وصحيح، وإلا من خانة السن */
  function ageNow() {
    var a = ageFromBirth();
    if (a > 0) return a;
    return parseInt(digits(val('rt-age')), 10) || 0;
  }
  function isHttp(u) { return u.indexOf('http://') === 0 || u.indexOf('https://') === 0; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function adminNumber() {
    try {
      fetch('data/data.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var p = d && d.settings && (d.settings.waLink || d.settings.phone1);
          var n = digits(p);
          if (n) { if (n.indexOf('00') === 0) n = n.slice(2); if (n.charAt(0) === '0') n = '2' + n; ADMIN = n; }
        })
        .catch(function () { });
    } catch (e) { }
  }

  function loadCats() {
    var sel = $('rt-cat');
    if (!sel) return;
    fetch('data/talents.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        cats = (d && d.categories) || [];
        var html = '<option value="">اختر التصنيف</option>';
        cats.forEach(function (c) { html += '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; });
        sel.innerHTML = html;
      })
      .catch(function () { });
  }

  function fillSubs() {
    var cat = val('rt-cat');
    var sub = $('rt-sub');
    if (!sub) return;
    var found = null;
    for (var i = 0; i < cats.length; i++) if (cats[i].id === cat) found = cats[i];
    var subs = (found && found.subs) || [];
    var html = '<option value="">مش محدد</option>';
    subs.forEach(function (s) { html += '<option value="' + esc(s) + '">' + esc(s) + '</option>'; });
    sub.innerHTML = html;
  }

  function guardianCheck() {
    var age = ageNow();
    var box = $('rt-guardian');
    if (!box) return;
    var minor = age > 0 && age < 18;
    box.hidden = !minor;
    var note = $('rt-minor-note');
    if (note) note.hidden = !minor;
  }

  function fail(id, msg) {
    var e = $('rt-err');
    if (e) { e.textContent = msg; e.className = 'tl-err on'; }
    var f = $(id);
    if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return false;
  }
  function clearErr() {
    var e = $('rt-err');
    if (e) { e.textContent = ''; e.className = 'tl-err'; }
  }

  function validate(n) {
    clearErr();
    if (n === 1) {
      if (val('rt-name').length < 3) return fail('rt-name', 'اكتب الاسم بالكامل (٣ حروف على الأقل).');
      var bp = birthParts();
      if ((bp.d || bp.m || bp.y) && !parseBirth()) {
        birthUI();
        return fail('rt-birth-d', 'تاريخ الميلاد مش مكتمل أو مش منطقي — راجع اليوم والشهر والسنة.');
      }
      birthUI();
      var age = ageNow();
      if (!age || age < 5 || age > 90) return fail('rt-age', 'اكتب السن بالأرقام (من ٥ لـ ٩٠).');
      if (!val('rt-area')) return fail('rt-area', 'اكتب القرية أو المنطقة.');
      var ph = digits(val('rt-phone'));
      if (ph.length < 11 || ph.indexOf('01') !== 0) return fail('rt-phone', 'رقم الموبايل لازم ١١ رقم ويبدأ بـ 01.');
      var em = val('rt-email');
      if (em && em.indexOf('@') < 1) return fail('rt-email', 'الإيميل مش مظبوط.');
    }
    if (n === 2) {
      if (!val('rt-talent')) return fail('rt-talent', 'اكتب اسم الموهبة.');
      if (!val('rt-cat')) return fail('rt-cat', 'اختر التصنيف.');
      if (val('rt-desc').length < 15) return fail('rt-desc', 'اكتب وصف للموهبة (١٥ حرف على الأقل).');
      if (!val('rt-level')) return fail('rt-level', 'اختر مستوى المهارة.');
    }
    if (n === 3) {
      var urls = ['rt-video', 'rt-page', 'rt-fb', 'rt-ig', 'rt-yt', 'rt-tiktok'];
      for (var i = 0; i < urls.length; i++) {
        var u = val(urls[i]);
        if (u && !isHttp(u)) return fail(urls[i], 'اللينك لازم يبدأ بـ https://');
      }
    }
    if (n === 5) {
      if (!checked('rt-ok-privacy')) return fail('rt-ok-privacy', 'لازم توافق على الشروط والخصوصية.');
      if (!checked('rt-ok-publish')) return fail('rt-ok-publish', 'لازم توافق على نشر الملف بعد المراجعة.');
      if (!checked('rt-ok-own')) return fail('rt-ok-own', 'لازم تقر إن البيانات والصور ملكك.');
      var age2 = ageNow();
      if (age2 > 0 && age2 < 18) {
        if (val('rt-g-name').length < 3) return fail('rt-g-name', 'اكتب اسم ولي الأمر.');
        var gp = digits(val('rt-g-phone'));
        if (gp.length < 11 || gp.indexOf('01') !== 0) return fail('rt-g-phone', 'رقم ولي الأمر لازم ١١ رقم ويبدأ بـ 01.');
        if (!checked('rt-g-ok')) return fail('rt-g-ok', 'لازم موافقة ولي الأمر على النشر.');
      }
    }
    return true;
  }

  function sampleBlock() {
    var d = document.createElement('div');
    d.className = 'rt-sample';
    d.innerHTML = '<div class="frow"><label>عنوان النموذج</label><input class="s-title" placeholder="مثال: قصيدة الغربة"></div>' +
      '<div class="frow"><label>النص (لحد ١٢٠٠ حرف)</label><textarea class="s-text" rows="4" maxlength="1200" placeholder="اكتب النص هنا"></textarea></div>' +
      '<button type="button" class="rt-del">امسح النموذج</button>';
    var del = d.querySelector('.rt-del');
    if (del) del.addEventListener('click', function () { d.parentNode.removeChild(d); });
    return d;
  }
  function addSample() {
    var box = $('rt-samples');
    if (!box || box.children.length >= 3) return;
    box.appendChild(sampleBlock());
  }
  function collectSamples() {
    var box = $('rt-samples');
    var out = [];
    if (!box) return out;
    Array.prototype.forEach.call(box.querySelectorAll('.rt-sample'), function (d) {
      var t = d.querySelector('.s-title'), x = d.querySelector('.s-text');
      var text = x ? String(x.value || '').trim() : '';
      if (!text) return;
      out.push({ title: t ? String(t.value || '').trim() : '', text: text.slice(0, 1200) });
    });
    return out;
  }

  function catLabel(id) {
    for (var i = 0; i < cats.length; i++) if (cats[i].id === id) return cats[i].name;
    return id;
  }
  function yn(id) { return checked(id) ? 'أيوه' : 'لأ'; }
  function line(arr, label, v) { if (v) arr.push(label + ': ' + v); }

  function buildMsg(compact) {
    var L = [];
    L.push('تسجيل موهبة جديدة — مواهب بلدنا');
    L.push('------------------------------');
    L.push('الاسم: ' + (val('rt-name') || '-'));
    L.push('السن: ' + (val('rt-age') || '-'));
    if (birthText()) L.push('تاريخ الميلاد: ' + birthText() + ' — ' + birthLong());
    line(L, 'النوع', val('rt-gender'));
    L.push('المنطقة: ' + (val('rt-area') || '-'));
    L.push('الموبايل: ' + (val('rt-phone') || '-'));
    line(L, 'واتساب', val('rt-wa'));
    line(L, 'الإيميل', val('rt-email'));
    L.push('');
    L.push('الموهبة: ' + (val('rt-talent') || '-'));
    L.push('التصنيف: ' + (val('rt-cat') ? catLabel(val('rt-cat')) : '-'));
    line(L, 'التخصص', val('rt-sub'));
    L.push('الوصف: ' + (val('rt-desc') || '-'));
    L.push('المستوى: ' + (val('rt-level') || '-'));
    line(L, 'سنين الخبرة', val('rt-years'));
    line(L, 'جوائز وشهادات', val('rt-awards'));
    line(L, 'شارك في فعاليات قبل كده', val('rt-past'));
    L.push('');
    var links = [];
    line(links, 'فيديو', val('rt-video'));
    line(links, 'صفحة شخصية', val('rt-page'));
    line(links, 'فيسبوك', val('rt-fb'));
    line(links, 'إنستجرام', val('rt-ig'));
    line(links, 'يوتيوب', val('rt-yt'));
    line(links, 'تيك توك', val('rt-tiktok'));
    if (links.length) { L.push('روابط:'); for (var i = 0; i < links.length; i++) L.push('  ' + links[i]); }
    line(L, 'وصف الأعمال', val('rt-works'));
    var smp = collectSamples();
    if (smp.length) {
      L.push('');
      if (compact) {
        /* الرسالة طويلة قوي على لينك واتساب: بنبعت العناوين بس، والنص الكامل بيتبعت في المحادثة */
        L.push('نماذج من الأعمال (' + smp.length + ') — النصوص الكاملة هتتبعت في المحادثة:');
        for (var k2 = 0; k2 < smp.length; k2++) L.push('  - ' + (smp[k2].title || ('نموذج ' + (k2 + 1))));
      } else {
        L.push('نماذج من الأعمال (' + smp.length + '):');
        for (var k = 0; k < smp.length; k++) {
          L.push('  - ' + (smp[k].title || ('نموذج ' + (k + 1))));
          L.push('    ' + smp[k].text.split(NL).join(NL + '    '));
        }
      }
    }
    L.push('');
    L.push('الفرص:');
    L.push('  متاحة للعمل: ' + yn('rt-work'));
    L.push('  خدمات مدفوعة: ' + yn('rt-paid'));
    L.push('  خدمات تطوعية: ' + yn('rt-volunteer'));
    L.push('  بتقبل فعاليات: ' + yn('rt-events'));
    L.push('  بتقبل مسابقات: ' + yn('rt-contest'));
    L.push('  بتقدم تدريب: ' + yn('rt-training'));
    L.push('  بتقبل عمل عن بعد: ' + yn('rt-remote'));
    line(L, 'نطاق العمل', val('rt-scope'));
    line(L, 'وسيلة التواصل المفضلة', val('rt-pref'));
    L.push('');
    L.push('الخصوصية والموافقات:');
    L.push('  موافق على الشروط والخصوصية: ' + yn('rt-ok-privacy'));
    L.push('  موافق على نشر الملف بعد المراجعة: ' + yn('rt-ok-publish'));
    L.push('  مقر إن البيانات والصور ملكي: ' + yn('rt-ok-own'));
    L.push('  موافق إن رقمي للإدارة بس ومش بيتنشر على المنصة: ' + yn('rt-ok-contact'));
    var age = ageNow();
    if (age > 0 && age < 18) {
      L.push('');
      L.push('ولي الأمر (الموهبة تحت ١٨):');
      L.push('  الاسم: ' + (val('rt-g-name') || '-'));
      L.push('  الموبايل: ' + (val('rt-g-phone') || '-'));
      L.push('  موافق على النشر: ' + yn('rt-g-ok'));
    }
    L.push('');
    L.push('الصور: هبعت صور الأعمال على واتساب بعد الرسالة دي، واسمي مكتوب معاها.');
    return L.join(NL);
  }

  function refreshPreview() {
    var box = $('rt-prev');
    var btn = $('rt-send-link');
    if (!box || !btn) return;
    var msg = buildMsg(false);
    /* لينك واتساب: لو الرسالة طويلة زيادة بنقص نص النماذج ونسيب العناوين */
    if (encodeURIComponent(msg).length > 5500) msg = buildMsg(true);
    box.textContent = msg;
    btn.setAttribute('href', 'https://wa.me/' + ADMIN + '?text=' + encodeURIComponent(msg));
  }

  function show(n) {
    step = n;
    Array.prototype.forEach.call(document.querySelectorAll('.rt-step'), function (s) {
      s.hidden = String(s.getAttribute('data-step')) !== String(n);
    });
    var lbl = $('rt-step-lbl');
    if (lbl) lbl.textContent = 'خطوة ' + n + ' من ' + TOTAL;
    var bar = $('rt-bar');
    if (bar) bar.style.width = Math.round((n / TOTAL) * 100) + '%';
    var back = $('rt-back');
    if (back) back.hidden = n === 1;
    var next = $('rt-next');
    if (next) next.hidden = n === TOTAL;
    var send = $('rt-send-link');
    if (send) send.hidden = n !== TOTAL;
    guardianCheck();
    if (n === TOTAL) refreshPreview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function init() {
    if (!$('rt-form')) return;
    adminNumber();
    loadCats();
    show(1);

    var next = $('rt-next');
    if (next) next.addEventListener('click', function () {
      if (!validate(step)) return;
      if (step < TOTAL) show(step + 1);
    });
    var back = $('rt-back');
    if (back) back.addEventListener('click', function () { if (step > 1) show(step - 1); });

    addSample();
    var addBtn = $('rt-add-sample');
    if (addBtn) addBtn.addEventListener('click', addSample);
    var cat = $('rt-cat');
    if (cat) cat.addEventListener('change', fillSubs);
    var age = $('rt-age');
    if (age) age.addEventListener('input', function () { if (!settingAge) ageAuto = false; guardianCheck(); });
    /* تاريخ الميلاد: فحص فوري مع كل كتابة أو اختيار */
    ['rt-birth-d', 'rt-birth-m', 'rt-birth-y'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', birthUI);
      el.addEventListener('change', birthUI);
      el.addEventListener('blur', birthUI);
    });

    var form = $('rt-form');
    form.addEventListener('submit', function (ev) { ev.preventDefault(); });
    var send = $('rt-send-link');
    if (send) send.addEventListener('click', function (ev) {
      for (var n = 1; n <= TOTAL; n++) {
        if (!validate(n)) { ev.preventDefault(); show(n); return; }
      }
      refreshPreview();
    });

    var inputs = form.querySelectorAll('input, select, textarea');
    Array.prototype.forEach.call(inputs, function (el) {
      el.addEventListener('change', function () { if (step === TOTAL) refreshPreview(); });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
