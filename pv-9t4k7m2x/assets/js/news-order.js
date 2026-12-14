/* news-order.js — ترتيب بلوكات الرئيسية في المعاينة (order بس، مفيش أي محتوى بيتغير أو بيتشال) */
(function(){
  'use strict';
  function apply(){
    var home=document.getElementById('tab-home'); if(!home) return;
    if(home.dataset.d4order) return;
    home.dataset.d4order='1';
    home.style.display='flex'; home.style.flexDirection='column';
    var kids=[].slice.call(home.children);
    kids.forEach(function(k){ k.style.order=50; });
    function set(sel,ord){ var e=home.querySelector(sel); if(e) e.style.order=ord; }
    set('.wx-card',1); set('.usd-card',2);
    set('.news-hero',7); set('.ads-marquee',8); set('.home-ads',9);
    set('.gal-link',10); set('.tl-link',11); set('.vid-card',12); set('.pt-card',13);
    set('.slideshow',14); set('.fbcard',15); set('.promo-slot',20); set('.promo-week',16);
    kids.forEach(function(k){
      if(!k.classList) return;
      if(k.classList.contains('h2-wrap')) k.style.order = k.querySelector('.h2-areas')?3:5;
      if(k.classList.contains('card') && k.textContent.indexOf('كل الأقسام')>=0) k.style.order=6;
    });
  }

  /* صور كروت الأقسام: نفس صور المنصة اللايف (assets/img/cat-photo/<id>.webp) ولو مش موجودة يفضل أيقونة القسم */
  function tilePhotos(){
    var tiles=document.querySelectorAll('.cat-tile[data-cat]');
    for(var i=0;i<tiles.length;i++){
      (function(t){
        var id=t.getAttribute('data-cat'); if(!id) return;
        if(t.dataset.d4photo) return;
        t.dataset.d4photo='1';
        var probe=new Image();
        probe.onerror=function(){ var ic=t.querySelector('img'); if(ic) ic.style.display='none'; };
        probe.onload=function(){
          var ph=t.querySelector('.ph');
          if(!ph){
            ph=document.createElement('span'); ph.className='ph';
            var im=document.createElement('img'); im.alt=''; im.loading='lazy'; im.decoding='async';
            ph.appendChild(im);
            t.insertBefore(ph, t.firstChild);
          }
          var img=ph.querySelector('img');
          if(img) img.src='assets/img/cat-photo/'+id+'.webp';
          t.classList.add('has-ph');
        };
        probe.src='assets/img/cat-photo/'+id+'.webp';
      })(tiles[i]);
    }
  }

  var tries2=0;
  function loop2(){ tilePhotos(); if(++tries2<25 && document.querySelectorAll('.cat-tile[data-cat] img[data-d4photo]').length===0) setTimeout(loop2,600); }

  if(document.readyState!=='loading') setTimeout(function(){apply();loop2();},600); else document.addEventListener('DOMContentLoaded',function(){setTimeout(function(){apply();loop2();},600);});
  window.addEventListener('load',function(){setTimeout(function(){apply();loop2();},800);});
})();
