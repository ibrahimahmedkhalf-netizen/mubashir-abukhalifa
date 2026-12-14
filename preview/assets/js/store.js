/* store.js — تحميل بيانات التطبيق من data/data.json (الملف هو قاعدة البيانات، على GitHub) */
window.MB = {
  async loadData() {
    const res = await fetch('preview/data/data.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('تعذر تحميل البيانات');
    return res.json();
  },

  /* ثوابت منطقة الكتابة داخل الإطار (نِسَب من الصورة الأصلية 1054×1492) */
  FRAME_RECT: { x: 0.09, y: 0.19, w: 0.82, h: 0.64 }
};
