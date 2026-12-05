/* ============================================================
   app-core.js — ядро: утилиты, состояние, тема
   вынесено из app.js, порядок подключения важен
   ============================================================ */
'use strict';
/* ============================================================
   app.js — движок игр, озвучка, пятёрки, дневник
   ============================================================ */
'use strict';

/* ------------------------------ утилиты ------------------------------ */
const $  = s => document.querySelector(s);
const $$ = s => Array.prototype.slice.call(document.querySelectorAll(s));
/* Экономный режим для слабых устройств (старые ноутбуки): режем бесконечные анимации
   и эффекты, чтобы не грузить процессор и память в Chrome. Включается сам, по железу. */
const LOW_POWER=(()=>{ try{
  const hc=navigator.hardwareConcurrency||8, dm=navigator.deviceMemory||8;
  /* принудительно для проверки: откройте сайт с ?lowpower=1 на любом ноутбуке */
  return hc<=2 || dm<=2 || /[?&]lowpower(=|&|$)/.test(location.search);
}catch(e){ return false; } })();
window.KIRA_LOW_POWER=LOW_POWER;
if(LOW_POWER) document.documentElement.classList.add('lowpower');
function rnd(n){ return Math.floor(Math.random()*n); }
function pick(a){ return a[rnd(a.length)]; }
function shuffle(a){ const r=a.slice(); for(let i=r.length-1;i>0;i--){ const j=rnd(i+1); const t=r[i]; r[i]=r[j]; r[j]=t; } return r; }
function pickN(a,n){ return shuffle(a).slice(0,n); }
function fmt(t){ return String(t).replace(/\{name\}/g, state.name).replace(/\{nameD\}/g, dative(state.name)); }
function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
function todayKey(){ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function dateLabel(iso){ const d=new Date(iso); return ('0'+d.getDate()).slice(-2)+'.'+('0'+(d.getMonth()+1)).slice(-2); }

/* ------------------------------ состояние ------------------------------ */
const KEY='kira_prep_school_v1';
const DEF={ name:'Кира', sound:true, diff:'средний', limit:true, restNag:true, speakForeign:false, sparkles:true, voiceName:'', neuralSpeaker:'',
            voiceRate:0.93,
            stars:0, hearts:0, grades:[], stickers:[], medals:[], chestN:0, chestOpens:0,
            skills:{}, best:{}, day:null, dayRounds:0,
            xp:0, streak:0, streakGap:0, lastDay:null, daily:{date:'',game:'',done:false},
             journey:{focus:'', awarded:[]},
            ui:{ theme:'auto', fs:1 }, traceColor:'#2f6fd0' };
let state = loadState();
function loadState(){
  try{
    const s=JSON.parse(localStorage.getItem(KEY)||'null');
    const st=Object.assign({},DEF,s||{});
    st.ui=Object.assign({theme:'auto', fs:1}, (s && s.ui) || {});
    sanitizeState(st);
    migrate(st);
    return st;
  } catch(e){ return Object.assign({},DEF); }
}
/* старые сохранения: наклейки были просто значками без «блеска», медалей и сердечек не было */
function migrate(st){
  st.stickers=(st.stickers||[]).map(s=> (typeof s==='string') ? {e:s,tier:'common'} : s);
  st.medals=st.medals||[]; st.hearts=st.hearts||0; st.chestN=st.chestN||0; st.chestOpens=st.chestOpens||0;
  st.streakGap=st.streakGap||0; st.best=st.best||{}; st.skills=st.skills||{}; st.grades=st.grades||[];
  /* архипелаг: у старых сохранений пути путешествия ещё нет */
  st.journey=st.journey||{}; st.journey.awarded=st.journey.awarded||[]; st.journey.focus=st.journey.focus||'';
  st.audioMiss=st.audioMiss||[];
}
/* импорт и старые сохранения: типы полей проверяются, иначе битый бэкап
   роняет дневник (gs.filter у строки) и арифметику (stars + 1 у строки) */
function sanitizeState(st){
  const num=(v,d)=>{ const x=Number(v); return isFinite(x)?x:d; };
  const arr=v=>Array.isArray(v)?v:[];
  const str=(v,d)=>typeof v==='string'?v:d;
  const obj=v=>(v&&typeof v==='object'&&!Array.isArray(v))?v:{};
  st.name=str(st.name,DEF.name).replace(/[<>&"']/g,'').slice(0,40).trim()||DEF.name;
  st.diff=['лёгкий','средний','сложный'].indexOf(st.diff)>=0?st.diff:DEF.diff;
  st.sound=st.sound!==false; st.limit=st.limit!==false;
  st.restNag=st.restNag!==false; st.speakForeign=st.speakForeign===true; st.sparkles=st.sparkles!==false;
  st.voiceName=str(st.voiceName,''); st.neuralSpeaker=str(st.neuralSpeaker,'');
  st.voiceRate=Math.min(1.2,Math.max(0.6,num(st.voiceRate,DEF.voiceRate)));
  st.traceColor=str(st.traceColor,DEF.traceColor);
  st.stars=Math.max(0,Math.round(num(st.stars,0))); st.hearts=Math.max(0,Math.round(num(st.hearts,0)));
  st.xp=Math.max(0,Math.round(num(st.xp,0))); st.streak=Math.max(0,Math.round(num(st.streak,0)));
  st.streakGap=Math.max(0,Math.round(num(st.streakGap,0)));
  st.chestN=Math.max(0,Math.round(num(st.chestN,0))); st.chestOpens=Math.max(0,Math.round(num(st.chestOpens,0)));
  st.dayRounds=Math.max(0,Math.round(num(st.dayRounds,0)));
  st.grades=arr(st.grades).map(g=>{
    if(!g||typeof g!=='object') return null;
    g.grade=Math.min(5,Math.max(1,Math.round(num(g.grade,3))));
    g.d=typeof g.d==='string'?g.d:new Date().toISOString();
    return g;
  }).filter(Boolean);
  st.stickers=arr(st.stickers); st.medals=arr(st.medals);
  st.skills=obj(st.skills); st.best=obj(st.best);
  st.day=str(st.day,''); st.lastDay=str(st.lastDay,'');
  st.daily=obj(st.daily);
  st.journey=obj(st.journey); st.journey.awarded=arr(st.journey.awarded); st.journey.focus=str(st.journey.focus,'');
  st.ui=obj(st.ui); st.ui.theme=['auto','light','dark'].indexOf(st.ui.theme)>=0?st.ui.theme:'auto';
  st.ui.fs=Math.min(1.35,Math.max(0.85,num(st.ui.fs,1)));
  st.audioMiss=arr(st.audioMiss).filter(m=>m&&typeof m==='object');
  return st;
}
let saveWarned=false;
function save(){
  try{ localStorage.setItem(KEY, JSON.stringify(state)); }
  catch(e){
    /* место в localStorage кончилось: прогресс перестал сохраняться —
       предупредим взрослых один раз, чтобы они не потеряли дневник молча */
    if(!saveWarned){ saveWarned=true;
      try{ toast('Не удалось сохранить прогресс: в памяти браузера мало места. Скачайте резервную копию или очистите дневник.','⚠️'); }catch(e2){}
    }
  }
}

/* ------------------------------ тема и размер текста ------------------------------ */
/* «auto» повторяет тему устройства, light/dark — выбраны вручную.
   Размер текста задаётся переменной --fs: весь текст в странице считается от неё. */
function prefersDark(){ try{ return window.matchMedia('(prefers-color-scheme: dark)').matches; }catch(e){ return false; } }
function isDark(){ const t=(state.ui && state.ui.theme) || 'auto'; return t==='dark' || (t==='auto' && prefersDark()); }
function fsVal(){ return Number(state.ui && state.ui.fs) || 1; }
function fsWord(f){
  const x=Number(f)||1;
  if(x<=0.88) return 'мельче';
  if(x<1.05)  return 'обычный';
  if(x<1.2)   return 'крупный';
  return 'очень крупный';
}
function applyUI(){
  document.documentElement.dataset.theme = isDark() ? 'dark' : 'light';
  document.documentElement.style.setProperty('--fs', String(fsVal()));
  const bt=$('#btn-theme');
  if(bt) bt.textContent = isDark() ? '🌙 Тёмная' : '☀️ Светлая';
  const sl=$('#font-slider'); if(sl) sl.value=String(fsVal());
  const fv=$('#font-val'); if(fv) fv.textContent=fsWord(fsVal());
  const sl2=$('#set-font'); if(sl2) sl2.value=String(fsVal());
  const fv2=$('#font-val2'); if(fv2) fv2.textContent=fsWord(fsVal());
  const th=$('#set-theme'); if(th) th.value=(state.ui && state.ui.theme) || 'auto';
}
function setTheme(t){ state.ui.theme=t; save(); applyUI(); }
function setFs(v){
  const x=Number(v); if(!x) return;
  state.ui.fs=Math.min(1.35, Math.max(0.85, x)); save(); applyUI();
}
(function wireUIControls(){
  const bt=$('#btn-theme');
  if(bt) bt.addEventListener('click',()=>{ setTheme(isDark() ? 'light' : 'dark'); });
  const sl=$('#font-slider');
  if(sl){ sl.addEventListener('input',e=>setFs(e.target.value)); }
  const th=$('#set-theme');
  if(th){ th.addEventListener('change',e=>{ setTheme(e.target.value||'auto'); }); }
  const sl2=$('#set-font');
  if(sl2){ sl2.addEventListener('input',e=>setFs(e.target.value)); }
  /* тема устройства поменялась сама — следим за «auto» */
  try{
    const mq=window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener && mq.addEventListener('change',()=>{ if(state.ui.theme==='auto') applyUI(); });
  }catch(e){}
})();

/* календарь слов -> картинка */
const EMOJI_BY_WORD={};
READ_WORDS.forEach(x=>EMOJI_BY_WORD[x.w]=x.e);
SYL_WORDS.forEach(x=>EMOJI_BY_WORD[x.w]=x.e);
SYL_COUNT.forEach(x=>EMOJI_BY_WORD[x.w]=x.e);
EMOJI_BY_WORD['ПАРТА']='🪑';

/* уровень сложности: что доступно */
function LV(){
  const d = LETTER_LEVELS[state.diff] ? state.diff : 'средний';
  return {
    letters: LETTER_LEVELS[d],
    opts: d==='лёгкий'?3:4,
    max:  d==='лёгкий'?5:(d==='средний'?7:10),
    words: d==='лёгкий'?BUILD_EASY:BUILD_HARD,
    trace: d==='лёгкий'?['А','О','У']:(d==='средний'?['А','О','М','С']:['С','Т','К','Н','Р','Л'])
  };
}
/* частые мужские имена, у которых дательный не «-а/-я → -е»:
   без таблицы «пятёрка Марк» звучало бы вместо «пятёрка Марку» */
const MALE_DAT={'марк':'марку','иван':'ивану','дмитрий':'дмитрию','андрей':'андрею','сергей':'сергею',
  'миша':'мише','саня':'сане','алёша':'алёше','алекс':'алексу','пётр':'петру','петр':'петру',
  'николай':'николаю','данил':'данилу','тихон':'тихону','прохор':'прохору','егор':'егору',
  'кирилл':'кириллу','макар':'макару','фёдор':'фёдору','роман':'роману','алексей':'алексею',
  'владимир':'владимиру','валентин':'валентину','глеб':'глебу','лев':'льву'};
/* склонение имени для фразы «Пятёрка КИРЕ» */
function dative(name){
  const n=String(name||'Кира').trim();
  const low=n.toLowerCase();
  if(MALE_DAT[low]) return MALE_DAT[low].charAt(0).toUpperCase()+MALE_DAT[low].slice(1);
  if(/ь$/i.test(n)) return n;
  const last=n.slice(-1).toLowerCase();
  if(last==='а'||last==='я') return n.slice(0,-1)+'е';
  return n;
}

/* доступность: открытое модальное окно закрывается по Esc, а при открытии
   фокус переходит на кнопку, чтобы можно было работать с клавиатуры */
function openModal(el){
  if(!el) return; el.classList.remove('hidden');
  const b=el.querySelector('.btn'); if(b) setTimeout(()=>{ try{ b.focus(); }catch(e){} },0);
}
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape') return;
  const s=$('#rest'), r=$('#result');
  if(s && !s.classList.contains('hidden')) s.classList.add('hidden');
  else if(r && !r.classList.contains('hidden')) r.classList.add('hidden');
});

