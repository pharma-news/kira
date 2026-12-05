/* ============================================================
   app-ui.js — звуки, конфетти, вкладки, главная
   вынесено из app.js, порядок подключения важен
   ============================================================ */
'use strict';
/* ------------------------------ звуки ------------------------------ */
let AC=null;
function ac(){
  if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ AC=null; } }
  if(AC && AC.state==='suspended'){ try{ AC.resume(); }catch(e){} }
  return AC;
}
function tone(f,dur,type,vol,delay){
  if(!state.sound) return;
  const c=ac(); if(!c) return;
  try{
    const o=c.createOscillator(), g=c.createGain();
    o.type=type||'sine'; o.frequency.value=f; g.gain.value=0;
    o.connect(g); g.connect(c.destination);
    const t=c.currentTime+(delay||0);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(vol||.15, t+.02);
    g.gain.exponentialRampToValueAtTime(.0001, t+dur);
    o.start(t); o.stop(t+dur+.06);
  }catch(e){}
}
function sndOk(){ tone(659,.14,'sine',.16,0); tone(880,.2,'sine',.15,.09); }
function sndBad(){ tone(233,.16,'triangle',.1,0); tone(185,.2,'triangle',.09,.13); }
function sndStar(){ tone(1046,.1,'sine',.11,0); tone(1318,.12,'sine',.09,.06); }
function sndFanfare(){ [523,659,784,1046,1318].forEach((f,i)=>tone(f,.24,'sine',.15,i*.13)); }

/* ------------------------------ конфетти ------------------------------ */
const conf=$('#confetti'), cctx=conf.getContext('2d');
let parts=[], confRAF=null;
function sizeConf(){ conf.width=window.innerWidth; conf.height=window.innerHeight; }
window.addEventListener('resize', sizeConf); sizeConf();
function reducedMotion(){ try{ return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
const CONF_COLORS=['#ff6f91','#ff9ac4','#ffd36e','#ffe066','#2fa84f','#4b8ef1','#7a54d6','#00c2a8','#f97316','#c084fc'];
const CONF_SHAPES=['rect','rect','circle','star','heart'];
function confetti(n){
  if(reducedMotion()) n=Math.min(n, 28);
  if(window.KIRA_LOW_POWER) n=Math.min(n, 40);
  const cx=window.innerWidth/2, cy=window.innerHeight*0.34;
  for(let i=0;i<n;i++){
    parts.push({ x:cx+(Math.random()-.5)*window.innerWidth*.7, y:cy+(Math.random()-.5)*80,
      vx:(Math.random()-.5)*8, vy:-7-Math.random()*8, r:5+Math.random()*8,
      c:CONF_COLORS[rnd(CONF_COLORS.length)], shape:CONF_SHAPES[rnd(CONF_SHAPES.length)],
      a:Math.random()*Math.PI, spin:(Math.random()-.5)*.35, life:80+Math.random()*60 });
  }
  if(!confRAF) tickConf();
}
function drawPart(p){
  const r=p.r;
  cctx.save(); cctx.translate(p.x,p.y); cctx.rotate(p.a); cctx.fillStyle=p.c;
  if(p.shape==='circle'){ cctx.beginPath(); cctx.arc(0,0,r*.55,0,Math.PI*2); cctx.fill(); }
  else if(p.shape==='star'){
    cctx.beginPath();
    for(let i=0;i<10;i++){ const rad=(i%2)?r*.42:r*.95, a=i*Math.PI/5; cctx.lineTo(Math.cos(a)*rad, Math.sin(a)*rad); }
    cctx.closePath(); cctx.fill();
  } else if(p.shape==='heart'){
    const s=r*.7;
    cctx.beginPath(); cctx.moveTo(0,s*.8);
    cctx.bezierCurveTo(-s*1.2,-s*.2,-s*.5,-s*1.1,0,-s*.4);
    cctx.bezierCurveTo(s*.5,-s*1.1,s*1.2,-s*.2,0,s*.8);
    cctx.fill();
  } else cctx.fillRect(-r/2,-r/2,r,r*.62);
  cctx.restore();
}
function tickConf(){
  confRAF=requestAnimationFrame(tickConf);
  cctx.clearRect(0,0,conf.width,conf.height);
  parts.forEach(p=>{ p.vy+=.2; p.vx*=.995; p.x+=p.vx; p.y+=p.vy; p.a+=p.spin; p.life--; });
  parts=parts.filter(p=>p.life>0 && p.y<conf.height+60);
  parts.forEach(drawPart);
  if(!parts.length){ cancelAnimationFrame(confRAF); confRAF=null; cctx.clearRect(0,0,conf.width,conf.height); }
}

/* ------------------------------ вкладки ------------------------------ */
function showView(v){
  $$('.view').forEach(s=>s.classList.toggle('active', s.id==='view-'+v));
  $$('.tab').forEach(t=>t.classList.toggle('active', t.dataset.view===v));
  try{ window.scrollTo({top:0,behavior:'smooth'}); }catch(e){ window.scrollTo(0,0); }
}
$$('.tab').forEach(t=>t.addEventListener('click',()=>{
  ac();
  if(t.dataset.view==='diary') renderDiary();
  if(t.dataset.view==='adults') renderAdults();
  if(t.dataset.view==='journey'){ journeyMode='map'; renderJourney(); }
  if(t.dataset.view==='hub') renderHub();
  showView(t.dataset.view);
}));

/* ------------------------------ главная ------------------------------ */
function allGames(){ const out=[]; SUBJECTS.forEach(s=>s.games.forEach(g=>out.push({s:s,g:g}))); return out; }
function subjectOf(id){ return SUBJECTS.filter(s=>s.games.some(g=>g.id===id))[0]; }
function gameOf(id){ let r=null; SUBJECTS.forEach(s=>s.games.forEach(g=>{ if(g.id===id) r=g; })); return r; }

/* фильтр тем в хабe: all | pet (только по Петерсон) | plain (обычные) */
let hubFilter='all', hubTopic='all';
/* разделы игр по умолчанию свёрнуты: на главной видны только темы с прогрессом */
const expandedSubs={};
function subCollapsed(id){ return !expandedSubs[id]; }

/* Как игра устроена — короткая подпись на карточке, чтобы ребёнок
   сразу понял, что надо делать: выбрать, разложить, собрать, обвести. */
function kindHint(kind){
  return ({choice:'🅰️ выбери вариант', sort:'🧺 разложи по корзинкам', tiles:'🔠 собери из кубиков',
           trace:'✍️ обведи и напиши', pairs:'🃏 найди пары', action:'🤸 зарядка'})[kind] || '🅰️ выбери вариант';
}
/* Описание для детской карточки: ссылки на тетради уже в строке 📚 */
function kidDesc(g){
  const raw=(g.desc||'').trim();
  const parts=raw.split('.').map(s=>s.trim()).filter(Boolean);
  const clean=parts.filter(p=>!/занятие|занятий|занят|страниц|с\. ?\d|по мотивам|продолжение|петерсон|ФОП/i.test(p));
  let text=clean.join('. ') || raw;
  if(!text) text=raw;
  if(text.length>116) text=text.slice(0,116).replace(/[^ ]*$/,'').trim()+'…';
  return text.endsWith('.')?text:text+'.';
}

function renderHub(){
  $('#kid-name-top').textContent=state.name;
  $('#kid-name-hero').textContent=state.name;
  const fives=state.grades.filter(g=>g.grade===5).length;
  const shinies=(state.stickers||[]).filter(s=>s.tier==='rare').length;
  const legends=(state.stickers||[]).filter(s=>s.tier==='legend').length;
  const toChest=Math.max(0, 3-(state.chestN||0));
  $('#hero-level').innerHTML =
    '<span class="badge">🎯 '+state.diff+'</span>'+
    '<span class="badge">🔥 '+ (state.streak||0)+' дн.</span>'+
    '<span class="badge">Пятёрок: <b>'+fives+'</b></span>'+
    '<span class="badge">⭐ <b>'+state.stars+'</b></span>'+
    '<span class="badge">💗 <b>'+(state.hearts||0)+'</b></span>'+
    '<span class="badge">🏅 <b>'+state.stickers.length+'</b> (✨ '+shinies+', 👑 '+legends+')</span>'+
    '<span class="badge">🏆 <b>'+(state.medals||[]).length+'</b></span>'+
    (islandList().length?('<span class="badge">🏝 <b>'+openedCount()+' из '+islandList().length+'</b></span>'):'')+
    '<span class="badge">'+(toChest>0?('Сундучок 🎁: ещё <b>'+toChest+'</b> пятёрк'+(toChest===1?'а':(toChest<5?'и':''))):'Сундучок 🎁 готов!')+'</span>';
  medalShelf($('#hero-medals'), true);

  paintLevel();
  renderQuick();
  const dailyId=(state.daily && state.daily.date===todayKey() && !state.daily.done)?state.daily.game:'';
  const box=$('#subjects'); box.innerHTML='';
  /* фильтр по автору: обычные игры и игры по методике Петерсон */
  const bar=document.createElement('div'); bar.className='hub-filter';
  const F=[['all','💗 Все игры'],['pet','👣 Только по Петерсон'],['plain','Без Петерсон']];
  const petTotal=allGames().filter(x=>x.g.pet).length;
  const anyOpen=SUBJECTS.some(s=>expandedSubs[s.id]);
  bar.innerHTML='<span class="hf-label">Игр по методике Л. Г. Петерсон: <b>'+petTotal+'</b> — помечены значком 👣</span>'+
    F.map(f=>'<button type="button" class="hf'+(hubFilter===f[0]?' on':'')+'" data-f="'+f[0]+'">'+f[1]+'</button>').join('')+
    '<button type="button" class="hf" id="btn-sub-toggle">'+(anyOpen?'⊂ Свернуть все темы':'▾ Развернуть все темы')+'</button>';
  box.appendChild(bar);
  bar.addEventListener('click',e=>{
    const b=e.target.closest('.hf'); if(!b) return;
    if(b.id==='btn-sub-toggle'){
      const open=SUBJECTS.some(s=>expandedSubs[s.id]);
      SUBJECTS.forEach(s=>{ if(open) delete expandedSubs[s.id]; else expandedSubs[s.id]=true; });
      renderHub(); return;
    }
    hubFilter=b.dataset.f; renderHub();
  });
  const tbar=document.createElement('div'); tbar.className='hub-topics';
  tbar.innerHTML='<button type="button" class="ht'+(hubTopic==='all'?' on':'')+'" data-t="all">🌈 Все темы</button>'+
    SUBJECTS.map(s=>'<button type="button" class="ht'+(hubTopic===s.id?' on':'')+'" data-t="'+s.id+'">'+s.emoji+' '+s.title+'</button>').join('');
  box.appendChild(tbar);
  tbar.addEventListener('click',e=>{ const b=e.target.closest('.ht'); if(!b) return;
    hubTopic=b.dataset.t;
    if(hubTopic!=='all') expandedSubs[hubTopic]=true;   /* выбрала тему — игры сразу видны */
    renderHub(); });
  SUBJECTS.forEach(sub=>{
    if(hubTopic!=='all' && sub.id!==hubTopic) return;
    const shown=sub.games.filter(g=>hubFilter==='all'?true:(hubFilter==='pet'?!!g.pet:!g.pet));
    if(!shown.length) return;
    const petN=sub.games.filter(g=>g.pet).length;
    const played=sub.games.filter(g=>state.best[g.id]).length;
    const pct=Math.round(played/sub.games.length*100);
    const sec=document.createElement('section');
    const isCol=subCollapsed(sub.id);
    sec.className='subject'+(isCol?' collapsed':''); sec.style.setProperty('--c',sub.color);
    const h=document.createElement('h2');
    h.innerHTML='<span class="s-emoji">'+sub.emoji+'</span><span class="s-title">'+sub.title+'</span>'+
      '<span class="s-count">'+sub.games.length+' игр'+(petN?' · 👣 '+petN:'')+'</span>'+
      '<span class="s-progress"><span class="s-bar" style="width:'+Math.max(4,pct)+'%"></span>'+
      '<span class="s-bar-txt">'+played+' / '+sub.games.length+'</span></span>'+
      '<span class="s-toggle" title="Свернуть или развернуть">▾</span>';
    h.addEventListener('click',()=>{
      if(expandedSubs[sub.id]) delete expandedSubs[sub.id]; else expandedSubs[sub.id]=true;
      sec.classList.toggle('collapsed', !expandedSubs[sub.id]);
    });
    const hint=document.createElement('p'); hint.className='s-hint';
    hint.textContent=isCol ? ('Нажми на тему, чтобы увидеть игры: '+shown.slice(0,3).map(g=>g.emoji+' '+g.title).join(', ')+(shown.length>3?(' и ещё '+(shown.length-3)):'')) : '';
    const d=document.createElement('p'); d.className='subject-desc'; d.textContent=sub.desc;
    const grid=document.createElement('div'); grid.className='games';
    shown.forEach(g=>{
      const b=state.best[g.id];
      const card=document.createElement('button');
      card.className='game-card'+(g.id===dailyId?' daily-hot':'')+(g.pet?' pet-card':''); card.type='button';
      if(g.book) card.title='📚 '+g.book;
      card.innerHTML=
        '<span class="g-emoji">'+g.emoji+'</span>'+
        (g.pet?'<span class="g-pet">👣 Петерсон</span>':'')+
        '<span class="g-title">'+g.title+'</span>'+
        '<span class="g-desc">'+kidDesc(g)+'</span>'+
        '<span class="g-foot">'+
          '<span class="g-kind">'+kindHint(g.kind)+'</span>'+
          '<span class="mini-grade '+(b?('g'+b.grade):'none')+'">'+(b?b.grade:'?')+'</span>'+
        '</span>';
      card.addEventListener('click',()=>{ ac(); startGame(sub,g); });
      grid.appendChild(card);
    });
    sec.appendChild(h); sec.appendChild(hint); sec.appendChild(d); sec.appendChild(grid);
    box.appendChild(sec);
  });
}

