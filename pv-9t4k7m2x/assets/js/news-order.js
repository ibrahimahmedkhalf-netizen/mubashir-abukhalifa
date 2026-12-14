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
  var D4_SAMPLE={'accessories':1,'ads':1,'agri':1,'build':1,'buysell':1,'cars':1,'cleaning':1,'crafts':1,'designers':1,'elec':1,'engineers':1,'fashion':1,'food':1,'gov':1,'hair':1,'health':1,'industry':1,'labs':1,'lawyers':1,'makeup':1,'market':1,'mobiles':1,'other':1,'perfume':1,'personal':1,'pharmacy':1,'propertyads':1,'realestate':1,'reciters':1,'salon':1,'shipping':1,'shops':1,'skincare':1,'sport':1,'textiles':1,'tourism':1,'transport':1,'unions':1};
  function tilePhotos(){
    /* أيقونات Microsoft Fluent Emoji 3D لكل قسم ليه أيقونة مناسبة — والباقي بالاسم والعدد بس */
    var tiles=document.querySelectorAll('.cat-tile[data-cat]');
    for(var i=0;i<tiles.length;i++){
      (function(t){
        var id=t.getAttribute('data-cat'); if(!id) return;
        if(t.dataset.d4ico) return;
        t.dataset.d4ico='1';
        var imgs=t.querySelectorAll('img'); for(var k=0;k<imgs.length;k++) imgs[k].style.display='none';
        if(!D4_SAMPLE[id]){ var b0=t.querySelectorAll('.ph'); for(var q=0;q<b0.length;q++) if(b0[q].parentNode) b0[q].parentNode.removeChild(b0[q]); t.classList.remove('has-ph'); return; }
        var box=t.querySelector('.ph');
        if(!box){ box=document.createElement('span'); box.className='ph d4-ico-box'; t.insertBefore(box,t.firstChild); }
        var img=box.querySelector('img');
        if(!img){ img=document.createElement('img'); img.alt=''; img.decoding='async'; box.appendChild(img); }
        img.className='d4-ico'; img.loading='eager';
        img.onerror=function(){ img.style.display='none'; };
        img.src=new URL('assets/img/cat-emoji/'+id+'.png', location.href).href;
        t.classList.add('has-ico');
      })(tiles[i]);
    }
  }

  var tries2=0;
  function loop2(){ tilePhotos(); if(++tries2<25 && document.querySelectorAll('.cat-tile[data-cat] img[data-d4photo]').length===0) setTimeout(loop2,600); }

  if(document.readyState!=='loading') setTimeout(function(){apply();loop2();},600); else document.addEventListener('DOMContentLoaded',function(){setTimeout(function(){apply();loop2();},600);});
  window.addEventListener('load',function(){setTimeout(function(){apply();loop2();},800);});
})();
