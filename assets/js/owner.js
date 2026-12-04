/* وضع المالك: مخفي عن الزوار. 5 ضغطات على اسم المؤسس تفتح لوحة الأدمن. الرمز بيتخزن على موبايله بس. */
(function () {
  var f = document.querySelector('.founder'); if (!f) return;
  var n = 0, t = 0;
  f.addEventListener('click', function () {
    var now = Date.now(); if (now - t > 2500) n = 0; t = now; n++;
    if (n >= 5) { n = 0; try { if (localStorage.getItem('mb_token')) location.href = 'admin.html'; } catch (e) {} }
  });
  try {
    if (localStorage.getItem('mb_token')) {
      var a = document.createElement('a'); a.href = 'admin.html'; a.textContent = '⚙️ لوحة المالك';
      a.style.cssText = 'display:block;text-align:center;margin:18px auto;padding:10px;font-size:13px;color:#999;text-decoration:none';
      document.body.appendChild(a);
    }
  } catch (e) {}
})();
