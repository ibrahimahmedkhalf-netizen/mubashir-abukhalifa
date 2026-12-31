/* newyear-2027.js — لمسة رأس السنة: شماريخ على Canvas + شاشة تهنئة قصيرة.
   بتظهر مرة واحدة في اليوم لنفس الزائر، بتقفل لوحدها بعد ~٣.٦ ثانية أو بأي لمسة.
   من غير صوت، ومن غير أي طلب شبكة، والرسم بيقف خالص أول ما الشاشة تقفل. */
(function () {
  'use strict';
  var el = document.getElementById('ny27');
  var bar = document.getElementById('ny27-bar');
  if (!el && !bar) return;

  var KEY = 'mb_ny2027_seen';

  function dayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  /* نافذة الظهور: من ليلة رأس السنة لحد آخر ٢ يناير ٢٠٢٧ */
  function inWindow(k) { return k >= '2026-12-31' && k <= '2027-01-02'; }

  var today = dayKey();
  if (!inWindow(today)) {
    if (el && el.parentNode) el.parentNode.removeChild(el);
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    return;
  }

  function showBar() { if (bar) bar.hidden = false; }

  var seen = false;
  try { seen = localStorage.getItem(KEY) === today; } catch (e) { seen = false; }

  if (!el || seen) {
    if (el && el.parentNode) el.parentNode.removeChild(el);
    showBar();
    return;
  }

  /* ---------- الشماريخ ---------- */
  var cv = document.getElementById('ny27-fx');
  var ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  var reduce = false;
  try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var W = 0, H = 0, DPR = 1, raf = null, last = 0, elapsed = 0, parts = [], rockets = [];
  var COLORS = [
    ['#F5D061', '#FFF0B8'],  /* دهبي */
    ['#FF6B57', '#FFC0B6'],  /* أحمر */
    ['#5AA9FF', '#C6E0FF'],  /* أزرق */
    ['#FFFFFF', '#E6EEFF']   /* أبيض */
  ];
  /* جدول الإطلاق: (ثانية، مكان أفقي، ارتفاع الانفجار، اللون، فرقعة كبيرة) */
  var SCHED = [
    [0.12, 0.24, 0.30, 0, 0],
    [0.34, 0.75, 0.24, 2, 0],
    [0.55, 0.50, 0.29, 0, 1],
    [0.88, 0.28, 0.19, 1, 0],
    [1.12, 0.70, 0.37, 3, 0],
    [1.40, 0.16, 0.42, 2, 0],
    [1.66, 0.84, 0.18, 0, 0],
    [1.95, 0.40, 0.22, 1, 0],
    [2.25, 0.62, 0.33, 2, 0],
    [2.55, 0.22, 0.28, 0, 0],
    [2.85, 0.76, 0.26, 3, 0]
  ];
  var done = [];

  /* ---------- الصوت: فرقعة الشماريخ + جينجل قصير، متولّد بالكود (مفيش أي ملف صوت) ---------- */
  var AC = window.AudioContext || window.webkitAudioContext;
  var actx = null, master = null, audioOn = false, pendingSound = false, muted = false, lastUnlock = 0, unlockTried = false;
  try { muted = localStorage.getItem('mb_ny2027_sound') === 'off'; } catch (e) {}

  function audioInit() {
    if (actx || !AC) return actx;
    try {
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0.0001;
      /* ليمتر بسيط: بيمنع التشويش (clipping) لو الصوت علي */
      var lim = actx.createDynamicsCompressor();
      lim.threshold.value = -10;
      lim.knee.value = 6;
      lim.ratio.value = 20;
      lim.attack.value = 0.003;
      lim.release.value = 0.25;
      master.connect(lim);
      lim.connect(actx.destination);
    } catch (e) { actx = null; }
    return actx;
  }

  function fadeMaster(to, sec) {
    if (!master || !actx) return;
    try {
      var t = actx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), t);
      master.gain.exponentialRampToValueAtTime(Math.max(to, 0.0001), t + sec);
    } catch (e) {}
  }

  function note(freq, at, dur, type, gain) {
    if (!actx) return;
    try {
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'triangle';
      o.frequency.setValueAtTime(freq, at);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(gain || 0.18, at + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g); g.connect(master);
      o.start(at); o.stop(at + dur + 0.05);
    } catch (e) {}
  }

  /* فانفير احتفالي قصير (~٣ ثواني) من تأليفي — مفيش أي حقوق على حد */
  function jingle() {
    if (!actx) return;
    var t = actx.currentTime + 0.04;
    note(523.25, t, 0.34, 'triangle', 0.30);
    note(659.25, t + 0.16, 0.34, 'triangle', 0.30);
    note(783.99, t + 0.32, 0.40, 'triangle', 0.30);
    note(1046.50, t + 0.50, 0.90, 'triangle', 0.38);
    note(523.25, t, 1.35, 'sine', 0.14);
    note(261.63, t, 1.60, 'sine', 0.18);
    note(1318.51, t + 0.92, 0.45, 'sine', 0.10);
    note(1567.98, t + 1.14, 0.45, 'sine', 0.10);
    note(2093.00, t + 1.36, 0.55, 'sine', 0.09);
  }

  /* طخّ الشمروخ: نبضة ضوضاء + دفعة واطية */
  function pop(big) {
    if (!actx || !audioOn) return;
    var t = actx.currentTime;
    try {
      var dur = big ? 0.45 : 0.3;
      var len = Math.floor(actx.sampleRate * dur);
      var buf = actx.createBuffer(1, len, actx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var x = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, big ? 2.4 : 3.2);
      }
      var src = actx.createBufferSource(); src.buffer = buf;
      var bp = actx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = big ? 950 : 1500; bp.Q.value = 0.7;
      var g = actx.createGain(); g.gain.value = big ? 1.5 : 0.95;
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t);
      var o = actx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(big ? 120 : 160, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.2);
      var og = actx.createGain();
      og.gain.setValueAtTime(big ? 0.95 : 0.6, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(og); og.connect(master);
      o.start(t); o.stop(t + 0.34);
    } catch (e) {}
  }

  /* المتصفحات بتمنع الصوت التلقائي: بنجرّب على طول، ولو اتمنع بنستنى أول لمسة */
  function startSound() {
    if (muted || audioOn) return;
    if (!audioInit()) return;
    var go = function () {
      if (audioOn || muted) return;
      audioOn = true; pendingSound = false;
      fadeMaster(0.9, 0.35);
      jingle();
    };
    if (actx.state === 'suspended') {
      /* بنعلّم إن الصوت مستني لمسة قبل ما نجرب، عشان لو الوعد ما اتحلّش خالص
         أول لمسة تفضل «تفتح الصوت» مش «تقفل الشاشة». */
      pendingSound = true;
      try {
        actx.resume().then(function () {
          if (actx && actx.state === 'running') go();
        }, function () {});
      } catch (e) {}
    } else { go(); }
  }

  function stopSound() {
    if (!actx) return;
    fadeMaster(0.0001, 0.25);
    var a = actx;
    setTimeout(function () { try { a.close(); } catch (e) {} }, 320);
    actx = null; master = null; audioOn = false;
  }

  function resize() {
    if (!cv || !ctx) return;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth || window.innerWidth;
    H = cv.clientHeight || window.innerHeight;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function boom(x, y, ci, big) {
    pop(big);
    var cols = COLORS[ci % COLORS.length];
    var n = big ? 118 : 74;
    if (reduce) n = Math.round(n * 0.3);
    var speed = big ? 7.4 : 5.6;
    for (var i = 0; i < n; i++) {
      var a = (Math.PI * 2 * i / n) + (Math.random() - 0.5) * 0.14;
      var sp = speed * (0.35 + Math.random() * 0.85);
      parts.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0, max: 0.95 + Math.random() * 0.85,
        c: (i % 4 === 0) ? cols[1] : cols[0],
        r: (big ? 2.1 : 1.7) * (0.7 + Math.random() * 0.7)
      });
    }
    parts.push({ x: x, y: y, vx: 0, vy: 0, life: 0, max: 0.26, c: '#FFFFFF', r: big ? 36 : 26, flash: 1 });
    /* قلب الفرقعة */
    for (var k = 0; k < (big ? 10 : 6); k++) {
      var ang = Math.random() * Math.PI * 2, spd = Math.random() * 1.1;
      parts.push({ x: x, y: y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        life: 0, max: 0.45 + Math.random() * 0.3, c: '#FFFFFF', r: big ? 2.6 : 2 });
    }
  }

  function frame(ts) {
    if (!raf) return;
    if (!last) last = ts;
    var dt = Math.min((ts - last) / 1000, 0.05);
    last = ts;
    elapsed += dt;
    var f = dt * 60;

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    /* إطلاق الصواريخ */
    for (var s = 0; s < SCHED.length; s++) {
      if (done[s] || elapsed < SCHED[s][0]) continue;
      done[s] = 1;
      rockets.push({ x: SCHED[s][1] * W, y: H + 8, ty: SCHED[s][2] * H, t: 0, dur: 0.40 + Math.random() * 0.08, ci: SCHED[s][3], big: SCHED[s][4] });
    }

    /* الصواريخ طالعة */
    for (var r = rockets.length - 1; r >= 0; r--) {
      var R = rockets[r];
      R.t += dt;
      var p = Math.min(R.t / R.dur, 1);
      var e = 1 - Math.pow(1 - p, 2.2);
      var yy = R.y + (R.ty - R.y) * e;
      ctx.strokeStyle = 'rgba(255,232,170,' + (0.55 * (1 - p) + 0.18).toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(R.x, yy + 14);
      ctx.lineTo(R.x, yy);
      ctx.stroke();
      ctx.fillStyle = '#FFF3C4';
      ctx.beginPath();
      ctx.arc(R.x, yy, 1.8, 0, 6.2832);
      ctx.fill();
      if (p >= 1) { boom(R.x, R.ty, R.ci, R.big); rockets.splice(r, 1); }
    }

    /* الشرارات */
    for (var i = parts.length - 1; i >= 0; i--) {
      var q = parts[i];
      q.life += dt;
      if (q.life >= q.max) { parts.splice(i, 1); continue; }
      q.x += q.vx * f;
      q.y += q.vy * f;
      q.vy += 0.05 * f;
      q.vx *= Math.pow(0.975, f);
      q.vy *= Math.pow(0.975, f);
      var al = 1 - (q.life / q.max);
      if (al < 0) al = 0;
      if (q.flash) {
        var fr = q.r * (1.25 - al * 0.35);
        var gr = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, fr);
        gr.addColorStop(0, 'rgba(255,255,255,' + (al * 0.75).toFixed(3) + ')');
        gr.addColorStop(0.45, 'rgba(255,240,190,' + (al * 0.28).toFixed(3) + ')');
        gr.addColorStop(1, 'rgba(255,240,190,0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(q.x, q.y, fr, 0, 6.2832); ctx.fill();
        continue;
      }
      var rr = q.r * (0.6 + al * 0.7);
      /* هالة خفيفة حوالين الشرارة */
      ctx.globalAlpha = al * 0.22;
      ctx.fillStyle = q.c;
      ctx.beginPath(); ctx.arc(q.x, q.y, rr * 2.7, 0, 6.2832); ctx.fill();
      /* القلب اللامع */
      ctx.globalAlpha = al;
      ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = window.requestAnimationFrame(frame);
  }

  function startFx() {
    if (!ctx) return;
    resize();
    window.addEventListener('resize', resize);
    last = 0; elapsed = 0; parts = []; rockets = []; done = [];
    raf = window.requestAnimationFrame(frame);
  }
  function stopFx() {
    if (raf) { window.cancelAnimationFrame(raf); raf = null; }
    window.removeEventListener('resize', resize);
    if (ctx) { ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H); }
  }

  /* ---------- الشاشة ---------- */
  el.hidden = false;
  el.removeAttribute('aria-hidden');
  var raf2 = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
  raf2(function () { el.classList.add('on'); });
  startFx();
  startSound();

  var closed = false;
  function close() {
    if (closed) return;
    closed = true;
    try { localStorage.setItem(KEY, today); } catch (e) {}
    stopFx();
    stopSound();
    el.classList.add('out');
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
      showBar();
    }, 420);
  }

  /* تقفل لوحدها بعد ~٣.٦ ثانية */
  setTimeout(close, 3600);

  /* أو بأي لمسة/كليك/سكرول/مفتاح */
  ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (t) {
    el.addEventListener(t, function (e) {
      var tg = e.target;
      if (tg && tg.closest && (tg.closest('.ny27-close') || tg.closest('.ny27-mute'))) return;
      /* لو المتصفح منع الصوت التلقائي: أول لمسة بتفتح الصوت بدل ما تقفل الشاشة */
      if (pendingSound && !unlockTried && !closed) { unlockTried = true; lastUnlock = Date.now(); startSound(); return; }
      if (Date.now() - lastUnlock < 300) return;
      close();
    }, { passive: true });
  });


  /* زرار الكتم — بيفضل محفوظ للزائر */
  var muteBtn = document.getElementById('ny27-mute');
  if (muteBtn) {
    var syncMute = function () {
      muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      muteBtn.textContent = muted ? '🔇 الصوت مقفول' : '🔊 الصوت شغال';
      muteBtn.setAttribute('aria-label', muted ? 'تشغيل صوت التهنئة' : 'كتم صوت التهنئة');
    };
    syncMute();
    muteBtn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      muted = !muted;
      try { localStorage.setItem('mb_ny2027_sound', muted ? 'off' : 'on'); } catch (e2) {}
      if (muted) { fadeMaster(0.0001, 0.12); }
      else { startSound(); if (audioOn) fadeMaster(0.9, 0.2); }
      syncMute();
    });
  }

  var btn = el.querySelector('.ny27-close');
  if (btn) btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); close(); });
})();
