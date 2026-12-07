/* عداد الأشخاص في مباشر من أبوخليفة — غير عداد الزيارات اللي في counter.js
   الفرق: عداد الزيارات بيعد كل جلسة، وده بيعد الشخص مرة واحدة بس على كل جهاز/متصفح،
   عشان يبان عدد الأشخاص الحقيقيين اللي دخلوا المنصة فعلًا.
   نفس الخدمة المجانية (abacus) بدون تسجيل ولا حساب ولا حاجة من صاحب الموقع.
   لو الخدمة مش متاحة، بيظهر آخر رقم معروف عند الزائر بدل ما يبان مكسور، ولو مفيش رقم خالص بيتخفي. */
(function () {
  var NS = 'mubashir-abukhalifa';
  var KEY = 'people';
  var BASE = 'https://abacus.jasoncameron.dev';
  var ID = 'mb_person_id';
  var LAST = 'mb_people_last';

  function digits(n) {
    var ar = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(n).replace(/[0-9]/g, function (d) { return ar[+d]; });
  }

  function paint(n) {
    var el = document.getElementById('people-count');
    var box = document.getElementById('people-box');
    if (!el || !box || !isFinite(n) || n < 0) return;
    el.textContent = digits(n);
    box.classList.add('on');
    var hint = document.getElementById('visit-hint');
    if (hint) hint.style.display = 'block';
    try { localStorage.setItem(LAST, String(n)); } catch (e) {}
  }

  /* مكان نحفظ فيه بصمة الجهاز. لو المتصفح مش بيسمح (تصفح متخفي)، بنقرأ الرقم بس
     من غير ما نزوّد العداد — أحسن ما نعد الشخص مرتين. */
  function store() {
    try { localStorage.setItem('mb_probe', '1'); localStorage.removeItem('mb_probe'); return localStorage; } catch (e) {}
    try { sessionStorage.setItem('mb_probe', '1'); sessionStorage.removeItem('mb_probe'); return sessionStorage; } catch (e) {}
    return null;
  }

  function uid() {
    var s = '';
    try { s = String(Date.now().toString(36)); } catch (e) {}
    return 'p' + s + Math.random().toString(36).slice(2, 10);
  }

  function start() {
    if (!document.getElementById('people-count')) return;
    var st = store();
    var seen = '';
    try { seen = st ? (st.getItem(ID) || '') : ''; } catch (e) {}
    var url = BASE + (st && !seen ? '/hit/' : '/get/') + NS + '/' + KEY;
    fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('bad')); })
      .then(function (d) {
        var n = Number(d && d.value);
        if (!isFinite(n) || n < 0) throw new Error('bad');
        if (st && !seen) { try { st.setItem(ID, uid()); } catch (e) {} }
        paint(n);
      })
      .catch(function () {
        var last = '';
        try { last = localStorage.getItem(LAST) || ''; } catch (e) {}
        if (last !== '' && isFinite(Number(last))) paint(Number(last));
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
