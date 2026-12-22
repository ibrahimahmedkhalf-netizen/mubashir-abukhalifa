/* عداد زوار مباشر من أبوخليفة — عدّاد المنصة على حسابنا في Cloudflare (mb-count)،
   مجاني بدون تسجيل ولا خدمة خارجية ولا أي بيانات شخصية: رقم مجمّع بس.
   لو الوركر مش متاح، بيظهر آخر رقم معروف عند الزائر بدل ما يبان مكسور، ولو مفيش رقم بيتخفي. */
(function () {
  var BASE = 'https://mb-count.mubashir-abukhalifa.workers.dev';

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
    var url = BASE + (counted ? '/c/visits' : '/c/visits/hit');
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
