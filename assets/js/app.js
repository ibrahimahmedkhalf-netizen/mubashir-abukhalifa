/* app.js — واجهة التطبيق */
/* WEBP_SWAP: صور المصغّرات بقت webp */
(function () {
  'use strict';

  /* ---------- التبويبات ---------- */
  const tabButtons = document.querySelectorAll('.tabbar button');

  /* كشف الكروت اللي في الشاشة: أي كارت جوه تبويب مخفي مش بيتحسب من
     IntersectionObserver، فكان التبويب بيفتح فاضي والعناصر شفافة (opacity 0). */
  function revealVisible() {
    const vh = window.innerHeight || 800;
    document.querySelectorAll('.rv:not(.in)').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh * 0.98) el.classList.add('in');
    });
  }
  MB.revealVisible = revealVisible;

  function goTab(id) {
    tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === id));
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === id));
    window.scrollTo({ top: 0 });
    /* D8: الرابط يعكس التبويب المفتوح عشان يبقى قابل للمشاركة والرجوع،
       من غير ما نلمس منطق الأنكور اللي فوق (بيقرا الهاش القديم قبل التحديث) */
    try {
      const slug = String(id || '').replace(/^tab-/, '');
      if (slug && location.hash !== '#' + slug) history.replaceState(null, '', '#' + slug);
    } catch (e) { }
    revealVisible(); setTimeout(revealVisible, 120); setTimeout(revealVisible, 600);
    if (MB.mountFb) MB.mountFb();
  }
  tabButtons.forEach((btn) => btn.addEventListener('click', () => goTab(btn.dataset.tab)));
  MB.goTab = goTab;

  /* روابط مباشرة للتبويبات: index.html#dir / #reg ... */
  function tabFromHash() {
    const h = (location.hash || '').replace('#', '').trim();
    if (!h) return null;
    const id = h.indexOf('tab-') === 0 ? h : 'tab-' + h;
    return document.getElementById(id) && document.getElementById(id).classList.contains('tab') ? id : null;
  }
  const startTab = tabFromHash();
  if (startTab) goTab(startTab);
  window.addEventListener('hashchange', () => { const t = tabFromHash(); if (t) goTab(t); });

  /* ---------- تحميل البيانات ---------- */
  let DATA = null;
  MB.loadData()
    .then((data) => {
      DATA = data;
      const s = data.settings || {};
      if (s.title) { document.getElementById('site-title').textContent = s.title; document.title = s.title; }
      if (s.tagline) document.getElementById('site-tagline').textContent = s.tagline;
      if (s.about) document.getElementById('site-about').textContent = s.about;

      const p1 = document.getElementById('c-phone1');
      const p2 = document.getElementById('c-phone2');
      const em = document.getElementById('c-email');
      if (s.phone1) { p1.textContent = s.phone1; p1.href = 'tel:+2' + s.phone1; }
      if (s.phone2) { p2.textContent = s.phone2; p2.href = 'tel:+2' + s.phone2; }
      if (s.email) { em.textContent = s.email; em.href = 'mailto:' + s.email; }

      const fb = document.getElementById('c-facebook');
      if (s.facebook && /^https?:\/\//.test(s.facebook)) { fb.href = s.facebook; document.getElementById('fb-row').classList.remove('hidden'); }

      renderPosts(data.posts || []);
      mountFb();
      if (window.MBSlides) window.MBSlides.init(data.slides || [], s);
      initReveal();
      renderAds(data.ads || [], s);
      if (window.MBV2) window.MBV2.init(s, data);
      if (window.MBHome) window.MBHome.init(data);

      if (window.MBDir) window.MBDir.init(s);
    })
    .catch(() => {
      document.getElementById('posts').innerHTML = '<p class="muted">حصلت مشكلة في تحميل البيانات. جرّب تاني.</p>';
    });

  const escH = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function renderPosts(posts) {
    const box = document.getElementById('posts');
    const feat = document.getElementById('news-feature');
    const list = posts.slice().reverse();
    list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    if (!list.length) {
      const m = '<p class="muted">لسه مفيش أخبار.</p>';
      box.innerHTML = m; if (feat) feat.innerHTML = m; return;
    }
    const srcLine = (p) => (p.source || p.editor)
      ? '<span class="nb-src">' + (p.source ? 'المصدر: ' + escH(p.source) : '') +
        (p.source && p.editor ? ' · ' : '') + (p.editor ? 'تحرير: ' + escH(p.editor) : '') + '</span>'
      : '';
    const big = (p) => '<article class="news-big">' +
      (p.image ? '<div class="nb-img"><img src="' + escH(p.image) + '" alt="" loading="lazy" decoding="async"></div>' : '') +
      '<div class="nb-body"><span class="nb-date">' + escH(p.date) + '</span>' +
      (p.urgent ? '<span class="n-urgent">عاجل</span>' : '') +
      '<h3>' + escH(p.title) + '</h3><p>' + escH(p.body).replace(/\n/g, '<br>') + '</p>' + srcLine(p) + '</div></article>';
    if (feat) feat.innerHTML = big(list[0]);
    box.innerHTML = big(list[0]) + (list.length > 1 ? '<h3 class="sub-h">أخبار سابقة</h3>' + list.slice(1).map((p) =>
      '<div class="post"><div class="date">' + escH(p.date) + '</div><h3>' + escH(p.title) + '</h3><p>' +
      escH(p.body).replace(/\n/g, '<br>') + '</p>' + (p.image ? '<img src="' + escH(p.image) + '" alt="" loading="lazy" decoding="async">' : '') + '</div>').join('') : '');
  }

  /* ---------- فيسبوك: Page Plugin (بيتحدّث أوتوماتيك من الصفحة) ---------- */
  function mountFb() {
    const s = (DATA && DATA.settings) || {};
    const page = s.facebookPage || s.facebook;
    if (!page) return;
    document.querySelectorAll('.fb-open').forEach((a) => { a.href = s.facebook || page; });
    document.querySelectorAll('.tab.active .fb-embed:not([data-on])').forEach((el) => {
      const w = Math.max(180, Math.min(500, Math.floor(el.clientWidth || 340)));
      const h = parseInt(el.dataset.h || '560', 10);
      const src = 'https://www.facebook.com/plugins/page.php?href=' + encodeURIComponent(page) +
        '&tabs=timeline&width=' + w + '&height=' + h + '&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false&lang=ar_AR';
      el.dataset.on = '1';
      el.innerHTML = '<div class="fb-skel">جاري تحميل بوستات الصفحة...</div><iframe title="صفحة مباشر من أبوخليفة على فيسبوك" src="' + src +
        '" width="' + w + '" height="' + h + '" style="border:0;overflow:hidden" scrolling="no" loading="lazy" allow="encrypted-media"></iframe>';
      /* الإطار بيظهر على طول. السطر اللي فوق بيتشال أول ما الإطار يخلص تحميل، أو بعد ٥ ثواني على الأكثر */
      const f = el.querySelector('iframe');
      const clearSkel = () => { const k = el.querySelector('.fb-skel'); if (k) k.remove(); };
      f.addEventListener('load', clearSkel);
      setTimeout(clearSkel, 5000);
    });
  }
  MB.mountFb = mountFb;

  /* ظهور الكروت تدريجي أثناء التمرير */
  function initReveal() {
    const cards = document.querySelectorAll('.card');
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 });
    cards.forEach((c) => { c.classList.add('rv'); io.observe(c); });
  }

  /* شبكة أمان: أي كارت ظاهر في الشاشة ولسه مخفي يظهر، سواء اتحقن بعد التحميل
     أو التبويب بتاعه اتفتح بعدين. */
  let rvTick = false;
  window.addEventListener('scroll', () => {
    if (rvTick) return;
    rvTick = true;
    requestAnimationFrame(() => { rvTick = false; revealVisible(); });
  }, { passive: true });
  setTimeout(revealVisible, 1200);

  /* ---------- مساحة الإعلانات ---------- */
  /* صورة الإعلان: نستخدم المصغّر لو موجود، ولو مش موجود نرجع للأصل */
  function adImg(src) {
    const full = String(src || '');
    const thumb = full.replace('assets/uploads/', 'assets/thumbs/').replace(/\.(jpe?g|png)$/i, '.webp');
    const fb = escH(full).replace(/'/g, '\\x27');
    return '<img src="' + escH(thumb) + '" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + fb + '\'">';
  }

  function renderAds(ads, s) {
    const box = document.getElementById('ads');
    if (!box) return;
    /* جديد: نعرض المقبول بس، ونشيل اللي انتهت مدته */
    const today = new Date().toISOString().slice(0, 10);
    ads = (ads || []).filter((a) => (a.state ? a.state === 'accepted' : true))
      .filter((a) => !a.expires || String(a.expires) >= today);
    const esc = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    if (!ads.length) {
      const num = String((s && s.phone1) || '').replace(/\D/g, '');
      const wa = num ? 'https://wa.me/' + (num.indexOf('0') === 0 ? '2' + num : num) + '?text=' + encodeURIComponent('عايز أعلن في مباشر من أبوخليفة') : '#';
      box.innerHTML = '<div class="ad-empty"><p>المساحة دي للإعلانات. لو عندك محل أو نشاط وعايز إعلانك يظهر هنا، كلمنا.</p>' +
        '<a class="btn yellow" href="' + wa + '" target="_blank" rel="noopener">أعلن معانا</a></div>';
      return;
    }
    box.innerHTML = ads.map((a) => (
      '<div class="ad">' +
      (a.image ? adImg(a.image) : '') +
      '<div class="ad-body">' +
      '<h3>' + esc(a.title) + '</h3>' +
      '<p>' + esc(a.text).replace(/\n/g, '<br>') + '</p>' +
      (a.phone ? '<a class="btn green" href="tel:+' + esc(String(a.phone).replace(/\D/g, '').replace(/^0/, '20')) + '">اتصل</a>' : '') +
      (a.link ? '<a class="btn" href="' + esc(a.link) + '" target="_blank" rel="noopener">تفاصيل</a>' : '') +
      '</div>' +
      '</div>'
    )).join('');
  }

  /* ---------- استوديو التصميم: الإطار ---------- */
  const frameText = document.getElementById('frame-text');
  const framePreview = document.getElementById('frame-preview');
  frameText.addEventListener('input', () => { framePreview.textContent = frameText.value; });

  document.getElementById('download-post').addEventListener('click', () => {
    const text = frameText.value.trim();
    if (!text) { frameText.focus(); return; }
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      const R = MB.FRAME_RECT;
      const rx = R.x * canvas.width, ry = R.y * canvas.height;
      const rw = R.w * canvas.width, rh = R.h * canvas.height;

      ctx.fillStyle = '#12294b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = 'rtl';

      /* قلّل حجم الخط لحد ما الكلام يدخل المساحة */
      let size = Math.floor(rw / 9);
      const lines = [];
      function wrap(fontSize) {
        ctx.font = '700 ' + fontSize + 'px Tahoma, Arial, sans-serif';
        lines.length = 0;
        text.split('\n').forEach((para) => {
          const words = para.split(/\s+/);
          let line = '';
          words.forEach((w) => {
            const test = line ? line + ' ' + w : w;
            if (ctx.measureText(test).width > rw && line) { lines.push(line); line = w; }
            else line = test;
          });
          lines.push(line);
        });
        return lines.length * fontSize * 1.5 <= rh;
      }
      while (size > 16 && !wrap(size)) size -= 2;
      wrap(size);

      const lh = size * 1.5;
      let y = ry + rh / 2 - ((lines.length - 1) * lh) / 2;
      lines.forEach((ln) => { ctx.fillText(ln, rx + rw / 2, y); y += lh; });

      const a = document.createElement('a');
      a.download = 'مباشر-من-أبوخليفة.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = 'assets/img/frame.webp';
  });

  /* ---------- أفكار منشورات (أوفلاين) ---------- */
  const TEMPLATES = [
    '🔴 عاجل | {topic} — كل التفاصيل أول بأول على مباشر من أبوخليفة.',
    '📢 {topic}: إيه اللي بيحصل دلوقتي وإيه اللي جاي؟ متابعة مستمرة مع إبراهيم خلف.',
    '💬 رأيك يهمنا: قولنا في كومنت إيه اللي عايز تعرفه عن {topic}.',
    '📍 من قلب أبوخليفة — تغطية خاصة عن {topic}.',
    '⭐ {topic}: 3 نقط لازم كل أهالي المنطقة يعرفوهم. 1) ... 2) ... 3) ...'
  ];
  document.getElementById('make-ideas').addEventListener('click', () => {
    const topic = document.getElementById('idea-topic').value.trim() || 'موضوع المنشور';
    const shuffled = TEMPLATES.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    document.getElementById('ideas').innerHTML = shuffled
      .map((t) => '<div class="idea">' + t.replace(/\{topic\}/g, topic) + '</div>')
      .join('');
  });

  /* ---------- المساعد الذكي (Gemini مجاني) ---------- */
  const KEY = 'mb_gemini_key', MODEL = 'mb_gemini_model';
  const mem = {};
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} delete mem[k]; }
  const aiSetup = document.getElementById('ai-setup');
  const aiChat = document.getElementById('ai-chat');
  const keyInput = document.getElementById('ai-key');
  const modelInput = document.getElementById('ai-model');
  const aiStatus = document.getElementById('ai-status');
  const chatLog = document.getElementById('chat-log');
  const chatInput = document.getElementById('chat-input');
  const chatStatus = document.getElementById('chat-status');
  const MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.5-pro', 'gemini-flash-latest'];

  function setStatus(el, text, bad) { if (!el) return; el.textContent = text || ''; el.className = 'status' + (text ? (bad ? ' err' : ' ok') : ''); }

  function arErr(msg) {
    const m = String(msg || '');
    if (/API key not valid|API_KEY_INVALID|invalid key/i.test(m)) return 'المفتاح غلط أو مش مفعّل. هاته من aistudio.google.com/apikey وجرب تاني.';
    if (/not found|NOT_FOUND|not supported|does not support/i.test(m)) return 'الموديل ده مش متاح لحسابك. جرّب موديل تاني من القايمة.';
    if (/quota|RESOURCE_EXHAUSTED|429/i.test(m)) return 'المفتاح شغال بس عدّيت الحد المجاني دلوقتي. استنى شوية وجرب تاني.';
    if (/PERMISSION_DENIED|403|not enabled|disabled/i.test(m)) return 'المفتاح مش مسموح له يستخدم Gemini. فعّل Gemini API من Google AI Studio.';
    return m || 'حصل خطأ مش معروف.';
  }

  async function callGemini(key, model, text, maxTokens) {
    const body = {
      systemInstruction: { parts: [{ text: 'أنت مساعد تطبيق "مباشر من أبوخليفة" مع إبراهيم خلف. رد بالعربي المصري باختصار وبشكل مفيد.' }] },
      contents: [{ role: 'user', parts: [{ text: text }] }]
    };
    if (maxTokens) body.generationConfig = { maxOutputTokens: maxTokens };
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((json.error && json.error.message) || ('HTTP ' + res.status));
    const cand = json.candidates && json.candidates[0];
    const parts = (cand && cand.content && cand.content.parts) || [];
    return parts.map((p) => p.text || '').join('').trim();
  }

  function showChat() { aiSetup.classList.add('hidden'); aiChat.classList.remove('hidden'); }
  function showSetup() { aiChat.classList.add('hidden'); aiSetup.classList.remove('hidden'); }
  if (lsGet(KEY)) showChat(); else showSetup();
  if (lsGet(MODEL)) modelInput.value = lsGet(MODEL);

  function addMsg(text, who) {
    const div = document.createElement('div');
    div.className = 'msg ' + who;
    const b = document.createElement('div');
    b.className = 'bubble';
    b.textContent = text;
    div.appendChild(b);
    chatLog.appendChild(div);
    chatLog.scrollTop = chatLog.scrollHeight;
    return b;
  }

  document.getElementById('save-key').addEventListener('click', async () => {
    const k = keyInput.value.trim();
    const m = (modelInput.value || '').trim() || 'gemini-2.5-flash';
    if (!k) { keyInput.focus(); setStatus(aiStatus, 'اكتب المفتاح الأول.', true); return; }
    setStatus(aiStatus, 'بنجرب المفتاح...', false);
    let lastErr = null;
    const order = [m].concat(MODELS.filter((x) => x !== m));
    for (const cand of order) {
      try {
        await callGemini(k, cand, 'اكتب كلمة: تمام', 24);
        lsSet(KEY, k); lsSet(MODEL, cand); modelInput.value = cand;
        setStatus(aiStatus, 'المفتاح شغال ✅' + (cand !== m ? ' (اشتغل على موديل ' + cand + ')' : ''), false);
        chatLog.innerHTML = '';
        showChat();
        addMsg('المساعد جاهز. اسأل أي حاجة أو اطلب تصميم منشور.', 'ai');
        return;
      } catch (e) {
        lastErr = e;
        if (!/not found|NOT_FOUND|not supported|does not support|404/i.test(String(e.message))) break;
      }
    }
    setStatus(aiStatus, arErr(lastErr && lastErr.message), true);
  });

  document.getElementById('ai-reset').addEventListener('click', () => {
    lsDel(KEY);
    chatLog.innerHTML = '';
    chatStatus.textContent = '';
    keyInput.value = '';
    showSetup();
    setStatus(aiStatus, 'اكتب مفتاح جديد أو غيّر الموديل.', false);
  });

  async function sendChat() {
    const q = chatInput.value.trim();
    if (!q) return;
    const key = lsGet(KEY);
    if (!key) { showSetup(); setStatus(aiStatus, 'محتاج تحط مفتاح Gemini الأول.', true); return; }
    chatInput.value = '';
    addMsg(q, 'user');
    const bubble = addMsg('بيفكر...', 'ai');
    setStatus(chatStatus, '', false);
    try {
      let text = '';
      const model = lsGet(MODEL) || 'gemini-2.5-flash';
      try {
        text = await callGemini(key, model, q);
      } catch (e) {
        if (/not found|NOT_FOUND|not supported|does not support|404/i.test(String(e.message))) {
          const alt = MODELS.filter((x) => x !== model)[0];
          text = await callGemini(key, alt, q);
          lsSet(MODEL, alt); modelInput.value = alt;
        } else throw e;
      }
      bubble.textContent = text || 'مفيش رد.';
    } catch (e) {
      bubble.textContent = 'حصل خطأ: ' + arErr(e.message);
      setStatus(chatStatus, 'لو المفتاح جديد، اضغط «تغيير المفتاح» وجرب تاني.', true);
    }
  }
  document.getElementById('chat-send').addEventListener('click', sendChat);
  chatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
})();
