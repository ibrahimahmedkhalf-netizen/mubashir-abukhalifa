/* home-v2.js — واجهة الرئيسية الجديدة (نسخة التجربة بس).
   بيضيف شريط علوي، والأربع زراير الكبار، وزراير «كل جديد» والمناطق، وقائمة.
   كل زرار بيروح لمكان شغال بالفعل في الموقع. مابيشيلش أي عنصر ظاهر. */
(function () {
  var doc = document;
  var ICO = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15.5V10a6 6 0 1 0-12 0v5.5L4.5 18h15z"/><path d="M9.5 20.5a2.6 2.6 0 0 0 5 0"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H10a1.7 1.7 0 0 0 1-1.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V10a1.7 1.7 0 0 0 1.6 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    headset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="2.6" y="13" width="4.4" height="6.4" rx="2.2"/><rect x="17" y="13" width="4.4" height="6.4" rx="2.2"/><path d="M19.2 19.4a4.6 4.6 0 0 1-4.2 2.6H13"/></svg>',
    mega: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11v2a1 1 0 0 0 1 1h2l5.5 3.6V6.4L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.2a5 5 0 0 1 0 7.6"/><path d="M18.2 5.4a8.6 8.6 0 0 1 0 13.2"/><path d="M6.4 14v4.4a1.6 1.6 0 0 0 3.2 0V15"/></svg>',
    news: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="14" height="15" rx="2"/><path d="M17 9h3a1 1 0 0 1 1 1v7a2.5 2.5 0 0 1-2.5 2.5H17"/><path d="M6.4 8.4h7.2"/><path d="M6.4 12h7.2"/><path d="M6.4 15.6h4.4"/></svg>',
    fb: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#fff"/><path fill="#1877F2" d="M15.6 14.4l.5-3.3h-3.2V9c0-.9.4-1.8 1.9-1.8h1.4V4.4s-1.3-.2-2.6-.2c-2.6 0-4.3 1.6-4.3 4.4v2.5H6.4v3.3h2.9v7.9a11 11 0 0 0 3.6 0v-7.9h2.7z"/></svg>',
    fire: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s5 4.2 5 8.6A5 5 0 0 1 7 12c0-1.6.7-2.9 1.5-3.9.4 1.2 1.2 1.9 2 1.9 1.2 0 1.6-1.3 1.5-2.6-.1-1.5 0-3 0-4.4z"/><path d="M12 21a5 5 0 0 0 5-5"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M4 20.2c0-3.4 3.6-5.6 8-5.6s8 2.2 8 5.6z"/></svg>'
  };

  function mk(tag, cls, html) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function go(tab) {
    var b = doc.querySelector('.tabbar [data-tab="' + tab + '"]');
    if (b) { b.click(); return true; }
    var g = doc.querySelector('[data-goto="' + tab + '"]');
    if (g) { g.click(); return true; }
    return false;
  }

  /* ---------- الشريط العلوي ---------- */
  function topBar(hero) {
    var bar = mk('div', 'hv2-top');
    var right = mk('div', 'hv2-top-r');
    var bell = mk('button', 'hv2-tb');
    bell.type = 'button';
    bell.setAttribute('aria-label', 'الأخبار');
    bell.innerHTML = ICO.bell + '<span class="hv2-badge" hidden>0</span>';
    bell.addEventListener('click', function () { go('tab-news'); });
    var gear = mk('button', 'hv2-tb');
    gear.type = 'button';
    gear.setAttribute('aria-label', 'التصميم والإعدادات');
    gear.innerHTML = ICO.gear;
    gear.addEventListener('click', function () { go('tab-studio'); });
    right.appendChild(bell); right.appendChild(gear);

    var menu = mk('button', 'hv2-tb');
    menu.type = 'button';
    menu.setAttribute('aria-label', 'القائمة');
    menu.innerHTML = ICO.menu;
    menu.addEventListener('click', function () { openMenu(); });

    bar.appendChild(menu);
    bar.appendChild(right);
    hero.insertBefore(bar, hero.firstChild);

    /* عدّاد الأخبار: عدد الأخبار المنشورة فعلًا */
    fetch('data/data.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var n = (d.posts || []).length;
        if (!n) return;
        var b = bell.querySelector('.hv2-badge');
        b.textContent = n; b.hidden = false;
      })
      .catch(function () {});
  }

  /* ---------- قائمة الشريط ---------- */
  var menuEl = null;
  function openMenu() {
    if (!menuEl) {
      menuEl = mk('div', 'hv2-menu');
      menuEl.hidden = true;
      var box = mk('div', 'hv2-menu-box');
      var head = mk('div', 'hv2-menu-h', '<span>كل أقسام الموقع</span>');
      var x = mk('button', 'hv2-menu-x', '✕');
      x.type = 'button';
      x.setAttribute('aria-label', 'إغلاق');
      x.addEventListener('click', function () { menuEl.hidden = true; });
      head.appendChild(x);
      box.appendChild(head);
      var items = [
        ['الرئيسية', 'tab-home'], ['الأخبار', 'tab-news'], ['الأقسام', 'tab-dir'],
        ['سجّل نشاطك', 'tab-reg'], ['التصميم', 'tab-studio'], ['المساعد', 'tab-ai'],
        ['تواصل', 'tab-contact']
      ];
      items.forEach(function (it) {
        var b = mk('button', 'hv2-mi', it[0]);
        b.type = 'button';
        b.addEventListener('click', function () { menuEl.hidden = true; go(it[1]); });
        box.appendChild(b);
      });
      menuEl.appendChild(box);
      menuEl.addEventListener('click', function (ev) { if (ev.target === menuEl) menuEl.hidden = true; });
      doc.body.appendChild(menuEl);
    }
    menuEl.hidden = false;
  }

  /* ---------- الأربع زراير ---------- */
  function fourButtons(hero) {
    var wrap = mk('div', 'hv2-four');
    var adminWa = 'https://wa.me/201006792727?text=' + encodeURIComponent('استفسار من زائر مباشر من أبوخليفة');

    var a = mk('button', 'hv2-big hv2-b1', ICO.headset + '<span>التواصل مع الإدارة</span>');
    a.type = 'button';
    a.addEventListener('click', function () { go('tab-contact'); });

    var b = mk('a', 'hv2-big hv2-b2', ICO.mega + '<span>إبلاغ مشكلة أو استفسار</span>');
    b.href = adminWa; b.target = '_blank'; b.rel = 'noopener';

    var c = mk('button', 'hv2-big hv2-b3', ICO.news + '<span>أخبار وخدمات القرية</span>');
    c.type = 'button';
    c.addEventListener('click', function () { go('tab-news'); });

    var d = mk('a', 'hv2-big hv2-b4', ICO.fb + '<span>صفحتنا على Facebook</span>');
    d.href = 'https://www.facebook.com/qaryetabokhalifa';
    d.target = '_blank'; d.rel = 'noopener';
    d.id = 'hv2-fb';

    wrap.appendChild(a); wrap.appendChild(b); wrap.appendChild(c); wrap.appendChild(d);

    var anchor = hero.querySelector('#hero-search') || hero.querySelector('.founder');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
    else hero.appendChild(wrap);

    /* لو رابط صفحة فيسبوك مختلف في الإعدادات، نستخدمه */
    fetch('data/data.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (dd) {
        var s = dd.settings || {};
        var u = s.facebookPage || s.facebook;
        if (u) d.href = u;
      })
      .catch(function () {});
  }

  /* ---------- كل جديد + المناطق ---------- */
  function newRow(hero) {
    var wrap = mk('div', 'hv2-new');
    var main = mk('button', 'hv2-new-main', ICO.fire + '<span>كل جديد على مدار الساعة</span>');
    main.type = 'button';
    main.addEventListener('click', function () {
      var news = null;
      var hs = doc.querySelectorAll('#tab-home h2');
      for (var i = 0; i < hs.length; i++) {
        if ((hs[i].textContent || '').indexOf('الأخبار') > -1) { news = hs[i]; break; }
      }
      if (news) {
        var sec = news.closest('.card') || news.parentNode;
        sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        sec.classList.add('shr-flash');
        setTimeout(function () { sec.classList.remove('shr-flash'); }, 2400);
      } else { go('tab-news'); }
    });

    var areas = mk('div', 'hv2-areas');
    var list = [
      ['abu', 'أبوخليفة'], ['qantara', 'القنطرة'], ['villages', 'الضواحي']
    ];
    var btns = {};
    list.forEach(function (it) {
      var b = mk('button', 'hv2-area', it[1]);
      b.type = 'button';
      b.dataset.area = it[0];
      b.addEventListener('click', function () {
        if (window.MB_AREA && window.MB_AREA.set) window.MB_AREA.set(it[0]);
        Object.keys(btns).forEach(function (k) { btns[k].classList.toggle('on', k === it[0]); });
        go('tab-dir');
      });
      btns[it[0]] = b;
      areas.appendChild(b);
    });
    /* لو المستخدم مختار منطقة قبل كده، نعلّم عليها */
    try {
      if (window.MB_AREA && window.MB_AREA.get) {
        var cur = window.MB_AREA.get();
        if (btns[cur]) btns[cur].classList.add('on');
      }
    } catch (e) {}

    wrap.appendChild(main);
    wrap.appendChild(areas);

    var four = hero.querySelector('.hv2-four');
    if (four && four.parentNode) four.parentNode.insertBefore(wrap, four.nextSibling);
    else hero.appendChild(wrap);
  }

  /* ---------- أيقونة المؤسس ---------- */
  function founderBar(hero) {
    var f = hero.querySelector('.founder');
    if (!f || f.querySelector('.fd-who')) return;
    var name = f.querySelector('.fd-name'), role = f.querySelector('.fd-role');
    if (!name || !role) return;
    var who = mk('div', 'fd-who');
    who.appendChild(name);
    who.appendChild(role);
    var ic = mk('span', 'hv2-fd-ic', ICO.user);
    ic.setAttribute('aria-hidden', 'true');
    f.appendChild(ic);
    f.appendChild(who);
  }


  /* ---------- بطاقات المعلومات (أرقام حقيقية من البيانات) ---------- */
  var MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function isAbu(e) {
    /* نفس تصنيف المناطق اللي الموقع بيستخدمه، عشان الأرقام متتعارضش */
    try { if (window.MB_AREA && window.MB_AREA.of) return window.MB_AREA.of(e) === 'abu'; } catch (x) {}
    var t = [e.name, e.sub, e.address].join(' ');
    return /ابو ?خليفه|الجبسات|الجباسات/.test(t);
  }
  function stats(hero) {
    fetch('data/directory.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var ents = d.entries || [];
        var abu = ents.filter(isAbu).length;
        var last = '';
        ents.forEach(function (e) { if (e.updated && e.updated > last) last = e.updated; });
        var lastTxt = '';
        if (last) {
          var p = last.split('-');
          lastTxt = (+p[2] || '') + ' ' + (MONTHS[(+p[1] || 1) - 1] || '');
        }

        var wrap = mk('div', 'hv2-stats');
        var cells = [
          [String(ents.length), 'نشاط على المنصة'],
          [String(abu), 'في أبوخليفة'],
          [lastTxt || '—', 'آخر تحديث']
        ];
        cells.forEach(function (c) {
          var card = mk('div', 'hv2-stat');
          card.innerHTML = '<b>' + c[0] + '</b><span>' + c[1] + '</span>';
          wrap.appendChild(card);
        });

        var loc = mk('div', 'hv2-loc',
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>' +
          '<span>أبوخليفة — مركز القنطرة غرب — المناطق المجاورة</span>');

        var anchor = hero.querySelector('.hv2-new') || hero.querySelector('.hv2-four');
        var parent = anchor && anchor.parentNode ? anchor.parentNode : hero;
        if (anchor && anchor.nextSibling) { parent.insertBefore(wrap, anchor.nextSibling); parent.insertBefore(loc, wrap.nextSibling); }
        else { parent.appendChild(wrap); parent.appendChild(loc); }
      })
      .catch(function () {});
  }

  /* ---------- شارة شريك التطوير ---------- */
  function partnerBadge(hero) {
    var f = hero.querySelector('.founder');
    if (!f || f.querySelector('.hv2-partner')) return;
    var b = mk('span', 'hv2-partner',
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>شريك التطوير');
    f.appendChild(b);
  }

  function boot() {
    doc.body.classList.add('hv2');
    var hero = doc.querySelector('header.hero');
    if (!hero) return;
    founderBar(hero);
    partnerBadge(hero);
    topBar(hero);
    fourButtons(hero);
    newRow(hero);
    stats(hero);
    var q = doc.getElementById('hero-q');
    if (q) q.setAttribute('placeholder', 'ابحث هنا.. مثال: دكتور، خدمة أو أي معلومة');
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
