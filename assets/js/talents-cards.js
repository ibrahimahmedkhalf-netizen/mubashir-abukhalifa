/* talents-cards.js — كروت «مواهب بلدنا» بنفس شكل كارت النشاطات بالظبط.
   بيقرا data/talents.json ويرسم كروت بنفس أصناف CSS بتاعة الدليل (.entry و.g-gal و.acts)،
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
  function intl(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === '0') d = '20' + d.slice(1);
    return d;
  }
  function waHref(p, txt) {
    var d = intl(p);
    return d ? 'https://wa.me/' + d + '?text=' + encodeURIComponent(txt || '') : '';
  }
  function fmtDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? m[3] + '/' + m[2] + '/' + m[1] : String(s || '');
  }
  function letter(name) { return String(name || '?').trim().charAt(0); }

  /* ---------- اللوجو (نفس شكل كارت النشاط) ---------- */
  function logoHtml(e, cls) {
    var ph = '<span class="logo-ph">' + esc(letter(e.name)) + '</span>';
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
    return '<button class="' + cls + '" type="button" data-gal="' + i + '" data-full="' + esc(imgSrc(p)) + '" aria-label="' + esc(label) + '">' +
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

  /* ---------- أزرار التواصل ---------- */
  function actsHtml(e) {
    var out = '';
    var wa = e.whatsapp || (e.phones || [])[0];
    if (wa) out += '<a class="wa" href="' + esc(waHref(wa, 'السلام عليكم، شفت موهبتك على مباشر من أبوخليفة')) +
      '" target="_blank" rel="noopener">واتساب</a>';
    if (e.phones && e.phones.length) out += '<a class="call" href="tel:' + esc(e.phones[0]) + '">اتصال</a>';
    return out;
  }

  /* ---------- الكارت ---------- */
  function cardHtml(e) {
    var acts = actsHtml(e);
    return '<div class="entry" data-id="' + esc(e.id) + '">' +
      '<div class="e-head" data-open="' + esc(e.id) + '">' + logoHtml(e, 'sm') +
        '<div class="e-title"><h3>' + esc(e.name) + '</h3>' +
          '<span class="tag">' + esc(e.talent || e.kind || 'موهبة') + '</span>' +
          (e.verified ? '<span class="v-badge">✔ معتمد</span>' : '') +
        '</div></div>' +
      (e.area ? '<div class="meta">📍 ' + esc(e.area) + '</div>' : '') +
      (e.sub ? '<div class="meta">' + esc(e.sub) + '</div>' : '') +
      galleryHtml(e) +
      (acts ? '<div class="acts">' + acts + '</div>' : '') +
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
      ? '<h4>صور من شغله</h4><div class="gallery">' + photos.map(function (p) {
          return '<img src="' + esc(imgSrc(p)) + '" alt="' + esc(e.name) + '" loading="lazy" decoding="async" data-zoom="' + esc(imgSrc(p)) + '">';
        }).join('') + '</div>'
      : '<div class="no-photos">📷 لسه مفيش صور لـ ' + esc(e.name) + '.</div>';
    body.innerHTML =
      '<div class="d-head">' + logoHtml(e, 'lg') + '<div><h2>' + esc(e.name) + '</h2>' +
        '<span class="tag">' + esc(e.talent || e.kind || 'موهبة') + '</span></div></div>' +
      (e.about ? '<div class="d-about">' + esc(e.about) + '</div>' : '') +
      (e.area ? '<p class="d-line">📍 ' + esc(e.area) + '</p>' : '') +
      (e.updated ? '<p class="d-line">🗓 آخر تحديث: ' + esc(fmtDate(e.updated)) + '</p>' : '') +
      '<div class="acts d-acts">' + actsHtml(e) + '</div>' +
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
