/* معرض الصور: أي صورة في كارت النشاط تتفتح كبيرة مع تمرير بين الصور وقفل */
(function () {
  var SEL = '.gallery-row img, .gal-grid img';
  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var imgs = [].slice.call(document.querySelectorAll(SEL)).filter(function (i) { return i && i.tagName === 'IMG'; });
    if (!imgs.length) return;

    var style = document.createElement('style');
    style.textContent =
      '.gallery-row img,.gal-grid img{cursor:zoom-in}'
      + '#mb-lb{position:fixed;inset:0;z-index:99999;background:#040b1a;display:none;align-items:center;justify-content:center;overscroll-behavior:contain}'
      + '#mb-lb.on{display:flex}'
      + '#mb-lb figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:10px;max-width:96vw}'
      + '#mb-lb img{max-width:96vw;max-height:80vh;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.65);object-fit:contain;background:#071121}'
      + '#mb-lb .cap{color:#CBD5E1;font-size:.85rem;font-weight:800;direction:ltr;unicode-bidi:isolate}'
      + '#mb-lb .b{position:absolute;background:rgba(10,25,47,.9);border:1px solid rgba(212,175,55,.5);color:#F5D061;width:46px;height:46px;border-radius:50%;font-size:20px;font-weight:900;display:flex;align-items:center;justify-content:center;cursor:pointer;line-height:1}'
      + '#mb-lb .x{top:14px;inset-inline-end:14px}'
      + '#mb-lb .p{inset-inline-start:10px;top:50%;transform:translateY(-50%)}'
      + '#mb-lb .n{inset-inline-end:10px;top:50%;transform:translateY(-50%)}'
      + 'body.mb-lb-lock{overflow:hidden}';
    document.head.appendChild(style);

    var ov = document.createElement('div');
    ov.id = 'mb-lb';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', 'عرض الصورة');
    ov.innerHTML = '<button type="button" class="b x" aria-label="قفل">✕</button>'
      + '<button type="button" class="b p" aria-label="الصورة السابقة">‹</button>'
      + '<figure><img alt=""><div class="cap"></div></figure>'
      + '<button type="button" class="b n" aria-label="الصورة التالية">›</button>';
    document.body.appendChild(ov);

    var pic = ov.querySelector('img'), cap = ov.querySelector('.cap');
    var cur = 0, sx = 0, sy = 0, moved = false;

    function show(i) {
      cur = (i + imgs.length) % imgs.length;
      var src = imgs[cur].getAttribute('data-full') || imgs[cur].currentSrc || imgs[cur].src;
      pic.src = src;
      pic.alt = imgs[cur].alt || '';
      cap.textContent = (cur + 1) + ' / ' + imgs.length;
    }
    function open(i) {
      show(i);
      ov.classList.add('on');
      document.body.classList.add('mb-lb-lock');
    }
    function close() {
      ov.classList.remove('on');
      document.body.classList.remove('mb-lb-lock');
      pic.removeAttribute('src');
    }
    function next() { show(cur + 1); }
    function prev() { show(cur - 1); }

    imgs.forEach(function (img, i) {
      img.addEventListener('click', function (e) { e.preventDefault(); open(i); });
    });
    ov.querySelector('.x').addEventListener('click', close);
    ov.querySelector('.p').addEventListener('click', function (e) { e.stopPropagation(); prev(); });
    ov.querySelector('.n').addEventListener('click', function (e) { e.stopPropagation(); next(); });
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    pic.addEventListener('click', function (e) { e.stopPropagation(); });

    document.addEventListener('keydown', function (e) {
      if (!ov.classList.contains('on')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    });

    ov.addEventListener('touchstart', function (e) {
      if (!e.touches.length) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; moved = false;
    }, { passive: true });
    ov.addEventListener('touchmove', function (e) { if (e.touches.length) moved = true; }, { passive: true });
    ov.addEventListener('touchend', function (e) {
      if (!moved || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
      if (dx < 0) next(); else prev();
    }, { passive: true });
  });
})();
