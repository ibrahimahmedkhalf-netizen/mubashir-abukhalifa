/* talents-cards.js — كروت «مواهب بلدنا» بنفس شكل كارت النشاطات بالظبط.
   بيقرا data/talents.json ويرسم كروت بنفس أصناف CSS بتاعة الدليل (.entry و.g-gal)،
   كارت تعريفي: مفيش أزرار اتصال ولا واتساب.
   وبيعرض الصور المتعددة (صورة كبيرة + شريط مصغرات + تكبير ملء الشاشة زي الأنشطة)،
   وكمان فيديو الموهبة (يوتيوب/فيسبوك — مفيش تحميل ولا تشغيل تلقائي، بيشتغل بالدوس بس)
   وزرار لصفحة الموهبة الشخصية.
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

  /* ---------- الفيديو: يوتيوب/فيسبوك (تشغيل بالدوس) وأي لينك تاني يفتح برة ---------- */
  function ytId(u) {
    var m = /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(String(u || ''));
    return m ? m[1] : '';
  }
  function isFb(u) { return /^https?:\/\/(?:[a-z0-9-]+\.)?(?:facebook\.com|fb\.watch)\//i.test(String(u || '')); }
  function playIcon() {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8.5 5.4c0-.9 1-1.5 1.8-1l8 5.6c.7.5.7 1.5 0 2l-8 5.6c-.8.5-1.8-.1-1.8-1z"/></svg>';
  }
  function videoHtml(e, big) {
    var u = String(e.video || '').trim();
    if (!/^https?:\/\//i.test(u)) return '';
    var cls = 'tl-vid' + (big ? ' lg' : '');
    var yt = ytId(u);
    if (yt) {
      return '<div class="' + cls + '" data-yt="' + esc(yt) + '">' +
        '<img class="tl-vid-poster" src="https://i.ytimg.com/vi/' + esc(yt) + '/hqdefault.jpg" alt="فيديو ' + esc(e.name) + '" loading="lazy" decoding="async" onerror="this.remove()">' +
        '<button type="button" class="tl-vid-play" aria-label="شغّل فيديو ' + esc(e.name) + '">' + playIcon() + '<span>شوف الفيديو</span></button>' +
        '</div>';
    }
    if (isFb(u)) {
      return '<div class="' + cls + ' fb" data-fb="' + esc(u) + '">' +
        '<button type="button" class="tl-vid-play" aria-label="شغّل فيديو ' + esc(e.name) + ' على فيسبوك">' + playIcon() + '<span>شوف الفيديو على فيسبوك</span></button>' +
        '</div>';
    }
    return '<a class="tl-vid-link" href="' + esc(u) + '" target="_blank" rel="noopener nofollow">' + playIcon() + '<span>افتح الفيديو</span></a>';
  }
  /* بيستبدل الغلاف بمشغل حقيقي وقت الدوس بس — مفيش أي طلب للفيديو قبل كده */
  function playVideo(el) {
    if (!el || el.getAttribute('data-playing') === '1') return;
    var yt = el.getAttribute('data-yt');
    var fb = el.getAttribute('data-fb');
    var src = yt
      ? 'https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=1&rel=0&modestbranding=1&playsinline=1'
      : 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(fb || '') + '&show_text=false&autoplay=1';
    el.setAttribute('data-playing', '1');
    el.classList.add('playing');
    el.innerHTML = '<iframe src="' + esc(src) + '" title="فيديو الموهبة" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('.tl-vid-play') : null;
    if (!b) return;
    ev.preventDefault();
    playVideo(b.parentNode);
  }, false);

  /* ---------- زرار الصفحة الشخصية ---------- */
  function pageBtn(e, extra) {
    var u = String(e.page || '').trim();
    if (!/^https?:\/\//i.test(u)) return '';
    var host = u.replace(/^https?:\/\//i, '').split('/')[0].replace(/^www\./i, '');
    return '<a class="tl-page-btn' + (extra ? ' ' + extra : '') + '" href="' + esc(u) + '" target="_blank" rel="noopener nofollow">' +
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/><path d="M19 14.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6.5A1.5 1.5 0 0 1 5 5h4.5"/></svg>' +
      '<span>صفحته الشخصية' + (host ? ' · ' + esc(host) : '') + '</span></a>';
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
    var page = pageBtn(e);
    return '<div class="entry tl-entry" data-id="' + esc(e.id) + '">' +
      '<div class="e-head" data-open="' + esc(e.id) + '">' + logoHtml(e, 'sm') +
        '<div class="e-title"><h3>' + esc(e.name) + '</h3>' +
          '<span class="tag">' + esc(e.talent || e.kind || 'موهبة') + '</span>' +
          (e.verified ? '<span class="v-badge">✔ معتمد</span>' : '') +
        '</div></div>' +
      (e.area ? '<div class="meta"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> ' + esc(e.area) + '</div>' : '') +
      (e.sub ? '<div class="meta">' + esc(e.sub) + '</div>' : '') +
      galleryHtml(e) +
      videoHtml(e) +
      '<div class="tl-cta">' +
        page +
        '<button class="more" data-open="' + esc(e.id) + '">التفاصيل والصور ‹</button>' +
      '</div>' +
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
    var page = pageBtn(e, 'lg');
    body.innerHTML =
      '<div class="d-head">' + logoHtml(e, 'lg') + '<div><h2>' + esc(e.name) + '</h2>' +
        '<span class="tag">' + esc(e.talent || e.kind || 'موهبة') + '</span></div></div>' +
      (e.about ? '<div class="d-about">' + esc(e.about) + '</div>' : '') +
      (e.area ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><path d="M20 10.5c0 5.5-8 11.5-8 11.5S4 16 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.8"/></svg> ' + esc(e.area) + '</p>' : '') +
      (page ? '<p class="d-line">' + page + '</p>' : '') +
      videoHtml(e, true) +
      (e.updated ? '<p class="d-line"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.15em;flex:none"><rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/></svg> آخر تحديث: ' + esc(fmtDate(e.updated)) + '</p>' : '') +
      gallery;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  box.addEventListener('click', function (ev) {
    if (ev.target.closest('.g-gal [data-gal]')) return;
    if (ev.target.closest('.tl-vid-play') || ev.target.closest('.tl-page-btn')) return;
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
