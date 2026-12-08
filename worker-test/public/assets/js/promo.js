(function () {
  document.querySelectorAll('.promo-go').forEach((b) => b.addEventListener('click', () => {
    const tb = document.querySelector('.tabbar [data-tab="tab-reg"]'); if (tb) tb.click(); window.scrollTo(0, 0);
  }));
})();
