/* ============================================================
   app-journey.js — путешествие по архипелагу
   вынесено из app.js, порядок подключения важен
   ============================================================ */
'use strict';
/* ------------------------------ путешествие по архипелагу ------------------------------ */
/* Островок = подборка из 5 разных заданий (из разных тем, чтобы плавание было разным).
   Все 5 заданий островка имеют оценку в дневнике — островок открыт, парусник плывёт дальше.
   Открытые островки можно проходить ещё раз; закрытые — только после предыдущего.
   Данные островков лежат в islands.js. */
function islandList(){ return (typeof ISLANDS!=='undefined' && ISLANDS) ? ISLANDS : []; }
function islandIndex(isl){ const l=islandList(); for(let i=0;i<l.length;i++){ if(l[i]===isl||l[i].id===(isl&&isl.id)) return i; } return -1; }
function islandOf(gameId){ return islandList().filter(isl=>isl.tasks.indexOf(gameId)>=0)[0]||null; }
function islandTaskList(isl){
  return isl.tasks.map(id=>{ const g=gameOf(id); return g ? {id:id, g:g, sub:subjectOf(id)} : null; }).filter(Boolean);
}
function islandDone(isl){ const b=state.best||{}; return isl.tasks.filter(id=>!!b[id]).length; }
function isOpenedIsland(isl){ return islandDone(isl)>=isl.tasks.length; }
function openedCount(){ return islandList().filter(isOpenedIsland).length; }
/* то же самое для произвольного сохранения — нужно медалям */
function isOpenedFor(s, isl){ const b=(s&&s.best)||{}; return isl.tasks.every(id=>!!b[id]); }
function openedCountFor(s){ return islandList().filter(isl=>isOpenedFor(s,isl)).length; }
function isUnlockedIdx(i){ return i<=0 || isOpenedIsland(islandList()[i-1]); }
function nextIsland(){ const l=islandList(); for(let i=0;i<l.length;i++){ if(!isOpenedIsland(l[i])) return {isl:l[i], idx:i}; } return null; }
function nextTaskOfIsland(isl){ return islandTaskList(isl).filter(t=>!((state.best||{})[t.id]))[0]||null; }
function focusIslandIdx(){
  const l=islandList(); if(!l.length) return -1;
  const f=(state.journey&&state.journey.focus)||'';
  if(f){ for(let i=0;i<l.length;i++){ if(l[i].id===f && isUnlockedIdx(i)) return i; } }
  const n=nextIsland(); return n ? n.idx : l.length-1;
}
function setFocusIsland(id){ state.journey=state.journey||{focus:'',awarded:[]}; state.journey.focus=id; save(); }
function journeyTasksTotal(){ return islandList().reduce((a,isl)=>a+isl.tasks.length,0); }
function journeyTasksDone(){ return islandList().reduce((a,isl)=>a+islandDone(isl),0); }
function pluralIsle(n){ return (n%10===1 && n%100!==11) ? 'островок' : ((n%10>=2&&n%10<=4 && !(n%100>=12&&n%100<=14)) ? 'островка' : 'островков'); }

/* приз за открытый островок (он же даёт наклейку каждые три островка) */
function awardIsland(idx, isl){
  const rw = (typeof islandPrize==='function') ? islandPrize(idx, isl)
             : Object.assign({stars:6,hearts:2,xp:12}, isl.reward||{});
  state.stars=(state.stars||0)+(rw.stars||0);
  state.hearts=(state.hearts||0)+(rw.hearts||0);
  if(rw.sticker){
    state.stickers=state.stickers||[];
    const pool=(typeof JOURNEY_STICKERS!=='undefined'&&JOURNEY_STICKERS.length)?JOURNEY_STICKERS:STICKERS;
    state.stickers.push({ e:pick(pool), tier:rw.sticker });
  }
  addXp(rw.xp||12);
  save();
  return rw;
}

/* вызывается после каждого сыгранного круга: открылся ли островок? */
function journeyAfterRound(R){
  const l=islandList(); if(!l.length || !R || !R.game) return null;
  const isl = (R.island ? l.filter(x=>x.id===R.island)[0] : null) || islandOf(R.game.id);
  if(!isl) return null;
  const idx=islandIndex(isl), done=islandDone(isl), total=isl.tasks.length;
  const openedNow = done>=total;
  state.journey=state.journey||{focus:'',awarded:[]};
  let awarded=false, rw=null;
  if(openedNow && state.journey.awarded.indexOf(isl.id)<0){
    state.journey.awarded.push(isl.id);
    rw=awardIsland(idx, isl);
    awarded=true;
  }
  return {isl:isl, idx:idx, done:done, total:total, openedNow:openedNow, awarded:awarded, prize:rw,
          next:nextTaskOfIsland(isl), nextIsl:(l[idx+1]||null)};
}

/* пятишаговый «камешковый» путь по островку */
function islandDots(done, total){
  let out='';
  for(let i=0;i<total;i++) out+='<span class="jd'+(i<done?' on':'')+'">'+(i<done?'⚓':'·')+'</span>';
  return '<span class="jdots">'+out+'</span>';
}

/* последний круг, сыгранный «по маршруту» — нужен кнопке в модалке оценки */
let lastJourney=null;
function celebrateIsland(isl){
  confetti(190); sndFanfare(); sparkleBurst(16); setMood('🥳');
  toast('Островок «'+isl.name+'» открыт!', isl.emoji, 'chest');
  speakLater(fmt('Новый островок открыт! Плывём дальше, {name}!'));
  if(typeof parrotIslandOpen==='function') parrotIslandOpen(isl);
}

/* ============================================================
   КАРТИНКИ ОСТРОВКОВ: у каждого островка свой силуэт, чтобы
   архипелаг был разным. Общий низ — пена, отражение и песчаный
   холмик; сверху каждой картинке — её особая деталь.
   ============================================================ */
const ISLE_BASE =
  '<ellipse class="isle-foam" cx="80" cy="96" rx="66" ry="13"/>'+
  '<ellipse class="isle-refl" cx="80" cy="100" rx="50" ry="7"/>'+
  '<path class="isle-sand" d="M20 98 C 36 62 62 52 80 52 C 98 52 124 62 140 98 Z"/>'+
  '<path class="isle-sandhi" d="M48 70 C 62 60 72 58 80 58 C 88 58 98 60 112 70 C 96 75 64 75 48 70 Z"/>';

const ISLE_ARTS = {
  /* одна пальма — классический островок-привет */
  palm: ISLE_BASE+
    '<path class="isle-trunk" d="M80 58 C 84 46 90 38 98 32"/>'+
    '<path class="isle-leaf" d="M98 32 C 88 29 80 26 72 21 M98 32 C 105 25 113 22 121 20 M98 32 C 96 23 94 16 90 11 M98 32 C 107 34 113 39 118 44"/>'+
    '<circle cx="94" cy="35" r="2.6" fill="#8b6a45"/>'+
    '<path class="isle-grass" d="M42 92 l4 -9 M48 92 l3 -8 M118 92 l-4 -9"/>',
  /* две пальмы разной высоты и kokosy */
  palms: ISLE_BASE+
    '<path class="isle-trunk" d="M56 62 C 54 52 50 45 44 39"/>'+
    '<path class="isle-leaf" d="M44 39 C 36 35 30 33 22 32 M44 39 C 50 31 56 27 63 25 M44 39 C 42 31 42 25 40 19"/>'+
    '<circle cx="47" cy="42" r="2.4" fill="#8b6a45"/><circle cx="41" cy="42" r="2.4" fill="#8b6a45"/>'+
    '<path class="isle-trunk" d="M106 58 C 110 46 114 38 122 30"/>'+
    '<path class="isle-leaf" d="M122 30 C 114 26 108 24 100 23 M122 30 C 128 22 136 19 143 18 M122 30 C 120 22 119 15 116 10"/>'+
    '<path class="isle-grass" d="M42 92 l4 -9 M118 92 l-4 -9 M78 94 l3 -8"/>',
  /* бухта: яхточка с цветным парусом и флажком */
  bay: ISLE_BASE+
    '<path class="a-hull" d="M52 80 L 108 80 C 103 91 92 96 80 96 C 68 96 57 91 52 80 Z"/>'+
    '<path class="a-mast" d="M80 80 V 28"/>'+
    '<path class="a-sail" d="M82 30 C 97 39 103 54 103 74 L 82 74 Z"/>'+
    '<path class="a-sail-accent" d="M78 33 C 64 42 58 57 58 74 L 78 74 Z"/>'+
    '<path class="a-flag" d="M80 28 L 92 31 L 80 35 Z"/>',
  /* ракушечный мыс: ракушки, звезда и жемчужина */
  shells: ISLE_BASE+
    '<path class="a-shell1" d="M46 78 A 15 15 0 0 1 76 78 Z"/>'+
    '<path class="a-shellline" d="M61 78 V 64 M53 78 L 49 68 M69 78 L 73 68"/>'+
    '<circle class="a-shell2" cx="103" cy="72" r="10"/>'+
    '<path class="a-shellline" d="M103 72 m 0 -5.5 a 5.5 5.5 0 1 1 -5.5 5.5 a 3.6 3.6 0 1 0 3.6 -3.6"/>'+
    '<path class="a-shell3" d="M82 88 L 89 74 L 96 88 Z"/>'+
    '<path class="a-star" d="M118 80 l2.3 4.6 5.1 .7 -3.7 3.6 .9 5.1 -4.6 -2.4 -4.6 2.4 .9 -5.1 -3.7 -3.6 5.1 -.7 Z"/>',
  /* компас на постаменте */
  compass: ISLE_BASE+
    '<path class="a-ped" d="M80 70 V 86 M66 90 H 94"/>'+
    '<circle class="a-ring" cx="80" cy="50" r="20"/>'+
    '<circle cx="80" cy="50" r="14" fill="none" stroke="#d9b96a" stroke-width="1.6"/>'+
    '<path d="M80 38 L 84.5 50 L 75.5 50 Z" fill="#e0475f"/>'+
    '<path d="M80 62 L 84.5 50 L 75.5 50 Z" fill="#9aa7b8"/>'+
    '<circle cx="80" cy="50" r="2.2" fill="#b98a3c"/>'+
    '<path class="a-shellline" d="M80 31.5 v3 M80 65.5 v3 M61.5 50 h3 M95.5 50 h3"/>',
  /* попугай на жёрдочке */
  parrots: ISLE_BASE+
    '<path class="isle-trunk" d="M48 86 C 68 82 92 80 114 80"/>'+
    '<path d="M74 78 C 66 86 60 92 52 96" fill="none" stroke="#3f87e0" stroke-width="4.5" stroke-linecap="round"/>'+
    '<ellipse cx="84" cy="62" rx="13" ry="15" fill="#2fa84f"/>'+
    '<path d="M78 54 C 70 60 70 72 78 77 C 87 72 87 58 78 54 Z" fill="#1f7a38"/>'+
    '<circle cx="95" cy="46" r="10" fill="#e0475f"/>'+
    '<path d="M104 44 C 110 45 111 51 106 53 C 104 51 103 48 104 44 Z" fill="#3a3346"/>'+
    '<path d="M92 37 C 94 32 98 29 102 29 C 99 32 97 35 95 38 Z" fill="#f4c462"/>'+
    '<circle cx="98" cy="44" r="2.7" fill="#fff"/><circle cx="98.8" cy="44" r="1.3" fill="#2a2233"/>'+
    '<path d="M80 76 l2 6 M88 76 l-1 6" stroke="#8b6a45" stroke-width="2.6" stroke-linecap="round"/>',
  /* извилистая дорожка и указатель */
  roads: ISLE_BASE+
    '<path class="a-road" d="M34 92 C 58 80 46 68 72 63 C 95 59 92 76 118 68"/>'+
    '<path class="a-roaddash" d="M34 92 C 58 80 46 68 72 63 C 95 59 92 76 118 68"/>'+
    '<path class="a-mast" d="M112 64 V 42"/>'+
    '<rect class="a-sign" x="102" y="34" width="24" height="11" rx="2.5"/>'+
    '<path class="a-shellline" d="M106 39.5 h12 M114 37 l4 2.5 -4 2.5"/>'+
    '<circle cx="48" cy="60" r="5" fill="#6fa06a"/><circle cx="55" cy="63" r="4" fill="#8fb98c"/>',
  /* пирог на скатерти с паром */
  pie: ISLE_BASE+
    '<path class="a-blanket" d="M42 88 H 118 L 110 98 H 50 Z"/>'+
    '<ellipse cx="80" cy="80" rx="27" ry="8" fill="#ffffff" stroke="#d8c8b0" stroke-width="2"/>'+
    '<path class="a-pie" d="M57 80 C 57 62 103 62 103 80 Z"/>'+
    '<path class="a-shellline" d="M66 69 L 71 79 M76 65 L 79 79 M90 65 L 87 79 M98 70 L 93 79"/>'+
    '<path class="a-steam" d="M71 56 C 67 50 75 46 71 40 M89 56 C 85 50 93 46 89 40"/>',
  /* сундук с золотом */
  treasure: ISLE_BASE+
    '<path class="a-chestlid" d="M56 68 C 56 52 104 52 104 68 Z"/>'+
    '<rect class="a-chest" x="56" y="68" width="48" height="25" rx="4"/>'+
    '<rect class="a-goldband" x="76" y="68" width="8" height="25"/>'+
    '<circle class="a-goldband" cx="80" cy="76" r="3.4"/>'+
    '<circle class="a-coin" cx="66" cy="64" r="4"/><circle class="a-coin" cx="74" cy="61" r="4"/>'+
    '<circle class="a-coin" cx="88" cy="61" r="4"/><circle class="a-coin" cx="96" cy="64" r="4"/>'+
    '<path class="a-glint" d="M60 52 v6 M57 55 h6 M104 48 v5 M101.5 50.5 h5"/>',
  /* весёлый автобусик */
  bus: ISLE_BASE+
    '<rect class="a-bus" x="46" y="54" width="68" height="30" rx="8"/>'+
    '<rect class="a-busroof" x="46" y="54" width="68" height="9" rx="4.5"/>'+
    '<rect class="a-window" x="52" y="65" width="12" height="10" rx="2"/>'+
    '<rect class="a-window" x="68" y="65" width="12" height="10" rx="2"/>'+
    '<rect class="a-window" x="84" y="65" width="12" height="10" rx="2"/>'+
    '<rect class="a-window" x="100" y="65" width="10" height="16" rx="2"/>'+
    '<circle cx="62" cy="86" r="6.5" fill="#3a3346"/><circle cx="62" cy="86" r="2.6" fill="#c9c9d4"/>'+
    '<circle cx="100" cy="86" r="6.5" fill="#3a3346"/><circle cx="100" cy="86" r="2.6" fill="#c9c9d4"/>',
  /* старый корабль на якоре */
  ship: ISLE_BASE+
    '<path class="a-hull" d="M44 82 L 116 82 C 109 94 95 99 80 99 C 65 99 51 94 44 82 Z"/>'+
    '<path class="a-mast" d="M82 82 L 94 38"/>'+
    '<path class="a-sail" d="M94 40 C 107 47 112 60 109 73 L 90 64 Z"/>'+
    '<path class="a-flag" d="M94 38 L 105 41 L 94 45 Z"/>'+
    '<circle class="a-coin" cx="64" cy="88" r="3.4"/><circle class="a-coin" cx="80" cy="90" r="3.4"/><circle class="a-coin" cx="96" cy="88" r="3.4"/>',
  /* замок с башенками и флажками */
  castle: ISLE_BASE+
    '<rect class="a-stone" x="62" y="50" width="36" height="36"/>'+
    '<rect class="a-stone" x="48" y="60" width="15" height="26"/>'+
    '<rect class="a-stone" x="97" y="60" width="15" height="26"/>'+
    '<path class="a-stone" d="M62 50 h5 v-5 h5 v5 h5 v-5 h5 v5 h5 v-5 h5 v5 h-30 Z M48 60 h4.5 v-4.5 h6 v4.5 h-10.5 Z M97 60 h4.5 v-4.5 h6 v4.5 Z"/>'+
    '<path class="a-door" d="M74 86 v-11 a6 6 0 0 1 12 0 v11 Z"/>'+
    '<rect class="a-door" x="53" y="68" width="5" height="7" rx="2.5"/>'+
    '<rect class="a-door" x="102" y="68" width="5" height="7" rx="2.5"/>'+
    '<path class="a-mast" d="M55.5 55.5 V 42 M104.5 55.5 V 42"/>'+
    '<path class="a-flag" d="M55.5 42 L 66 45 L 55.5 48 Z M104.5 42 L 115 45 L 104.5 48 Z"/>',
  /* действующий вулкан */
  volcano: ISLE_BASE+
    '<path class="a-volc" d="M38 92 C 56 66 66 54 73 45 L 87 45 C 94 54 104 66 122 92 Z"/>'+
    '<ellipse class="a-crater" cx="80" cy="45" rx="8" ry="3.4"/>'+
    '<path class="a-lava" d="M75 47 C 72 58 77 66 70 78 M85 47 C 89 60 83 68 91 82"/>'+
    '<circle class="a-lavadrop" cx="70" cy="82" r="2.6"/><circle class="a-lavadrop" cx="92" cy="86" r="2.2"/>'+
    '<circle class="a-smoke" cx="73" cy="30" r="5.5"/><circle class="a-smoke" cx="84" cy="23" r="6.5"/><circle class="a-smoke" cx="93" cy="32" r="4.5"/>',
  /* ледяная гавань: айсберги и снежинки */
  ice: ISLE_BASE+
    '<path class="a-ice" d="M42 92 L 57 56 L 69 74 L 79 50 L 94 92 Z"/>'+
    '<path class="a-ice2" d="M97 92 L 107 66 L 119 92 Z"/>'+
    '<path class="a-iceline" d="M57 56 L 62 92 M79 50 L 76 92"/>'+
    '<path class="a-glint" d="M52 40 v7 M48.5 43.5 h7 M104 50 v6 M101 53 h6 M86 30 v5 M83.5 32.5 h5"/>',
  /* маяк с лучами света */
  lighthouse: ISLE_BASE+
    '<path class="a-beam" d="M72 34 L 38 22 L 38 48 Z"/>'+
    '<path class="a-beam" d="M88 34 L 122 22 L 122 48 Z"/>'+
    '<path class="a-tower" d="M69 90 L 74 44 H 86 L 91 90 Z"/>'+
    '<path class="a-stripe" d="M73.2 58 H 86.8 L 87.6 66 H 72.4 Z M72 74 H 88 L 88.9 82 H 71.1 Z"/>'+
    '<rect class="a-gallery" x="69" y="39" width="22" height="5.5" rx="2.5"/>'+
    '<rect class="a-lamp" x="74" y="29" width="12" height="10" rx="1.5"/>'+
    '<path class="a-dome" d="M74 29 a 6 6 0 0 1 12 0 Z"/>'+
    '<path class="a-door" d="M76.5 90 v-8 a3.5 3.5 0 0 1 7 0 v8 Z"/>'
};
function isleArtSVG(art){ return ISLE_ARTS[art] || ISLE_ARTS.palm; }

/* ---------- Зум путешествия: море → островок → задание ----------
   Показан всегда только один уровень: либо море (карта архипелага),
   либо карточка островка с заданиями. Один уровень заменяет другой,
   переходы плавные: приближение к островку и отдаление назад. */
let journeyLock=false;      /* защита от двойных нажатий во время анимации */
let journeyMode='map';      /* 'map' — море с архипелагом · 'island' — карточка островка */
function sndSplash(){ try{ tone(520,.09,'sine',.06,0); tone(360,.13,'sine',.05,.06); tone(250,.18,'sine',.045,.13); }catch(e){} }
function sndZoomOut(){ try{ tone(320,.1,'sine',.05,0); tone(440,.12,'sine',.05,.06); }catch(e){} }
function mapPos(i){
  const l=islandList();
  if(typeof MAP_POS!=='undefined' && MAP_POS[i]) return MAP_POS[i];
  return {x:110+(i%5)*190, y:150+Math.floor(i/5)*250};
}
function rippleAt(xPct,yPct){
  const map=$('#jmap'); if(!map) return;
  const r=document.createElement('span'); r.className='jripple'; r.setAttribute('aria-hidden','true');
  r.style.left=xPct; r.style.top=yPct;
  map.appendChild(r);
  setTimeout(()=>{ if(r.parentNode) r.parentNode.removeChild(r); }, 1100);
}
/* включить нужный уровень: море или островок — остальное прячется (см. styles.css) */
function applyJourneyMode(){
  const v=$('#view-journey'); if(!v) return;
  v.classList.toggle('jmode-island', journeyMode==='island');
  v.classList.toggle('jmode-map', journeyMode==='map');
}
/* мягко подвести страницу к началу путешествия (под липкую шапку) */
function scrollToJourneyTop(){
  const jv=$('#view-journey'); if(!jv) return;
  try{
    const y=jv.getBoundingClientRect().top + window.scrollY - 70;
    window.scrollTo({top:Math.max(0,y), behavior:'smooth'});
  }catch(e){}
}
/* МОРЕ → ОСТРОВОК: карта приближается к островку, всплеск — и островок «прилетает» */
function sailToIsland(i){
  const l=islandList();
  if(journeyLock || i<0 || i>=l.length) return;
  journeyLock=true;
  setFocusIsland(l[i].id);
  sndSplash();
  const p=mapPos(i);
  const map=$('#jmap');
  if(map){
    map.style.transformOrigin=(p.x/10)+'% '+(p.y/8)+'%';
    map.classList.add('zooming');
    rippleAt((p.x/10)+'%', (p.y/8)+'%');
  }
  setTimeout(()=>{
    journeyMode='island';
    renderJourney();                        /* прячет море, рисует островок */
    if(map) map.classList.remove('zooming');
    journeyLock=false;
    const sec=$('#jisland .island');
    if(sec) sec.classList.add('isle-enter');
    scrollToJourneyTop();
  }, 520);
}
/* ОСТРОВОК → МОРЕ: кнопка «назад» — островок отъезжает, море выплывает обратно */
function zoomOutToMap(){
  if(journeyLock || journeyMode!=='island') return;
  journeyLock=true;
  sndZoomOut();
  const sec=$('#jisland .island');
  if(sec) sec.classList.add('isle-exit');
  setTimeout(()=>{
    journeyMode='map';
    renderJourney();                        /* прячет островок, рисует море */
    journeyLock=false;
    const map=$('#jmap');
    if(map){
      map.style.transformOrigin='';
      map.classList.add('map-arrive');
      setTimeout(()=>map.classList.remove('map-arrive'), 700);
    }
    scrollToJourneyTop();
  }, 400);
}
/* ОСТРОВОК → ОСТРОВОК (кнопка «плывём дальше»): без промежуточной карты */
function sailToIslandDirect(toIdx){
  const l=islandList();
  if(journeyLock || toIdx<0 || toIdx>=l.length) return;
  journeyLock=true;
  sndSplash();
  const sec=$('#jisland .island');
  if(sec) sec.classList.add('isle-exit');
  setTimeout(()=>{
    setFocusIsland(l[toIdx].id);
    journeyMode='island';
    renderJourney();
    journeyLock=false;
    const nsec=$('#jisland .island');
    if(nsec) nsec.classList.add('isle-enter');
    scrollToJourneyTop();
  }, 400);
}

function renderJourney(){
  const l=islandList();
  if(!l.length) return;
  const opened=openedCount(), totalT=journeyTasksTotal(), doneT=journeyTasksDone();
  const jt=$('#j-title'); if(jt) jt.textContent=state.name+' плывёт по архипелагу';
  const js=$('#j-sub');
  if(js) js.textContent = opened>=l.length
    ? 'Весь архипелаг открыт! Можешь плавать по любому островку ещё раз — маяк светит тебе 👑'
    : 'Пять заданий — и островок открыт. Заплыви на все '+l.length+' островков!';
  const jo=$('#j-opened'); if(jo) jo.textContent=opened;
  const jtot=$('#j-total'); if(jtot) jtot.textContent=l.length;
  const jtk=$('#j-tasks'); if(jtk) jtk.textContent='Заданий: '+doneT+' из '+totalT;
  const jbar=$('#j-bar'); if(jbar) jbar.style.width=Math.max(2, Math.round(doneT/totalT*100))+'%';
  const jn=$('#j-note'); if(jn && typeof JOURNEY_NOTE==='string') jn.textContent=JOURNEY_NOTE;

  /* ---------- карта плавания: море, маршрут и островки-островки ----------
     Островки стоят тремя ровными рядами по пять (змейкой), поэтому карта
     читается сверху вниз и ничего не накладывается. */
  const map=$('#jmap'); map.innerHTML='';
  const cur=focusIslandIdx();
  const pos=i=>(typeof MAP_POS!=='undefined' && MAP_POS[i]) ? MAP_POS[i] : {x:110+(i%5)*190, y:150+Math.floor(i/5)*250};
  const pctX=x=>(x/10)+'%';   /* море — 1000 условных клеток wide */
  const pctY=y=>(y/8)+'%';    /* … и 800 tall */

  /* волны: спокойные линии в промежутках между рядами */
  let waves='';
  [60,275,490,705].forEach(y=>{
    waves+='<path class="sea-wave" d="M0 '+y+' q 40 -12 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0"/>';
  });
  /* маршрут: пунктир между островками, пройденные куски — сплошные */
  let route='';
  for(let i=0;i<l.length-1;i++){
    const a=pos(i), b=pos(i+1);
    const dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy)||1;
    const cx=Math.round((a.x+b.x)/2 - dy/len*22), cy=Math.round((a.y+b.y)/2 + dx/len*22);
    route+='<path class="route'+(isOpenedIsland(l[i])?' done':'')+'" d="M'+a.x+' '+a.y+' Q'+cx+' '+cy+' '+b.x+' '+b.y+'"/>';
  }
  map.innerHTML='<svg class="sea" viewBox="0 0 1000 800" aria-hidden="true">'+
    '<circle class="sea-sun" cx="935" cy="56" r="24"/>'+
    '<circle class="sea-sunhalo" cx="935" cy="56" r="34"/>'+
    waves+route+
    '<g class="sea-cloud sea-cloud-a"><ellipse cx="150" cy="42" rx="36" ry="13"/><ellipse cx="178" cy="36" rx="24" ry="10"/></g>'+
    '<g class="sea-cloud sea-cloud-b"><ellipse cx="520" cy="30" rx="30" ry="11"/><ellipse cx="545" cy="25" rx="20" ry="8"/></g>'+
    '<g class="sea-cloud sea-cloud-c"><ellipse cx="820" cy="772" rx="34" ry="12"/><ellipse cx="848" cy="766" rx="22" ry="9"/></g>'+
    '<text class="sea-guest" x="140" y="765">🐬</text>'+
    '<text class="sea-guest" x="860" y="765">🐢</text></svg>';

  /* парусник: плывёт от прежнего островка к текущему */
  const bp=pos(cur<0?0:cur), prev=(state.journey && state.journey.lastPos)||null;
  const boat=document.createElement('div'); boat.className='jboat'; boat.setAttribute('aria-hidden','true');
  boat.innerHTML='<span class="jboat-e">⛵</span><span class="jboat-wake"></span>';
  boat.style.left=pctX(prev?prev.x:bp.x); boat.style.top=pctY(prev?prev.y:bp.y);
  map.appendChild(boat);
  if(prev && (prev.x!==bp.x || prev.y!==bp.y)){
    setTimeout(()=>{ boat.style.left=pctX(bp.x); boat.style.top=pctY(bp.y); }, 60);
  }
  state.journey.lastPos={x:bp.x, y:bp.y};

  const nxt=nextIsland();
  l.forEach((isl,i)=>{
    const p=pos(i), unlocked=isUnlockedIdx(i), doneI=openedIsledSafe(isl);
    const b=document.createElement('button');
    b.type='button';
    b.className='isle'+(i===cur?' cur':'')+(doneI?' opened':'')+(unlocked?'':' locked')+
               ((nxt && nxt.idx===i && i!==cur)?' next':'');
    b.style.left=pctX(p.x); b.style.top=pctY(p.y);
    b.style.setProperty('--c', isl.color);
    b.setAttribute('aria-label', 'Островок №'+(i+1)+': '+isl.name+', '+
      (doneI?'открыт':(unlocked?(islandDone(isl)+' из '+isl.tasks.length)+' заданий пройдено':'закрыт, откроется после №'+i)));
    b.innerHTML=
      '<svg class="isle-art" viewBox="0 0 160 112" aria-hidden="true" style="animation-delay:'+(-(i*0.7)%5.2).toFixed(1)+'s">'+
        isleArtSVG(isl.art)+
        (doneI?'<path class="isle-pole" d="M56 60 V 40"/><path class="isle-flag" d="M56 40 L 72 44 L 56 48 Z"/>':'')+
        (unlocked?'':'<text class="isle-lock" x="80" y="78">🔒</text>')+
      '</svg>'+
      '<span class="isle-label">'+
        '<span class="isle-num">'+(i+1)+'</span>'+
        '<span class="isle-name">'+isl.name+'</span>'+
        '<span class="isle-status">'+(doneI?'⚓ открыт':(unlocked?(islandDone(isl)+' из '+isl.tasks.length):'🔒 после №'+i))+'</span>'+
      '</span>'+
      (i===cur?'<span class="isle-here">⛵ здесь '+state.name+'</span>':'')+
      ((nxt && nxt.idx===i && i!==cur)?'<span class="isle-arrow">➡ плыть сюда</span>':'');
    b.addEventListener('click',()=>{
      ac();
      if(!unlocked){
        if(typeof parrotMapSay==='function')
          parrotMapSay('Островок «'+isl.name+'» ещё закрыт ⛔ Сначала пройди все задания островка №'+i+' — тогда я открою дорогу.', true);
        return;
      }
      sailToIsland(i);
    });
    map.appendChild(b);
  });

  /* ---------- островок: пять заданий-камешков ---------- */
  const isl=l[cur], box=$('#jisland'); box.innerHTML='';
  const sec=document.createElement('section');
  sec.className='island'+(openedIsledSafe(isl)?' is-open':'');
  sec.style.setProperty('--c', isl.color);
  /* верхняя полоска островка: большая кнопка «назад» — отзум и возвращение к карте */
  const topbar=document.createElement('div'); topbar.className='island-topbar';
  const backBtn=document.createElement('button'); backBtn.type='button'; backBtn.className='island-back';
  backBtn.innerHTML='<span class="ib-arrow" aria-hidden="true">←</span> К карте плавания';
  backBtn.title='Отойти от островка — вернуться к архипелагу';
  backBtn.addEventListener('click',()=>{ ac(); zoomOutToMap(); });
  topbar.appendChild(backBtn);
  sec.appendChild(topbar);
  const dn=islandDone(isl), tt=isl.tasks.length, left=tt-dn;
  const head=document.createElement('div'); head.className='island-head';
  head.innerHTML=
    '<div class="island-art-big" aria-hidden="true">'+
      '<svg viewBox="0 0 160 112">'+isleArtSVG(isl.art)+
        (openedIsledSafe(isl)?'<path class="isle-pole" d="M56 60 V 40"/><path class="isle-flag" d="M56 40 L 72 44 L 56 48 Z"/>':'')+
      '</svg>'+
    '</div>'+
    '<div class="island-who"><h2>'+isl.emoji+' '+isl.name+' <small>островок №'+(cur+1)+' из '+l.length+'</small></h2>'+
      '<p class="island-story">'+isl.story+'</p>'+
      '<div class="island-meter">'+islandDots(dn,tt)+
        '<span class="island-meter-txt">'+(openedIsledSafe(isl)
          ? 'Островок открыт! Все '+tt+' задания пройдены.'
          : (left+' '+pluralTask(left)+' до открытия островка'))+
      '</span></div></div>';
  sec.appendChild(head);

  const tasks=islandTaskList(isl);
  const nt=nextTaskOfIsland(isl);

  /* ---------- дорожка заданий островка: пять камешков в одну линию ---------- */
  const wrap=document.createElement('div'); wrap.className='island-trail';
  wrap.innerHTML=
    '<div class="island-trail-art">'+
      '<svg class="island-ground" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">'+
        '<path class="g-sand" d="M0 236 C 180 150 380 128 500 128 C 620 128 820 150 1000 236 Z"/>'+
        '<path class="g-line" d="M0 236 C 180 150 380 128 500 128 C 620 128 820 150 1000 236"/>'+
        '<path class="g-palm" d="M90 210 C 94 190 102 178 112 168"/>'+
        '<path class="g-palmleaf" d="M112 168 C 100 162 92 156 86 150 M112 168 C 120 160 130 156 138 154"/>'+
        '<path class="g-palm" d="M910 210 C 906 190 898 178 888 168"/>'+
        '<path class="g-palmleaf" d="M888 168 C 900 162 908 156 914 150 M888 168 C 880 160 870 156 862 154"/>'+
        '<circle class="g-rock" cx="300" cy="222" r="12"/>'+
        '<circle class="g-rock" cx="700" cy="226" r="9"/>'+
      '</svg>'+
    '</div>'+
    '<div class="trail-row" role="list">';
  const row=wrap.querySelector('.trail-row');

  tasks.forEach((t,i)=>{
    const b=state.best[t.id];
    const isNext = nt && nt.id===t.id;
    const c=document.createElement('button');
    c.type='button';
    c.className='node'+(b?' done':'')+(isNext?' next':'');
    c.setAttribute('role','listitem');
    c.title=t.g.title+' — '+kindHint(t.g.kind);
    c.innerHTML=
      '<span class="node-num">'+(i+1)+'</span>'+
      '<span class="node-e">'+t.g.emoji+'</span>'+
      '<span class="node-t">'+t.g.title+'</span>'+
      '<span class="node-kind">'+kindHint(t.g.kind)+'</span>'+
      '<span class="node-foot"><span class="mini-grade '+(b?('g'+b.grade):'none')+'">'+(b?b.grade:'?')+'</span>'+
      '<span class="node-go">'+(b?'повторить ▶':'плыть ▶')+'</span></span>'+
      (isNext?'<span class="node-flag">👉 сюда</span>':'');
    c.addEventListener('click',()=>{ ac(); setFocusIsland(isl.id); startGame(t.sub, t.g, isl.id); });
    row.appendChild(c);
  });
  sec.appendChild(wrap);

  const cta=document.createElement('div'); cta.className='island-cta';
  if(nt){
    const go=document.createElement('button'); go.type='button'; go.className='btn primary big glow';
    go.textContent='➡ Следующее задание островка: «'+nt.g.title+'»';
    go.addEventListener('click',()=>{ ac(); setFocusIsland(isl.id); startGame(nt.sub, nt.g, isl.id); });
    cta.appendChild(go);
  } else if(isl && l[cur+1]){
    /* островок покорён — особенная кнопка-параход: плывём к следующему островку */
    const nx=l[cur+1];
    const go=document.createElement('button'); go.type='button'; go.className='next-isle';
    go.innerHTML=
      '<span class="ni-shine" aria-hidden="true"></span>'+
      '<span class="ni-boat" aria-hidden="true">⛵</span>'+
      '<span class="ni-text">Плывём дальше!'+
        '<small>Островок «'+isl.name+'» открыт · впереди '+(nx.emoji||'🏝️')+' «'+nx.name+'»</small>'+
      '</span>'+
      '<span class="ni-arrow" aria-hidden="true">➜</span>';
    go.addEventListener('click',()=>{ ac(); sailToIslandDirect(cur+1); });
    cta.appendChild(go);
  } else {
    const fin=document.createElement('div'); fin.className='island-fin';
    fin.textContent='👑 Весь архипелаг открыт! '+state.name+' — настоящая путешественница-отличница.';
    cta.appendChild(fin);
  }
  const back=document.createElement('button'); back.type='button'; back.className='btn ghost';
  back.textContent='🏠 Все игры списком';
  back.addEventListener('click',()=>{ ac(); renderHub(); showView('hub'); });
  cta.appendChild(back);
  sec.appendChild(cta);
  box.appendChild(sec);

  applyJourneyMode();
  parrotTally();
  renderJourneyTable();
}

/* плавная дорожка между камешками заданий (координаты — в процентах) */
function trailPath(coords){
  let d='M'+coords[0][0]+' '+coords[0][1];
  for(let i=1;i<coords.length;i++){
    const a=coords[i-1], b=coords[i];
    const dx=b[0]-a[0], dy=b[1]-a[1], len=Math.hypot(dx,dy)||1;
    d+=' Q'+(Math.round((a[0]+b[0])/2 - dy/len*8))+' '+(Math.round((a[1]+b[1])/2 + dx/len*8))+' '+b[0]+' '+b[1];
  }
  return d;
}
/* страховка: островок «открыт» считается по дневнику */
function openedIsledSafe(isl){ try{ return isOpenedIsland(isl); }catch(e){ return false; } }
function pluralTask(n){ return (n%10===1&&n%100!==11)?'задание':((n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14))?'задания':'заданий'); }

/* таблица для взрослых: какой островок и какие 5 заданий в нём */
function renderJourneyTable(){
  const t=$('#j-table'); if(!t) return;
  const l=islandList();
  t.innerHTML='<tr><th>№</th><th>Островок</th><th>Пять заданий</th><th>Состояние</th></tr>'+
    l.map((isl,i)=>{
      const names=islandTaskList(isl).map(x=>x.sub.emoji+' '+x.g.title).join(' · ');
      const st=isOpenedIsland(isl)?'⚓ открыт':(isUnlockedIdx(i)?(islandDone(isl)+' из '+isl.tasks.length):'🔒 закрыт');
      return '<tr><td>'+(i+1)+'</td><td>'+isl.emoji+' '+isl.name+'</td><td>'+names+'</td><td>'+st+'</td></tr>';
    }).join('');
}

/* паспорт путешественника в дневнике */
function renderPassport(){
  const el=$('#passport'); if(!el) return;
  const l=islandList();
  if(!l.length){ el.innerHTML='<div class="sticker-empty">Карта островков ещё не готова.</div>'; return; }
  el.innerHTML='<div class="pp-row">'+l.map((isl,i)=>{
    const done=isOpenedIsland(isl);
    return '<div class="pp'+(done?' got':'')+'" title="'+isl.story+'">'+
      '<span class="pp-e">'+(done?isl.emoji:'🔒')+'</span>'+
      '<span class="pp-t">'+isl.name+'</span>'+
      '<span class="pp-s">'+(done?'⚓ открыт':(islandDone(isl)+' / '+isl.tasks.length))+'</span></div>';
  }).join('')+'</div>';
}

/* привал: зарядка и глазки доступны прямо с карты, в маршрут не входят */
(function wireJourneyPrivals(){
  const bw=$('#j-warmup'), be=$('#j-eyes');
  if(bw) bw.addEventListener('click',()=>{ ac(); const g=gameOf('warmup'); if(g) startGame(subjectOf('warmup'), g); });
  if(be) be.addEventListener('click',()=>{ ac(); const g=gameOf('eyes'); if(g) startGame(subjectOf('eyes'), g); });
})();

