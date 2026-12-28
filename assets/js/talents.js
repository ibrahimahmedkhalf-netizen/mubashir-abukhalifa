/* talents.js — قسم «مواهب بلدنا»: تجميع بيانات الموهبة وفتح واتساب الإدارة.
   مفيش أي تخزين: البيانات مش بتتحفظ على الموقع ولا في الملفات العامة،
   بتروح رسالة واتساب على رقم إدارة مباشر من أبوخليفة بس.
   النوعين: مواهب فنية / مواهب دينية. الحرفيين والمهن الحرة ليهم قسمهم: craftsmen.html */
(function () {
  'use strict';

  var ADMIN_FALLBACK = '201287796297';
  var admin = ADMIN_FALLBACK;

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
  function isHttp(u) { return /^https?:\/\/[^\s]+\.[^\s]+$/i.test(u); }

  /* رقم الإدارة من نفس مصدر بيانات الموقع (data/data.json → settings.phone1) */
  function loadAdmin() {
    try {
      fetch('data/data.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var p = d && d.settings && (d.settings.waLink || d.settings.phone1);
          if (intl(p)) { admin = intl(p); refresh(); }
        })
        .catch(function () { });
    } catch (e) { }
  }

  /* ---------- الرسالة اللي بتتبعت على واتساب ---------- */
  function buildMsg() {
    var name = val('tl-name');
    var talent = val('tl-talent');
    var desc = val('tl-desc');
    var phone = val('tl-phone');
    var area = val('tl-area');
    var video = val('tl-video');
    var page = val('tl-page');
    var kind = typeVal() || 'مواهب فنية';
    var lines = [kind === 'مواهب دينية' ? 'تسجيل موهبة دينية — مواهب بلدنا' : 'تسجيل موهبة فنية — مواهب بلدنا'];
    lines.push('النوع: ' + kind);
    lines.push('الاسم: ' + (name || '—'));
    lines.push('الموهبة: ' + (talent || '—'));
    lines.push('الوصف: ' + (desc || '—'));
    if (phone) lines.push('الموبايل: ' + phone);
    if (area) lines.push('المنطقة: ' + area);
    if (video) lines.push('رابط الفيديو: ' + video);
    if (page) lines.push('رابط الصفحة الشخصية: ' + page);
    lines.push('');
    lines.push('الصور: هبعت صور الموهبة على واتساب إدارة مباشر من أبوخليفة بعد الرسالة دي، واسمي مكتوب معاها.');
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
    refresh();

    ['tl-name', 'tl-talent', 'tl-desc', 'tl-phone', 'tl-area', 'tl-video', 'tl-page'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', function () { clearFail(); refresh(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#tab-talents input[name="tl-type"]'), function (r) {
      r.addEventListener('change', function () { clearFail(); refresh(); });
    });

    /* أزرار «سجّل» جنب كل نوع: بتختار النوع وتنزّل على الفورم */
    Array.prototype.forEach.call(document.querySelectorAll('#tab-talents .tl-go'), function (b) {
      b.addEventListener('click', function () {
        var kind = b.getAttribute('data-kind') || '';
        Array.prototype.forEach.call(document.querySelectorAll('#tab-talents input[name="tl-type"]'), function (r) {
          r.checked = (r.value === kind);
        });
        clearFail();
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
      else if (!val('tl-talent')) missing = ['tl-talent', 'اكتب اسم الموهبة (مثال: تلاوة، رسم، إنشاد).'];
      else if (!val('tl-desc')) missing = ['tl-desc', 'اكتب وصف بسيط للموهبة.'];
      else if (val('tl-video') && !isHttp(val('tl-video'))) missing = ['tl-video', 'رابط الفيديو لازم يبدأ بـ https:// (يوتيوب أو فيسبوك).'];
      else if (val('tl-page') && !isHttp(val('tl-page'))) missing = ['tl-page', 'رابط الصفحة الشخصية لازم يبدأ بـ https://'];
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
