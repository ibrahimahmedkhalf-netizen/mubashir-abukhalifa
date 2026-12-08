/* share.js — زرار مشاركة على كل كارت خبر وكل كارت نشاط + زرار مشاركة التطبيق.
   ملف إضافي بالكامل: بيضيف زرار بس، ومابيشيلش ولا بيغيّر أي عنصر موجود.
   الطريقة: شير شيت الموبايل الأصلي (navigator.share). لو مش متاح (ديسكتوب أو متصفح قديم):
   واتساب / تليجرام / نسخ الرابط. */
(function () {
  'use strict';
  var doc = document;
  var PATH = location.pathname;
  var ROOT = location.origin + PATH.replace(/[^\/]*$/, '');
  var PAGE = location.origin + PATH;
  var ICO = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="18" cy="5" r="2.7"/><circle cx="6" cy="12" r="2.7"/><circle cx="18" cy="19" r="2.7"/></g><path d="M8.4 10.7 15.6 6.4M8.4 13.3l7.2 4.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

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

  /* ---------------- القائمة البديلة ---------------- */
  var menu = null, back = null;
  function closeMenu() {
    if (menu) { menu.remove(); menu = null; }
    if (back) { back.remove(); back = null; }
    doc.removeEventListener('keydown', onKey, true);
  }
  function onKey(e) { if (e.key === 'Escape') closeMenu(); }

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

  function openMenu(data) {
    closeMenu();
    var wa = 'https://wa.me/?text=' + encodeURIComponent((data.text ? data.text + '\n' : '') + data.url);
    var tg = 'https://t.me/share/url?url=' + encodeURIComponent(data.url) + (data.text ? '&text=' + encodeURIComponent(data.text) : '');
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
      '<a class="shr-mi shr-wa" href="' + esc(wa) + '" target="_blank" rel="noopener">واتساب</a>' +
      '<a class="shr-mi shr-tg" href="' + esc(tg) + '" target="_blank" rel="noopener">تليجرام</a>' +
      '<button type="button" class="shr-mi shr-cp">نسخ الرابط</button>' +
      '<div class="shr-url" dir="ltr">' + esc(data.url) + '</div>';
    doc.body.appendChild(back);
    doc.body.appendChild(menu);
    menu.querySelector('.shr-x').addEventListener('click', closeMenu);
    menu.querySelector('.shr-wa').addEventListener('click', function () { setTimeout(closeMenu, 500); });
    menu.querySelector('.shr-tg').addEventListener('click', function () { setTimeout(closeMenu, 500); });
    var cp = menu.querySelector('.shr-cp');
    cp.addEventListener('click', function () {
      copy(data.url).then(function () {
        cp.textContent = 'اتنسخ ✓';
        cp.classList.add('on');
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

  /* ---------------- الزرار ---------------- */
  function makeBtn(data, label) {
    var b = doc.createElement('span');
    b.className = 'shr-btn' + (label ? ' shr-inline' : '');
    b.setAttribute('role', 'button');
    b.setAttribute('tabindex', '0');
    b.setAttribute('title', 'مشاركة');
    b.setAttribute('aria-label', label ? label : 'مشاركة');
    b.innerHTML = ICO + (label ? '<span>' + label + '</span>' : '');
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

  /* ---------------- التركيب ---------------- */
  function decorate() {
    var i, el, d, b, more;

    /* كروت الأنشطة في تبويب الأقسام */
    var entries = doc.querySelectorAll('#dir-list .entry[data-id]');
    for (i = 0; i < entries.length; i++) {
      el = entries[i];
      if (el.querySelector('.shr-btn')) continue;
      d = entryData(el);
      if (!d) continue;
      b = makeBtn(d, 'مشاركة');
      more = el.querySelector('.more');
      if (more) more.insertAdjacentElement('afterend', b); else el.appendChild(b);
    }

    /* كروت الأنشطة في الرئيسية الجديدة */
    var cards = doc.querySelectorAll('a.h2-card[href*="shop="]');
    for (i = 0; i < cards.length; i++) {
      el = cards[i];
      if (el.querySelector('.shr-btn')) continue;
      d = entryData(el);
      if (!d) continue;
      el.appendChild(makeBtn(d));
    }

    /* كروت الأخبار في تبويب الأخبار */
    var posts = doc.querySelectorAll('#posts .post');
    for (i = 0; i < posts.length; i++) {
      el = posts[i];
      if (el.querySelector('.shr-btn')) continue;
      var t = txt(el.querySelector('h3'));
      if (!t) continue;
      if (!el.id) el.id = 'post-' + slug(t);
      el.appendChild(makeBtn({ title: t, text: t + ' — مباشر من أبوخليفة', url: PAGE + '#' + el.id }, 'مشاركة'));
    }

    /* كروت الأخبار في بلوك «الأخبار» */
    var nfs = doc.querySelectorAll('.nf-card');
    for (i = 0; i < nfs.length; i++) {
      el = nfs[i];
      if (el.querySelector('.shr-btn')) continue;
      var nt = txt(el.querySelector('.nf-title'));
      if (!nt) continue;
      el.appendChild(makeBtn({ title: nt, text: nt + ' — مباشر من أبوخليفة', url: PAGE + '#news' }, 'مشاركة'));
    }

    /* بنود الأخبار في الرئيسية */
    var nits = doc.querySelectorAll('button.h2-nitem');
    for (i = 0; i < nits.length; i++) {
      el = nits[i];
      if (el.querySelector('.shr-btn')) continue;
      var h = txt(el.querySelector('b'));
      if (!h) continue;
      el.appendChild(makeBtn({ title: h, text: h + ' — مباشر من أبوخليفة', url: PAGE + '#news' }));
    }

    /* كروت نتائج البحث */
    var jp = doc.querySelectorAll('article.jp-card[data-id]');
    for (i = 0; i < jp.length; i++) {
      el = jp[i];
      if (el.querySelector('.shr-btn')) continue;
      d = entryData(el);
      if (!d) continue;
      b = makeBtn(d, 'مشاركة');
      var acts = el.querySelector('.jp-acts');
      if (acts) acts.appendChild(b); else el.appendChild(b);
    }
  }

  /* زرار مشاركة التطبيق نفسه — بقى تالت زرار في صف الزراير جنب «حمّل التطبيق» و«جروب القرية» */
  function mountApp() {
    if (doc.getElementById('shr-app')) return;
    var b = doc.createElement('button');
    b.type = 'button';
    b.id = 'shr-app';
    b.className = 'shr-app';
    b.innerHTML = ICO + '<span>شارك التطبيق</span>';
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
  function openFromHash() {
    var h = (location.hash || '').replace('#', '');
    if (h.indexOf('post-') !== 0) return;
    var tries = 0;
    (function tick() {
      var el = doc.getElementById(h);
      if (!el) { if (++tries < 30) setTimeout(tick, 150); return; }
      if (window.MB && window.MB.goTab) window.MB.goTab('tab-news');
      setTimeout(function () {
        var t = doc.getElementById(h);
        if (!t) return;
        try { t.scrollIntoView({ block: 'center' }); } catch (e) { t.scrollIntoView(); }
        t.classList.add('shr-flash');
        setTimeout(function () { t.classList.remove('shr-flash'); }, 2400);
      }, 300);
    })();
  }

  function start() {
    mountApp();
    decorate();
    openFromHash();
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
