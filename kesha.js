/* ============================================================
   kesha.js — Кеша: живой попугай, который летает по сайту
   ------------------------------------------------------------
   Кеша кружит над сайтом и периодически прилетает туда, где
   сейчас задания: рядом с игрой или у карты плавания.
   Сам по себе он прыгает, кушает семечки, чистит перышки,
   поёт и дремлет в полёте.
   Клик по Кеше — он помогает по текущей задаче или забавляется;
   Кешу можно взять и перенести в другое место (перетаскивание).
   ============================================================ */
'use strict';
(function(){

  /* Кеша в полёте: крылья в стороны, хвост-веером, лапки поджаты.
     Крылья (kf-wing-near / kf-wing-far) машут сами — см. styles.css. */
  const KESHA_SVG =
    '<svg class="kesha-svg" viewBox="0 0 160 150" aria-hidden="true">' +
      /* хвост: три длинных пера — красное, синее и зелёное */
      '<path class="kf-tail"  d="M62 98 C 46 108 32 118 16 126"/>' +
      '<path class="kf-tail2" d="M65 101 C 55 115 45 125 31 134"/>' +
      '<path class="kf-tail3" d="M59 94 C 51 101 43 108 34 113"/>' +
      /* дальнее крыло (позади тельца) */
      '<path class="kf-wing kf-wing-far" d="M78 66 C 62 58 50 44 50 26 C 64 32 76 46 84 62 Z"/>' +
      /* тельце и светлое брюшко */
      '<ellipse class="kf-body" cx="88" cy="80" rx="27" ry="29"/>' +
      '<ellipse class="kf-belly" cx="95" cy="89" rx="14" ry="16"/>' +
      /* ближнее крыло (спереди, машет активнее) */
      '<path class="kf-wing kf-wing-near" d="M96 68 C 112 60 124 46 124 28 C 110 34 98 48 92 62 Z"/>' +
      /* голова: гребешок, белая щёчка, клюв и глаз, который поморгает */
      '<g class="kf-head">' +
        '<circle class="kf-headc" cx="96" cy="46" r="21"/>' +
        '<ellipse class="kf-face" cx="103" cy="47" rx="11.5" ry="12.5"/>' +
        '<path class="kf-crest" d="M96 26 C 102 15 112 10 119 12 C 111 18 105 24 101 29 Z"/>' +
        '<path class="kf-crest2" d="M90 27 C 92 20 97 15 103 14 C 98 19 95 24 93 28 Z"/>' +
        '<path class="kf-beak" d="M112 38 C 128 39 134 51 125 59 C 119 56 114 48 112 38 Z"/>' +
        '<path class="kf-beak2" d="M114 52 C 120 53 124 57 122 61 C 118 60 115 56 114 52 Z"/>' +
        '<g class="kf-eye-g">' +
          '<circle class="kf-eye" cx="105" cy="43" r="6"/>' +
          '<circle class="kf-pupil" cx="106.5" cy="43" r="3"/>' +
          '<circle class="kf-glint" cx="107.8" cy="41.6" r="1.2"/>' +
        '</g>' +
        '<circle class="kf-blush" cx="99" cy="54" r="3.6"/>' +
      '</g>' +
      /* лапки поджаты в полёте */
      '<path class="kf-foot" d="M80 107 l-2 9 M78 116 l-4 3 M78 116 l3 4 M94 107 l2 9 M96 116 l-3 4 M96 116 l4 3"/>' +
    '</svg>';

  /* облачко Кеша — в основном смайлики, слов совсем чуть-чуть */
  const LINES = {
    eat:     ['🌻😋🌰', '🌾😋✨', '🥜😋🙌'],
    preen:   ['✨🪶😌', '🪶✨🦜', '😌🪶💛'],
    sing:    ['🎵😌🎶', '🎶✨🎤', '😌🎵💛'],
    hop:     ['🦘😆✨', '⬆️😄🎉', '🪶😆⬆️'],
    rest:    ['💤😴☁️', '😴💤🌙', '☁️💤✨'],
    carried: ['😵🌀🪶', '😳🌀', '😆🌀'],
    dropped: ['😄🎉🪶', '🙌😄', '⛅😄✨'],
    tricks:  ['🦜✨😊', '👋😊', '😎🪶🎵', '🦜🪶💃']
  };

  let el, flipEl, fxEl, bubbleEl;
  let posX=-300, posY=-300;
  let started=false, dragging=false, hoverPause=false;
  let loopTimer=null, bubbleTimer=null, actTimer=null;
  let flyAnim=null, flyCancelled=false;
  const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function rand(a,b){ return a + Math.random()*(b-a); }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function clamp(v,a,b){ return Math.min(b, Math.max(a,v)); }
  function kidName(){
    try{ return (typeof state!=='undefined' && state && state.name) ? state.name : 'Кира'; }
    catch(e){ return 'Кира'; }
  }

  function bounds(){
    return { minX:76, maxX:Math.max(76,(window.innerWidth||1000)-76),
             minY:92, maxY:Math.max(92,(window.innerHeight||800)-96) };
  }
  function clampPt(px,py){ const b=bounds(); return { x:clamp(px,b.minX,b.maxX), y:clamp(py,b.minY,b.maxY) }; }

  function activeView(){
    const v=document.querySelector('.view.active');
    return v ? v.id.replace('view-','') : '';
  }
  function modalOpen(){ return !!document.querySelector('.modal:not(.hidden)'); }

  /* куда прилететь: рядом с заданиями, если они на экране, иначе — свободное место */
  function anchorPoint(){
    const view=activeView();
    if(view==='game'){
      const st=document.getElementById('stage');
      const r=st && st.getBoundingClientRect();
      if(r && r.width>60 && r.height>60 && r.bottom>0 && r.top<window.innerHeight)
        return clampPt(r.right-56, r.top+14);
    }
    if(view==='journey'){
      const strip=document.getElementById('parrot-strip');
      const r=strip && strip.getBoundingClientRect();
      if(r && r.width>60 && r.bottom>0 && r.top<window.innerHeight)
        return clampPt(Math.min(r.right-56, window.innerWidth-96), Math.max(r.top-52, 96));
      const map=document.getElementById('jmap');
      const rm=map && map.getBoundingClientRect();
      if(rm && rm.width>60 && rm.bottom>0 && rm.top<window.innerHeight)
        return clampPt(rm.right-60, rm.top+40);
    }
    const b=bounds();
    return clampPt(rand(b.minX+50, b.maxX-50), rand(b.minY+24, b.maxY-24));
  }

  function setFlip(right){
    if(flipEl) flipEl.style.transform = right ? 'scaleX(1)' : 'scaleX(-1)';
  }
  function place(px,py){
    const p=clampPt(px,py); posX=p.x; posY=p.y;
    if(el){ el.style.transition='none'; el.style.transform='translate('+posX+'px,'+posY+'px)'; }
  }

  /* ---------- полёт: мягкая дуга от точки к точке ---------- */
  function flyTo(tx,ty){
    return new Promise(function(res){
      if(!el){ res(); return; }
      const p=clampPt(tx,ty);
      const dist=Math.hypot(p.x-posX, p.y-posY);
      if(dist<8){ res(); return; }
      flyCancelled=false;
      const dur=clamp(dist/380, .8, 2.4);
      setFlip(p.x>=posX);
      el.classList.add('flying');
      el.style.setProperty('--ktilt', clamp((p.x-posX)/26, -14, 14)+'deg');
      let ok=false;
      try{
        flyAnim=el.animate([
          { transform:'translate('+posX+'px,'+posY+'px)' },
          { transform:'translate('+((posX+p.x)/2)+'px,'+(Math.min(posY,p.y)-Math.min(46,dist*.16))+'px)', offset:.5 },
          { transform:'translate('+p.x+'px,'+p.y+'px)' }
        ], { duration:dur*1000, easing:'cubic-bezier(.45,.1,.35,1)' });
        ok=true;
      }catch(e){ flyAnim=null; }
      if(ok){
        flyAnim.onfinish=function(){ finishFly(p,res); };
        flyAnim.oncancel=function(){ finishFly(p,res); };
      }else{
        el.style.transition='transform '+dur+'s cubic-bezier(.45,.1,.35,1)';
        el.style.transform='translate('+p.x+'px,'+p.y+'px)';
        setTimeout(function(){ finishFly(p,res); }, dur*1000+80);
      }
    });
  }
  function finishFly(p,res){
    if(el) el.classList.remove('flying');
    flyAnim=null;
    if(!flyCancelled){
      posX=p.x; posY=p.y;
      if(el) el.style.transform='translate('+posX+'px,'+posY+'px)';
      spawnFx('puff',3);
    }
    flyCancelled=false;
    res();
  }

  /* ---------- занятия: прыжок, еда, чистка перьев, песня, дремота ---------- */
  const ACT_MS={ hop:1300, eat:2300, preen:2600, sing:2500, rest:3000 };
  function doActivity(kind, quiet){
    if(!el) return;
    clearTimeout(actTimer);
    el.classList.remove('k-hop','k-eat','k-preen','k-sing','k-rest','k-react');
    void el.offsetWidth;
    if(kind!=='hop') el.classList.add('k-'+kind);
    if(kind==='eat'){ spawnFx('seed',3); if(!quiet) say(pick(LINES.eat)); }
    else if(kind==='preen'){ spawnFx('spark',3); if(!quiet) say(pick(LINES.preen)); }
    else if(kind==='sing'){ spawnFx('note',4); singTune(); if(!quiet) say(pick(LINES.sing)); }
    else if(kind==='hop'){ spawnFx('spark',1); if(!quiet) say(pick(LINES.hop)); }
    else if(kind==='rest'){ spawnFx('zzz',2); if(!quiet) say(pick(LINES.rest)); }
    if(kind!=='hop'){
      const k=kind;
      actTimer=setTimeout(function(){ if(el) el.classList.remove('k-'+k); }, ACT_MS[k]||1500);
    }
  }
  function hopJump(){
    if(!el) return;
    try{
      el.animate([
        { transform:'translate('+posX+'px,'+posY+'px)' },
        { transform:'translate('+posX+'px,'+(posY-18)+'px)', offset:.45 },
        { transform:'translate('+posX+'px,'+posY+'px)' }
      ], { duration:520, easing:'ease-out' });
    }catch(e){}
    doActivity('hop');
  }

  function singTune(){
    try{
      if(typeof tone!=='function') return;
      if(typeof state!=='undefined' && state && state.sound===false) return;
      tone(880,.12,'sine',.07,0); tone(1046,.12,'sine',.07,.13); tone(1318,.18,'sine',.07,.27);
    }catch(e){}
  }
  function squawk(){ try{ if(typeof parrotSquawk==='function') parrotSquawk(); }catch(e){} }

  /* ---------- эффекты: семечки, нотки, искорки, сон, облачко ---------- */
  function spawnFx(kind,n){
    if(!fxEl) return;
    for(let i=0;i<n;i++){
      const s=document.createElement('span');
      if(kind==='note'){
        s.className='kf-note'; s.textContent=pick(['♪','♫','♬','🎵']);
        s.style.left=(66+rand(-6,10))+'%'; s.style.top=(30+rand(-6,6))+'%';
        s.style.setProperty('--fx',rand(-8,26)+'px'); s.style.setProperty('--fr',rand(-24,24)+'deg');
        s.style.animationDelay=(i*.2)+'s';
      }else if(kind==='seed'){
        s.className='kf-seed'; s.textContent=pick(['🌻','🌰','🌾','🥜']);
        s.style.left=(72+rand(-10,6))+'%'; s.style.top=(52+rand(-6,8))+'%';
        s.style.animationDelay=(i*.25)+'s';
      }else if(kind==='spark'){
        s.className='kf-spark'; s.textContent='✨';
        s.style.left=(26+rand(0,44))+'%'; s.style.top=(44+rand(-10,16))+'%';
        s.style.animationDelay=(i*.16)+'s';
      }else if(kind==='zzz'){
        s.className='kf-zzz'; s.textContent='💤';
        s.style.left=(70+rand(-4,8))+'%'; s.style.top=(22+rand(-4,4))+'%';
        s.style.animationDelay=(i*.7)+'s';
      }else{
        s.className='kf-puff';
        s.style.left=(40+rand(-10,10))+'%'; s.style.top=(80+rand(-4,6))+'%';
        s.style.setProperty('--px',rand(-18,18)+'px'); s.style.setProperty('--py',rand(2,12)+'px');
      }
      fxEl.appendChild(s);
      s.addEventListener('animationend',function(){ if(s.parentNode) s.parentNode.removeChild(s); });
    }
  }

  /* ---------- словесный пузырёк Кеша ---------- */
  function say(text,ms){
    if(!bubbleEl) return;
    bubbleEl.textContent=String(text||'').replace(/\{name\}/g, kidName());
    bubbleEl.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer=setTimeout(function(){ if(bubbleEl) bubbleEl.classList.remove('show'); }, ms||3600);
  }

  /* ---------- цикл поведения ---------- */
  function step(){
    if(!started || dragging || hoverPause || modalOpen() || document.hidden) return;
    if(reduced){ const a=anchorPoint(); place(a.x,a.y); return; }
    if(Math.random()<.55){
      const a=anchorPoint();
      flyTo(a.x+rand(-44,44), a.y+rand(-28,28)).then(function(){
        if(dragging) return;
        if(Math.random()<.5) doActivity(pick(['eat','preen','sing','rest']));
      });
    }else{
      const r=Math.random();
      if(r<.3) hopJump();
      else doActivity(pick(['eat','preen','sing','rest','hop']));
    }
  }
  function scheduleLoop(){
    clearTimeout(loopTimer);
    const gap=window.KIRA_LOW_POWER?2.2:1;
    loopTimer=setTimeout(function(){ step(); scheduleLoop(); }, rand(3400,6800)*gap);
  }

  /* ---------- клик и перетаскивание ---------- */
  let downX=0, downY=0, pid=null;
  function onDown(e){
    if(!el) return;
    pid=e.pointerId; downX=e.clientX; downY=e.clientY;
    try{ e.currentTarget.setPointerCapture(pid); }catch(err){}
    e.preventDefault();
  }
  function onMove(e){
    if(pid===null || e.pointerId!==pid) return;
    const dx=e.clientX-downX, dy=e.clientY-downY;
    if(!dragging && Math.hypot(dx,dy)>9){
      dragging=true;
      if(el) el.classList.add('carried');
      if(flyAnim){ flyCancelled=true; try{ flyAnim.cancel(); }catch(err){} flyAnim=null; }
      say(pick(LINES.carried),1800);
    }
    if(dragging){ e.preventDefault(); place(e.clientX, e.clientY); }
  }
  function onUp(e){
    if(pid===null || e.pointerId!==pid) return;
    try{ e.currentTarget.releasePointerCapture(pid); }catch(err){}
    pid=null;
    if(e.pointerType && e.pointerType!=='mouse') hoverPause=false;
    if(dragging){
      dragging=false;
      if(el) el.classList.remove('carried');
      say(pick(LINES.dropped),2200);
      setTimeout(function(){
        if(!dragging && !reduced) flyTo(posX+rand(-100,100), posY-rand(10,50));
      },420);
    }else{
      interact();
    }
  }
  /* клик по Кеше: в игре и на карте — подсказка, иначе — трюк и болтовня */
  function interact(){
    squawk();
    pulseReact();
    const view=activeView();
    if(view==='game' && typeof parrotGameHelp==='function'){ parrotGameHelp(); return; }
    if(view==='journey' && typeof parrotMapHelp==='function'){ parrotMapHelp(); return; }
    doActivity(pick(['sing','eat','hop','preen']));
    let line=pick(LINES.tricks);
    try{
      if(typeof PARROT_LINES!=='undefined' && PARROT_LINES.facts && typeof parrotPick==='function' && Math.random()<.6)
        line=parrotPick(PARROT_LINES.facts);
    }catch(e){}
    say(line,4200);
  }
  function pulseReact(){
    if(!el) return;
    el.classList.remove('k-react');
    void el.offsetWidth;
    el.classList.add('k-react');
    setTimeout(function(){ if(el) el.classList.remove('k-react'); },700);
  }

  /* ---------- реакции для других частей сайта (parrot.js / app.js) ---------- */
  window.keshaReact=function(kind){
    if(!el || modalOpen()) return;
    if(kind==='cheer') hopJump();
    else if(kind==='party'){ doActivity('sing'); }
    else if(kind==='eat'){ doActivity('eat'); }
    else pulseReact();
  };
  window.keshaSay=function(text,ms){ say(text,ms); };

  /* ---------- запуск ---------- */
  function init(){
    el=document.getElementById('kesha');
    if(!el) return;
    flipEl=el.querySelector('.kesha-flip');
    fxEl=el.querySelector('.kesha-fx');
    bubbleEl=el.querySelector('.kesha-bubble');
    const art=el.querySelector('.kesha-art');
    if(art) art.innerHTML=KESHA_SVG;
    const a=anchorPoint();
    place(a.x+rand(-40,40), a.y+rand(-20,20));
    el.classList.add('in');
    started=true;
    setTimeout(function(){ say('👋🦜 {name}! 😊✨',4200); },1000);
    if(flipEl){
      flipEl.addEventListener('pointerdown',onDown);
      flipEl.addEventListener('pointermove',onMove);
      flipEl.addEventListener('pointerup',onUp);
      flipEl.addEventListener('pointercancel',onUp);
      flipEl.addEventListener('pointerenter',function(){ hoverPause=true; });
      flipEl.addEventListener('pointerleave',function(){ hoverPause=false; });
    }
    window.addEventListener('resize',function(){ place(posX,posY); });
    scheduleLoop();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
  else init();

  /* открытые команды — нужны для проверки и на будущее */
  window.kesha={
    flyTo:flyTo, activity:doActivity, hop:hopJump, say:say,
    get pos(){ return {x:posX, y:posY}; }
  };
})();