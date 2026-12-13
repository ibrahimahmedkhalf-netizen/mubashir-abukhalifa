/* share.js — زرار مشاركة + صف أيقونات تواصل (واتساب / فيسبوك / تليجرام / نسخ الرابط)
   على كل خبر وكل كارت نشاط وكل إعلان، وعلى صفحة كل خبر.
   ملف إضافي بالكامل: بيضيف زراير بس، ومابيشيلش ولا بيغيّر أي عنصر أو محتوى موجود.
   على الموبايل: لو المتصفح بيدعم Web Share API بنستخدم مشاركة الموبايل الأصلية الأول. */
(function () {
  'use strict';
  var doc = document;
  var PATH = location.pathname;
  var ROOT = location.origin + PATH.replace(/[^\/]*$/, '');
  var PAGE = location.origin + PATH;
  var SITE = 'مباشر من أبوخليفة';

  var IC = {
    share: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="18" cy="5" r="2.7"/><circle cx="6" cy="12" r="2.7"/><circle cx="18" cy="19" r="2.7"/></g><path d="M8.4 10.7 15.6 6.4M8.4 13.3l7.2 4.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    wa: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.7.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41"/></svg>',
    fb: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path fill="currentColor" d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.52 1.5-3.92 3.78-3.92 1.1 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.87h2.78l-.44 2.9h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94z"/></svg>',
    tg: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path fill="currentColor" d="M9.04 15.31l-.38 5.36c.54 0 .78-.23 1.06-.5l2.55-2.44 5.28 3.87c.97.53 1.66.25 1.92-.9L21.9 4.2c.31-1.43-.52-1.99-1.46-1.64L2.4 9.6c-1.4.54-1.38 1.32-.24 1.67l4.6 1.43L17.4 6.4c.5-.33.96-.15.58.18L9.04 15.3z"/></svg>',
    link: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10.2 13.3a4.6 4.6 0 0 0 6.5 0l1.9-1.9a4.6 4.6 0 0 0-6.5-6.5l-1.1 1.1"/><path d="M13.8 10.7a4.6 4.6 0 0 0-6.5 0l-1.9 1.9a4.6 4.6 0 0 0 6.5 6.5l1.1-1.1"/></g></svg>',
    ok: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M20 6 9 17l-5-5"/></svg>'
  };

  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function txt(el) { return el ? clean(el.textContent) : ''; }
  function native() { return typeof navigator !== 'undefined' && typeof navigator.share === 'function'; }
  function entryUrl(id) { return ROOT + '?shop=' + encodeURIComponent(id) + '#dir'; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function slug(s) {
    var h = 0, i, t = clean(s);
    for (i = 0; i < t.length; i++) { h = (h * 31 + t.charCodeAt(i)) | 0; }
    return 'p' + (h >>> 0).toString(36);
  }
  function absUrl(raw) {
    if (!raw || /^#/.test(raw)) return '';
    try { return new URL(raw, location.href).href; } catch (e) { return ''; }
  }
  function isLocal(u) { return /^https?:/i.test(u) && u.indexOf(location.origin) === 0; }

  /* ---------------- نسخ الرابط + رسالة قصيرة ---------------- */
  var toastEl = null, toastT = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = doc.createElement('div');
      toastEl.className = 'shr-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      doc.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { if (toastEl) toastEl.classList.remove('on'); }, 2200);
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = doc.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy') ? res() : rej(new Error('copy')); } catch (err) { rej(err); } finally { doc.body.removeChild(ta); }
    });
  }

  /* ---------------- القائمة البديلة (لما مشاركة الموبايل مش متاحة) ---------------- */
  var menu = null, back = null;
  function closeMenu() {
    if (menu) { menu.remove(); menu = null; }
    if (back) { back.remove(); back = null; }
    doc.removeEventListener('keydown', onKey, true);
  }
  function onKey(e) { if (e.key === 'Escape') closeMenu(); }

  function openMenu(data) {
    closeMenu();
    var enc = encodeURIComponent;
    var text = clean(data.text || data.title || '');
    var wa = 'https://wa.me/?text=' + enc((text ? text + '\n' : '') + data.url);
    var fb = 'https://www.facebook.com/sharer/sharer.php?u=' + enc(data.url);
    var tg = 'https://t.me/share/url?url=' + enc(data.url) + (text ? '&text=' + enc(text) : '');
    back = doc.createElement('div');
    back.className = 'shr-back';
    back.addEventListener('click', closeMenu);
    menu = doc.createElement('div');
    menu.className = 'shr-menu';
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-modal', 'true');
    menu.setAttribute('aria-label', 'مشاركة');
    menu.innerHTML =
      '<div class="shr-mh"><b>شارك</b><button type="button" class="shr-x" aria-label="إغلاق">✕</button></div>' +
      '<a class="shr-mi shr-wa" href="' + esc(wa) + '" target="_blank" rel="noopener nofollow">واتساب</a>' +
      '<a class="shr-mi shr-fb" href="' + esc(fb) + '" target="_blank" rel="noopener nofollow">فيسبوك</a>' +
      '<a class="shr-mi shr-tg" href="' + esc(tg) + '" target="_blank" rel="noopener nofollow">تليجرام</a>' +
      '<button type="button" class="shr-mi shr-cp">نسخ الرابط</button>' +
      '<div class="shr-url" dir="ltr">' + esc(data.url) + '</div>';
    doc.body.appendChild(back);
    doc.body.appendChild(menu);
    menu.querySelector('.shr-x').addEventListener('click', closeMenu);
    menu.querySelector('.shr-wa').addEventListener('click', function () { setTimeout(closeMenu, 500); });
    menu.querySelector('.shr-fb').addEventListener('click', function () { setTimeout(closeMenu, 500); });
    menu.querySelector('.shr-tg').addEventListener('click', function () { setTimeout(closeMenu, 500); });
    var cp = menu.querySelector('.shr-cp');
    cp.addEventListener('click', function () {
      copy(data.url).then(function () {
        cp.textContent = 'اتنسخ ✓';
        cp.classList.add('on');
        toast('اتنسخ الرابط ✓');
        setTimeout(function () { if (cp) { cp.textContent = 'نسخ الرابط'; cp.classList.remove('on'); } }, 1800);
      }).catch(function () { cp.textContent = 'مقدرتش أنسخ — علّم على الرابط وانسخه'; });
    });
    doc.addEventListener('keydown', onKey, true);
    var first = menu.querySelector('.shr-mi');
    if (first && first.focus) first.focus();
  }

  function share(data) {
    if (native()) {
      try {
        var p = navigator.share({ title: data.title || '', text: data.text || '', url: data.url });
        if (p && p.catch) p.catch(function () {});
      } catch (e) { openMenu(data); }
      return;
    }
    openMenu(data);
  }

  /* ---------------- صف أيقونات التواصل ---------------- */
  function rowFor(d) {
    var el = doc.createElement('div');
    el.className = 'shr-row';
    el.setAttribute('data-shr', '1');
    var enc = encodeURIComponent;
    var text = clean(d.text || d.title || '');
    var wa = 'https://wa.me/?text=' + enc((text ? text + '\n' : '') + d.url);
    var fb = 'https://www.facebook.com/sharer/sharer.php?u=' + enc(d.url);
    var tg = 'https://t.me/share/url?url=' + enc(d.url) + (text ? '&text=' + enc(text) : '');
    el.innerHTML =
      (native() ? '<button type="button" class="shr-i shr-i-nat" data-shr-native aria-label="مشاركة من الموبايل" title="مشاركة">' + IC.share + '</button>' : '') +
      '<a class="shr-i shr-i-wa" href="' + esc(wa) + '" target="_blank" rel="noopener nofollow" aria-label="مشاركة على واتساب" title="واتساب">' + IC.wa + '</a>' +
      '<a class="shr-i shr-i-fb" href="' + esc(fb) + '" target="_blank" rel="noopener nofollow" aria-label="مشاركة على فيسبوك" title="فيسبوك">' + IC.fb + '</a>' +
      '<a class="shr-i shr-i-tg" href="' + esc(tg) + '" target="_blank" rel="noopener nofollow" aria-label="مشاركة على تليجرام" title="تليجرام">' + IC.tg + '</a>' +
      '<button type="button" class="shr-i shr-i-cp" data-shr-copy aria-label="نسخ الرابط" title="نسخ الرابط">' + IC.link + '</button>';
    el.addEventListener('click', function (ev) { ev.stopPropagation(); });
    var nat = el.querySelector('[data-shr-native]');
    if (nat) nat.addEventListener('click', function (ev) { ev.preventDefault(); share(d); });
    var cp = el.querySelector('[data-shr-copy]');
    cp.addEventListener('click', function (ev) {
      ev.preventDefault();
      copy(d.url).then(function () {
        cp.classList.add('on');
        cp.innerHTML = IC.ok;
        toast('اتنسخ الرابط ✓');
        setTimeout(function () { cp.classList.remove('on'); cp.innerHTML = IC.link; }, 2000);
      }).catch(function () { toast('مقدرتش أنسخ — علّم على الرابط وانسخه'); });
    });
    return el;
  }

  /* ---------------- زرار المشاركة المختصر ---------------- */
  function makeBtn(data, label) {
    var b = doc.createElement('span');
    b.className = 'shr-btn' + (label ? ' shr-inline' : '');
    b.setAttribute('role', 'button');
    b.setAttribute('tabindex', '0');
    b.setAttribute('title', 'مشاركة');
    b.setAttribute('aria-label', label ? label : 'مشاركة');
    b.innerHTML = IC.share + (label ? '<span>' + label + '</span>' : '');
    b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); share(data); });
    b.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') { ev.preventDefault(); ev.stopPropagation(); share(data); }
    });
    return b;
  }

  function entryData(el) {
    var id = el.getAttribute('data-id') || '';
    if (!id) {
      var a = (el.matches && el.matches('a[href*="shop="]')) ? el : el.querySelector('a[href*="shop="]');
      if (a) { var m = /[?&]shop=([\w\-]+)/.exec(a.getAttribute('href') || ''); if (m) id = m[1]; }
    }
    if (!id) return null;
    var name = txt(el.querySelector('h3')) || txt(el.querySelector('b')) || txt(el.querySelector('.e-title h3'));
    if (!name) return null;
    return { title: name, text: name + ' — من دليل مباشر من أبوخليفة', url: entryUrl(id) };
  }

  /* بيانات خبر: رابط صفحة الخبر نفسه لو موجودة، وإلا لينك المنصة اللي بيفتح الخبر جوه تبويب الأخبار */
  function newsData(el) {
    var id = el.getAttribute('data-nid') || '';
    var a = (el.tagName === 'A') ? el : el.querySelector('a[href]');
    var abs = a ? absUrl(a.getAttribute('href')) : '';
    var title = txt(el.querySelector('h3')) || txt(el.querySelector('h4')) || txt(el.querySelector('.nf-title')) || '';
    if (!title) return null;
    var url = isLocal(abs) ? abs : (id ? ROOT + '?n=' + encodeURIComponent(id) + '#news' : PAGE + '#news');
    return { title: title, text: title + ' — ' + SITE, url: url };
  }

  /* لف كارت لينك (a) في حاوية عشان صف الأيقونات ييجي تحته من غير لينكات جوه لينكات */
  function wrapCard(a, d) {
    if (!a || !a.parentNode || a.getAttribute('data-shr-wrapped')) return;
    var w = doc.createElement('div');
    w.className = 'shr-wrap';
    a.parentNode.insertBefore(w, a);
    w.appendChild(a);
    a.setAttribute('data-shr-wrapped', '1');
    w.appendChild(rowFor(d));
  }

  /* ---------------- التركيب ---------------- */
  function decorate() {
    var i, el, d, b, more, row;

    /* كروت الأنشطة في تبويب الأقسام */
    var entries = doc.querySelectorAll('#dir-list .entry[data-id]');
    for (i = 0; i < entries.length; i++) {
      el = entries[i];
      d = entryData(el);
      if (!d) continue;
      if (!el.querySelector('.shr-btn')) {
        b = makeBtn(d, 'مشاركة');
        more = el.querySelector('.more');
        if (more) more.insertAdjacentElement('afterend', b); else el.appendChild(b);
      }
      if (!el.querySelector('.shr-row')) el.appendChild(rowFor(d));
    }

    /* كروت الأنشطة في الرئيسية */
    var cards = doc.querySelectorAll('a.h2-card[href*="shop="]');
    for (i = 0; i < cards.length; i++) {
      el = cards[i];
      if (el.querySelector('.shr-btn')) continue;
      d = entryData(el);
      if (!d) continue;
      el.appendChild(makeBtn(d));
    }

    /* كروت الأخبار الحقيقية في تبويب الأخبار والرئيسية (من data/news.json) */
    var pns = doc.querySelectorAll('.pn-row, .pn-hero');
    for (i = 0; i < pns.length; i++) {
      el = pns[i];
      if (el.getAttribute('data-shr-wrapped')) continue;
      d = newsData(el);
      if (!d) continue;
      wrapCard(el, d);
    }

    /* كروت الأخبار في بلوك «الأخبار» */
    var nfs = doc.querySelectorAll('.nf-card');
    for (i = 0; i < nfs.length; i++) {
      el = nfs[i];
      if (el.querySelector('.shr-row')) continue;
      d = newsData(el);
      if (!d) continue;
      el.appendChild(rowFor(d));
    }

    /* كارت الخبر الكبير (أحدث بوست من المنصة) */
    var bigs = doc.querySelectorAll('.news-big');
    for (i = 0; i < bigs.length; i++) {
      el = bigs[i];
      if (el.querySelector('.shr-row')) continue;
      var bt = txt(el.querySelector('h3'));
      if (!bt) continue;
      d = { title: bt, text: bt + ' — ' + SITE, url: PAGE + '#news' };
      if (!el.querySelector('.shr-btn')) el.appendChild(makeBtn(d, 'مشاركة'));
      el.appendChild(rowFor(d));
    }

    /* بوستات المنصة القديمة في تبويب الأخبار */
    var posts = doc.querySelectorAll('#posts .post');
    for (i = 0; i < posts.length; i++) {
      el = posts[i];
      if (el.querySelector('.shr-row')) continue;
      var t = txt(el.querySelector('h3'));
      if (!t) continue;
      if (!el.id) el.id = 'post-' + slug(t);
      d = { title: t, text: t + ' — ' + SITE, url: PAGE + '#' + el.id };
      if (!el.querySelector('.shr-btn')) el.appendChild(makeBtn(d, 'مشاركة'));
      el.appendChild(rowFor(d));
    }

    /* بنود الأخبار في الرئيسية (بتفتح تبويب الأخبار) */
    var nits = doc.querySelectorAll('button.h2-nitem');
    for (i = 0; i < nits.length; i++) {
      el = nits[i];
      if (el.querySelector('.shr-btn')) continue;
      var h = txt(el.querySelector('b'));
      if (!h) continue;
      el.appendChild(makeBtn({ title: h, text: h + ' — ' + SITE, url: PAGE + '#news' }));
    }

    /* كروت نتائج البحث */
    var jp = doc.querySelectorAll('article.jp-card[data-id]');
    for (i = 0; i < jp.length; i++) {
      el = jp[i];
      if (el.querySelector('.shr-row')) continue;
      d = entryData(el);
      if (!d) continue;
      row = rowFor(d);
      var acts = el.querySelector('.jp-acts');
      if (acts) acts.appendChild(row); else el.appendChild(row);
    }

    /* الإعلانات في مساحة الإعلانات */
    var ads = doc.querySelectorAll('#ads .ad');
    for (i = 0; i < ads.length; i++) {
      el = ads[i];
      if (el.querySelector('.shr-row')) continue;
      var at = txt(el.querySelector('h3'));
      if (!at) continue;
      var link = el.querySelector('.ad-body a[href]');
      var lu = link ? absUrl(link.getAttribute('href')) : '';
      d = { title: at, text: at + ' — ' + SITE, url: isLocal(lu) ? lu : (lu || PAGE + '#ads-space-card') };
      var body = el.querySelector('.ad-body') || el;
      body.appendChild(rowFor(d));
    }
  }

  /* صفحة الخبر: صف الأيقونات مكتوب جوه الصفحة نفسها، هنا بنوصّله بس */
  function wireStatic() {
    var rows = doc.querySelectorAll('.shr-row[data-shr-url]');
    for (var i = 0; i < rows.length; i++) {
      var el = rows[i];
      if (el.getAttribute('data-shr-wired')) continue;
      el.setAttribute('data-shr-wired', '1');
      var url = el.getAttribute('data-shr-url') || PAGE;
      var title = el.getAttribute('data-shr-title') || clean(doc.title);
      var d = { title: title, text: title, url: url };
      var cp = el.querySelector('[data-shr-copy]');
      if (cp) {
        (function (btn, data) {
          btn.addEventListener('click', function (ev) {
            ev.preventDefault();
            copy(data.url).then(function () {
              btn.classList.add('on');
              btn.innerHTML = IC.ok;
              toast('اتنسخ الرابط ✓');
              setTimeout(function () { btn.classList.remove('on'); btn.innerHTML = IC.link; }, 2000);
            }).catch(function () { toast('مقدرتش أنسخ — علّم على الرابط وانسخه'); });
          });
        })(cp, d);
      }
      if (native() && !el.querySelector('[data-shr-native]')) {
        var nat = doc.createElement('button');
        nat.type = 'button';
        nat.className = 'shr-i shr-i-nat';
        nat.setAttribute('data-shr-native', '');
        nat.setAttribute('aria-label', 'مشاركة من الموبايل');
        nat.setAttribute('title', 'مشاركة');
        nat.innerHTML = IC.share;
        nat.addEventListener('click', function (ev) { ev.preventDefault(); share(d); });
        el.insertBefore(nat, el.firstChild);
      }
    }
  }

  /* زرار مشاركة التطبيق نفسه — تالت زرار في صف الزراير جنب «حمّل التطبيق» و«جروب القرية» */
  function mountApp() {
    if (doc.getElementById('shr-app')) return;
    var b = doc.createElement('button');
    b.type = 'button';
    b.id = 'shr-app';
    b.className = 'shr-app';
    b.innerHTML = IC.share + '<span>شارك التطبيق</span>';
    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      share({
        title: 'مباشر من أبوخليفة',
        text: 'دليلك الشامل لمركز القنطرة غرب وضواحيها — كل اللي بتدور عليه في منطقتك.. بين إيديك!',
        url: ROOT
      });
    });
    var row = doc.getElementById('hdr-ic-row');
    if (row) {
      b.className = 'hdr-ic hdr-ic-shr';
      b.setAttribute('aria-label', 'شارك التطبيق');
      b.setAttribute('title', 'شارك التطبيق');
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5 15.4 17.4"/><path d="M15.4 6.6 8.6 10.5"/></svg><small>شارك التطبيق</small>';
      row.appendChild(b);
      return;
    }
    /* احتياط: لو الصف مش موجود، الزرار يرجع تحت خانة البحث زي الأول */
    var form = doc.getElementById('hero-search');
    if (!form || !form.parentNode) return;
    form.parentNode.insertBefore(b, form.nextSibling);
  }

  /* لينك مشاركة لخبر: يفتح تبويب الأخبار ويودّي على الخبر نفسه */
  function flash(el) {
    if (!el) return;
    try { el.scrollIntoView({ block: 'center' }); } catch (e) { el.scrollIntoView(); }
    el.classList.add('shr-flash');
    setTimeout(function () { el.classList.remove('shr-flash'); }, 2400);
  }

  function openFromHash() {
    var h = (location.hash || '').replace('#', '');
    if (h.indexOf('post-') !== 0) return;
    var tries = 0;
    (function tick() {
      var el = doc.getElementById(h);
      if (!el) { if (++tries < 30) setTimeout(tick, 150); return; }
      if (window.MB && window.MB.goTab) window.MB.goTab('tab-news');
      setTimeout(function () { flash(doc.getElementById(h)); }, 300);
    })();
  }

  /* لينك خبر جوه المنصة: ?n=<id>#news */
  function openFromParam() {
    var m = /[?&]n=([^&#]+)/.exec(location.search || '');
    if (!m) return;
    var id = decodeURIComponent(m[1]);
    var tries = 0;
    (function tick() {
      var list = doc.querySelectorAll('[data-nid]');
      var hit = null;
      for (var i = 0; i < list.length; i++) { if (list[i].getAttribute('data-nid') === id) { hit = list[i]; break; } }
      if (!hit) { if (++tries < 40) setTimeout(tick, 200); return; }
      if (window.MB && window.MB.goTab) window.MB.goTab('tab-news');
      setTimeout(function () { flash(hit); }, 350);
    })();
  }

  function start() {
    mountApp();
    wireStatic();
    decorate();
    openFromHash();
    openFromParam();
    var timer = null;
    var mo = new MutationObserver(function () {
      if (timer) return;
      timer = setTimeout(function () { timer = null; decorate(); }, 140);
    });
    mo.observe(doc.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', openFromHash);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
  else start();
})();
