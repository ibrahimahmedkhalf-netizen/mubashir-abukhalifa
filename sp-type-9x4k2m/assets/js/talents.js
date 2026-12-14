/* talents.js — قسم «مواهب بلدنا»: تجميع بيانات الموهبة/الحرفة وفتح واتساب الإدارة.
   مفيش أي تخزين: البيانات مش بتتحفظ على الموقع ولا في الملفات العامة،
   بتروح رسالة واتساب على رقم إدارة مباشر من أبوخليفة بس. */
(function () {
  'use strict';

  var ADMIN_FALLBACK = '201006792727';
  var admin = ADMIN_FALLBACK;

  /* أسماء المهن الاحتياطية لو ملف الحرفيين مفتحش */
  var FALLBACK_PROFS = {
    'حرف البناء والتشطيبات': ['بناء', 'مبلط سيراميك وبورسلين', 'محارة وبياض', 'نقاش ودهانات', 'معلم جبس', 'فني جبس بورد', 'فني ديكورات', 'فني رخام', 'فني عزل أسطح'],
    'النجارة والأخشاب': ['نجار مسلح', 'نجار موبيليا', 'نجار باب وشباك', 'فني ألوميتال', 'فني UPVC'],
    'الكهرباء والطاقة': ['كهربائي منازل', 'كهربائي مباني', 'فني لوحات كهرباء'],
    'السباكة والتكييف': ['سباك تأسيس', 'سباك تشطيب', 'فني تكييف وتبريد', 'فني تسليك مجاري'],
    'الحدادة والمعادن': ['حداد مسلح', 'حداد أبواب وشبابيك', 'حداد كريتال'],
    'السيارات والمركبات': ['ميكانيكي سيارات', 'كهربائي سيارات', 'سمكري سيارات', 'دوكو سيارات'],
    'الخياطة والملابس': ['ترزي رجالي', 'ترزي حريمي'],
    'الحرف اليدوية والإنتاج': ['صانع مشغولات خشبية', 'صانع فخار'],
    'الزراعة والري': ['فني شبكات ري', 'عامل زراعي'],
    'الصيانة والخدمات المنزلية': ['فني كهرباء منزلية', 'فني سباكة منزلية', 'عامل نظافة'],
    'الحلاقة والتجميل': ['حلاق رجالي', 'كوافير حريمي'],
    'المهن الفنية والتقنية': ['فني كمبيوتر', 'فني موبايلات'],
    'خدمات النقل والأعمال الميدانية': ['سائق نقل ثقيل', 'سائق نقل عفش']
  };

  function intl(p) {
    var n = String(p || '').replace(/\D/g, '');
    if (!n) return '';
    if (n.indexOf('00') === 0) n = n.slice(2);
    if (n.charAt(0) === '0') n = '2' + n;
    return n;
  }

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? String(el.value || '').trim() : ''; }
  function typeVal() {
    var el = document.querySelector('#tab-talents input[name="tl-type"]:checked');
    return el ? el.value : '';
  }
  function isCraft() { return typeVal() === 'حرفيين'; }

  /* رقم الإدارة من نفس مصدر بيانات الموقع (data/data.json → settings.phone1) */
  function loadAdmin() {
    try {
      fetch('data/data.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var p = d && d.settings && d.settings.phone1;
          if (intl(p)) { admin = intl(p); refresh(); }
        })
        .catch(function () { });
    } catch (e) { }
  }

  /* قائمة المهن من ملف الحرفيين نفسه (data/craftsmen.json) — نفس قائمة المنصة،
     فأي مهنة تتضاف هناك بتظهر هنا لوحدها */
  function fillProfs(groups) {
    var sel = $('tl-prof');
    if (!sel) return;
    var html = '<option value="">— اختار المهنة —</option>';
    groups.forEach(function (g) {
      if (!g || !g.items || !g.items.length) return;
      html += '<optgroup label="' + String(g.name || '').replace(/"/g, '&quot;') + '">';
      g.items.forEach(function (it) {
        var v = String(it).replace(/"/g, '&quot;');
        html += '<option value="' + v + '">' + v + '</option>';
      });
      html += '</optgroup>';
    });
    html += '<option value="مهنة تانية (هكتبها بنفسي)">مهنة تانية (هكتبها بنفسي)</option>';
    sel.innerHTML = html;
  }

  function loadProfs() {
    try {
      fetch('data/craftsmen.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (d && d.groups && d.groups.length) { fillProfs(d.groups); return; }
          fallbackProfs();
        })
        .catch(fallbackProfs);
    } catch (e) { fallbackProfs(); }
  }
  function fallbackProfs() {
    var groups = Object.keys(FALLBACK_PROFS).map(function (k) { return { name: k, items: FALLBACK_PROFS[k] }; });
    fillProfs(groups);
  }

  function buildMsg() {
    var name = val('tl-name');
    var talent = val('tl-talent');
    var desc = val('tl-desc');
    var phone = val('tl-phone');
    var area = val('tl-area');
    var lines = [isCraft() ? 'تسجيل حرفي — مواهب بلدنا' : 'تسجيل موهبة — مواهب بلدنا'];
    if (typeVal()) lines.push('النوع: ' + typeVal());
    lines.push('الاسم: ' + (name || '—'));
    lines.push((isCraft() ? 'المهنة: ' : 'الموهبة: ') + (talent || '—'));
    lines.push('الوصف: ' + (desc || '—'));
    if (phone) lines.push('الموبايل: ' + phone);
    if (area) lines.push('المنطقة: ' + area);
    return lines.join('\n');
  }

  function waUrl(msg) {
    return 'https://wa.me/' + admin + '?text=' + encodeURIComponent(msg);
  }

  function refresh() {
    var box = $('tl-prev');
    var btn = $('tl-wa');
    if (!box || !btn) return;
    var msg = buildMsg();
    box.textContent = msg;
    btn.href = waUrl(msg);
  }

  /* شكل الحقول بيتغيّر حسب النوع: الحرفي بيختار مهنته من قائمة المنصة */
  function syncType() {
    var craft = isCraft();
    var wrap = $('tl-prof-wrap');
    if (wrap) wrap.classList.toggle('hidden', !craft);
    var lbl = $('tl-talent-label');
    if (lbl) lbl.textContent = craft ? 'المهنة والتخصص' : 'الموهبة';
    var inp = $('tl-talent');
    if (inp) inp.placeholder = craft ? 'مثال: كهربائي منازل، سباك تشطيب، نجار موبيليا' : 'مثال: تلاوة، رسم، إنشاد، خط عربي';
    var d = $('tl-desc');
    if (d) d.placeholder = craft
      ? 'اكتب شغلك بالتفصيل: بتعمل إيه بالظبط، سنين الخبرة، بتشتغل باليومية ولا بالمقاولة، ومناطق شغلك'
      : 'اكتب بالتفصيل: اتعلمتها فين، من إمتى، وعندك أعمال أو فيديوهات جاهزة ولا لأ';
  }

  function fail(msg) {
    var e = $('tl-err');
    if (!e) return;
    e.textContent = msg;
    e.classList.add('on');
  }
  function clearFail() {
    var e = $('tl-err');
    if (!e) return;
    e.classList.remove('on');
    e.textContent = '';
  }

  function init() {
    if (!$('tab-talents')) return;
    loadAdmin();
    loadProfs();
    syncType();
    refresh();

    ['tl-name', 'tl-talent', 'tl-desc', 'tl-phone', 'tl-area'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', function () { clearFail(); refresh(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#tab-talents input[name="tl-type"]'), function (r) {
      r.addEventListener('change', function () { clearFail(); syncType(); refresh(); });
    });

    var prof = $('tl-prof');
    if (prof) prof.addEventListener('change', function () {
      var v = prof.value;
      if (!v) return;
      var inp = $('tl-talent');
      if (inp && v.indexOf('مهنة تانية') !== 0) { inp.value = v; }
      if (inp && v.indexOf('مهنة تانية') === 0) { inp.value = ''; inp.focus(); }
      clearFail();
      refresh();
    });

    /* أزرار «سجّل» جنب كل نوع: بتختار النوع وتنزّل على الفورم */
    Array.prototype.forEach.call(document.querySelectorAll('#tab-talents .tl-go'), function (b) {
      b.addEventListener('click', function () {
        var kind = b.getAttribute('data-kind') || '';
        Array.prototype.forEach.call(document.querySelectorAll('#tab-talents input[name="tl-type"]'), function (r) {
          r.checked = (r.value === kind);
        });
        clearFail();
        syncType();
        refresh();
        var card = $('tl-form-card');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var n = $('tl-name');
        if (n) setTimeout(function () { n.focus({ preventScroll: true }); }, 400);
      });
    });

    var btn = $('tl-wa');
    if (btn) btn.addEventListener('click', function (ev) {
      var missing = null;
      if (!val('tl-name')) missing = ['tl-name', 'اكتب اسمك الأول.'];
      else if (!val('tl-talent')) missing = ['tl-talent', isCraft() ? 'اكتب المهنة أو اختارها من القائمة.' : 'اكتب اسم الموهبة (مثال: تلاوة، رسم، إنشاد).'];
      else if (!val('tl-desc')) missing = ['tl-desc', 'اكتب وصف بسيط للموهبة.'];
      if (missing) {
        ev.preventDefault();
        fail(missing[1]);
        var f = $(missing[0]);
        if (f) { f.focus(); f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        return;
      }
      clearFail();
      refresh();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
