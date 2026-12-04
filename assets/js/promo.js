(function () {
  /* العرض المجاني: آخر يوم 2026-12-11. بعده الشريط يختفي لوحده */
  const END = '2026-12-11';
  const t = new Date();
  const today = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  const on = today <= END;
  document.querySelectorAll('.promo-week').forEach((el) => { el.style.display = on ? '' : 'none'; });
  document.querySelectorAll('.promo-go').forEach((b) => b.addEventListener('click', () => {
    const tb = document.querySelector('.tabbar [data-tab="tab-reg"]'); if (tb) tb.click(); window.scrollTo(0, 0);
  }));
})();
