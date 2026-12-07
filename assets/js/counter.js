/* عداد زوار مباشر من أبوخليفة — خدمة مجانية بدون تسجيل ولا حساب (abacus.jasoncameron.dev)
   بيعد الزيارة مرة واحدة في الجلسة، ولو الخدمة مش متاحة بيعرض آخر رقم معروف عند الزائر
   بدل ما يبان مكسور. لو مفيش أي رقم، العداد بيفضل مخفي. */
(function () {
  var NS = 'mubashir-abukhalifa';
  var KEY = 'visits';
  var BASE = 'https://abacus.jasoncameron.dev';

  function digits(n) {
    var ar = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(n).replace(/[0-9]/g, function (d) { return ar[+d]; });
  }

  function paint(n) {
    var el = document.getElementById('visit-count');
    var box = document.getElementById('visit-box');
    if (!el || !box || !isFinite(n) || n < 0) return;
    el.textContent = digits(n);
    box.classList.add('on');
    try { localStorage.setItem('mb_visit_last', String(n)); } catch (e) {}
  }

  function start() {
    if (!document.getElementById('visit-count')) return;
    var counted = false;
    try { counted = sessionStorage.getItem('mb_visit_counted') === '1'; } catch (e) {}
    var url = BASE + (counted ? '/get/' : '/hit/') + NS + '/' + KEY;
    fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('bad')); })
      .then(function (d) {
        var n = Number(d && d.value);
        if (!isFinite(n) || n < 0) throw new Error('bad');
        try { sessionStorage.setItem('mb_visit_counted', '1'); } catch (e) {}
        paint(n);
      })
      .catch(function () {
        var last = '';
        try { last = localStorage.getItem('mb_visit_last') || ''; } catch (e) {}
        if (last !== '' && isFinite(Number(last))) paint(Number(last));
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
