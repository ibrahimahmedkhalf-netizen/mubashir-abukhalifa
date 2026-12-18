/* talents-cards.js — كروت «مواهب بلدنا» بنفس شكل كارت النشاطات بالظبط.
   بيقرا data/talents.json ويرسم كروت بنفس أصناف CSS بتاعة الدليل (.entry و.g-gal)،
   كارت تعريفي: مفيش أزرار اتصال ولا واتساب.
   وبيعرض الصور المتعددة (صورة كبيرة + شريط مصغرات + تكبير ملء الشاشة زي الأنشطة).
   التفاصيل بتفتح في نفس نافذة الدليل (#dir-modal) عشان الشكل والتكبير يبقوا واحد. */
(function () {
  'use strict';
  var box = document.getElementById('tl-cards');
  if (!box) return;

  var IMG_DIR = 'assets/uploads/';
  var DATA_URL = 'data/talents.json';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function imgSrc(p) { return /^(https?:|assets\/|data:)/.test(p) ? p : IMG_DIR + p; }
  function thumbSrc(p) {
    var s = imgSrc(p);
    return /^assets\/uploads\//.test(s)
      ? s.replace('assets/uploads/', 'assets/thumbs/').replace(/\.(jpe?g|png)$/i, '.webp')
      : s;
  }
  function fmtDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? m[3] + '/' + m[2] + '/' + m[1] : String(s || '');
  }

  /* ---------- اللوجو (نفس شكل كارت النشاط) ---------- */
  /* أيقونة الموهبة: قلم ريشة بدل الحرف الأول.
     الحرف الأول كان بيطلع ملتبس في المربع الصغير (همزة «إ» بتتقري علامة تعجب)،
     والأيقونة أوضح وثابتة مع أي اسم. */
  function icon(size) {
    return '<span class="logo-ph"><svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M4.2 19.8c0-5.6 2.6-11.4 8.4-13.6 2.9-1.1 5.9-1.1 6.9 0 1 1 1 3.9-.1 6.8-2.2 5.7-7.9 8.3-13.5 8.3z"/>' +
    '<path d="M4.4 19.6l6.8-6.8"/></svg></span>';
  }
  function logoHtml(e, cls) {
    var ph = icon(cls === 'lg' ? 42 : 26);
    if (e.logo) {
      var src = imgSrc(e.logo);
      return '<span class="biz-logo ' + cls + '" data-ph="' + esc(ph) + '">' +
        '<img src="' + esc(cls === 'lg' ? src : thumbSrc(e.logo)) + '" data-full="' + esc(src) + '" alt="' +
        esc('صورة ' + e.name) + '" loading="lazy" decoding="async" ' +
        'onerror="if(this.dataset.full&&this.src.indexOf(this.dataset.full)<0){this.onerror=null;this.src=this.dataset.full}else{this.parentNode.innerHTML=this.parentNode.dataset.ph}">' +
        '</span>';
    }
    return '<span class="biz-logo ' + cls + '">' + ph + '</span>';
  }

  /* ---------- المعرض: صورة كبيرة + شريط مصغرات (نفس أصناف الأنشطة) ---------- */
  function galBtn(e, p, i, cls, label) {
    var th = (e.thumbs && e.thumbs[i]) || thumbSrc(p);
    var fit = e.fit === 'contain' ? ' fit-contain' : '';
    return '<button class="' + cls + fit + '" type="button" data-gal="' + i + '" data-full="' + esc(imgSrc(p)) + '" aria-label="' + esc(label) + '">' +
      '<img src="' + esc(th) + '" data-full="' + esc(imgSrc(p)) + '" alt="' + esc(e.name + ' — صورة ' + (i + 1)) +
      '" loading="lazy" decoding="async" onerror="if(this.dataset.full){this.onerror=null;this.src=this.dataset.full}">' +
      '</button>';
  }
  function galleryHtml(e) {
    var photos = (e.photos || []).filter(Boolean);
    if (!photos.length) return '';
    var lead = galBtn(e, photos[0], 0, 'g-lead', 'تكبير صورة ' + e.name);
    var strip = photos.length > 1
      ? '<div class="g-strip">' + photos.map(function (p, i) {
          return galBtn(e, p, i, 'g-t', 'صورة ' + (i + 1) + ' من ' + photos.length);
        }).join('') + '</div>'
      : '';
    return '<div class="g-gal">' + lead + strip + '</div>';
  }

  /* ---------- الكارت ---------- */
  function cardHtml(e) {
    return '<div class="entry" data-id="' + esc(e.id) + '">' +
      '<div class="e-head" data-open="' + esc(e.id) + '">' + logoHtml(e, 'sm') +
        '<div class="e-title"><h3>' + esc(e.name) + '</h3>' +
          '<span class="tag">' + esc(e.talent || e.kind || 'موهبة') + '</span>' +
          (e.verified ? '<span class="v-badge">✔ معتمد</span>' : '') +
        '</div></div>' +
      (e.area ? '<div class="meta"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> ' + esc(e.area) + '</div>' : '') +
      (e.sub ? '<div class="meta">' + esc(e.sub) + '</div>' : '') +
      galleryHtml(e) +
      '<button class="more" data-open="' + esc(e.id) + '">التفاصيل والصور ‹</button>' +
      '</div>';
  }

  /* ---------- نافذة التفاصيل: نفس نافذة الدليل ---------- */
  var items = [];
  function openDetail(id) {
    var e = items.filter(function (x) { return x.id === id; })[0];
    var body = document.getElementById('dir-modal-body');
    var modal = document.getElementById('dir-modal');
    if (!e || !body || !modal) return;
    var photos = (e.photos || []).filter(Boolean);
    var gallery = photos.length
      ? '<h4>الصور</h4><div class="gallery">' + photos.map(function (p) {
          return '<img class="' + (e.fit === 'contain' ? 'fit-contain' : '') + '" src="' + esc(imgSrc(p)) + '" alt="' + esc(e.name) + '" loading="lazy" decoding="async" data-zoom="' + esc(imgSrc(p)) + '">';
        }).join('') + '</div>'
      : '<div class="no-photos"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M4 8.5h3.2l1.8-2.5h6l1.8 2.5H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.2"/></svg> لسه مفيش صور لـ ' + esc(e.name) + '.</div>';
    body.innerHTML =
      '<div class="d-head">' + logoHtml(e, 'lg') + '<div><h2>' + esc(e.name) + '</h2>' +
        '<span class="tag">' + esc(e.talent || e.kind || 'موهبة') + '</span></div></div>' +
      (e.about ? '<div class="d-about">' + esc(e.about) + '</div>' : '') +
      (e.area ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> ' + esc(e.area) + '</p>' : '') +
      (e.updated ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/></svg> آخر تحديث: ' + esc(fmtDate(e.updated)) + '</p>' : '') +
      gallery;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  box.addEventListener('click', function (ev) {
    if (ev.target.closest('.g-gal [data-gal]')) return;
    var b = ev.target.closest('[data-open]');
    if (b) { ev.preventDefault(); openDetail(b.getAttribute('data-open')); }
  });

  fetch(DATA_URL, { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      items = ((d && d.items) || []).filter(function (x) { return x && x.id; });
      var wrap = box.closest('.card');
      if (!items.length) { box.hidden = true; if (wrap) wrap.hidden = true; return; }
      box.innerHTML = items.map(cardHtml).join('');
      box.hidden = false; if (wrap) wrap.hidden = false;
    })
    .catch(function () { box.hidden = true; var w = box.closest('.card'); if (w) w.hidden = true; });
})();
