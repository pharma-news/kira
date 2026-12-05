/* ============================================================
   app-game.js — генераторы заданий и движок раунда
   вынесено из app.js, порядок подключения важен
   ============================================================ */
'use strict';
/* ------------------------------ генераторы заданий ------------------------------ */
const GEN={};

/* ---- азбука ---- */
GEN['abc.find']=function(){
  const L=LV().letters, used={};
  return function(){
    let target,tries=0; do{ target=pick(L); tries++; }while(used[target]&&tries<25); used[target]=1;
    const rest=pickN(L.filter(x=>x!==target), LV().opts-1);
    const opts=shuffle([target].concat(rest));
    return { speak:'Найди букву '+target.toLowerCase()+'. Нажми на неё.',
      prompt:'Где спряталась буква «'+target+'»?',
      options:opts.map(o=>({t:o,cls:'big-letter'})), answer:opts.indexOf(target),
      hint:'Буква «'+target+'» выглядит так.' };
  };
};
GEN['abc.firstSound']=function(){
  const L=LV().letters, pool=FIRST_SOUND.filter(x=>L.indexOf(x.l)>=0), used={};
  return function(){
    let it,tries=0; do{ it=pick(pool.length?pool:FIRST_SOUND); tries++; }while(used[it.w]&&tries<30); used[it.w]=1;
    /* обманки — только из букв текущего уровня, иначе ребёнку предлагают непройденные буквы */
    const cand=FIRST_SOUND.filter(x=>x.l!==it.l && L.indexOf(x.l)>=0);
    const back=FIRST_SOUND.filter(x=>x.l!==it.l);
    const others=(cand.length>=LV().opts-1 ? cand : back).slice()
      .sort(()=>Math.random()-.5).slice(0, LV().opts-1).map(x=>x.l);
    const opts=shuffle([it.l].concat(others));
    return { speak:'Послушай слово '+it.w+'. Какая буква стоит в слове первой?',
      prompt:'Первая буква в слове:', picture:it.e, pictureWord:cap(it.w),
      options:opts.map(o=>({t:o,cls:'big-letter'})), answer:opts.indexOf(it.l),
      hint:'Слово «'+cap(it.w)+'» начинается на звук «'+it.l.toLowerCase()+'».' };
  };
};
GEN['abc.syllables']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(SYL_COUNT); tries++; }while(used[it.w]&&tries<30); used[it.w]=1;
    const opts=shuffle([it.n].concat(pickN([1,2,3].filter(n=>n!==it.n),2)));
    /* делим слово на слоги по гласным — ребёнок хлопает по частям */
    const parts=it.w.toLowerCase().match(/[^аеёиоуыэюя]*[аеёиоуыэюя][^аеёиоуыэюя]*/g) || [it.w.toLowerCase()];
    return { speak:'Слово '+it.w.toLowerCase()+'. Сколько в нём слогов? Хлопни в ладоши столько раз.',
      prompt:'Сколько слогов в слове:', picture:it.e, pictureWord:cap(it.w),
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(it.n),
      hint:'Повтори слово по частям и хлопай: '+parts.join(' / ')+'. Получилось '+it.n+' '+((it.n===1)?'слог':(it.n<5?'слога':'слогов'))+'.' };
  };
};
GEN['abc.vowels']=function(){
  const L=LV().letters, vow=L.filter(l=>VOWELS.indexOf(l)>=0), cons=L.filter(l=>VOWELS.indexOf(l)<0);
  const bag=shuffle(vow.map(l=>({t:l,cat:'a'})).concat(cons.map(l=>({t:l,cat:'b'}))));
  let i=0;
  return function(){
    let it;
    if(i<bag.length) it=bag[i++];
    else { i=0; it=shuffle(vow.map(l=>({t:l,cat:'a'})).concat(cons.map(l=>({t:l,cat:'b'}))))[0] || {t:'А',cat:'a'}; }
    /* значок предмета убран: буква показана крупно, чтобы 🅰️ не путал ребёнка */
    return { speak:'Куда положить букву '+it.t.toLowerCase()+'? В красную корзинку — если букву можно пропеть, в синюю — если пропеть нельзя.',
      item:{t:it.t, cat:it.cat, emoji:''},
      bins:[{id:'a',label:'Гласные · поём',emoji:'🔴',tone:'red'},{id:'b',label:'Согласные · язычок мешает',emoji:'🔵',tone:'sky'}],
      hint: it.cat==='a' ? ('Букву «'+it.t.toLowerCase()+'» можно пропеть длинно: «'+it.t.toLowerCase()+'-а-а» — она в красную корзинку.'+
              ('АУИЫЭО'.indexOf(it.t)>=0 ? ' Эта буква звенит особенно долго.' : ''))
                          : 'Букву «'+it.t.toLowerCase()+'» пропеть нельзя — язычок ей мешает. Она в синюю корзинку.' };
  };
};
GEN['abc.buildWord']=function(){
  const pool=LV().words, used={};
  return function(){
    let w,tries=0; do{ w=pick(pool); tries++; }while(used[w]&&tries<30); used[w]=1;
    const letters=w.split('');
    const extra = state.diff==='сложный' ? pickN('АОВГНСРТОУИМКСШЛ'.split(''),1) : [];
    return { speak:'Собери из кубиков слово «'+w.toLowerCase()+'».',
      prompt:'Собери слово', picture:EMOJI_BY_WORD[w]||'❔', pictureWord:'',
      answer:letters, tiles:shuffle(letters.concat(extra)),
      hint:'Первая буква слова — «'+letters[0]+'». Слово из '+letters.length+' букв.' };
  };
};

/* ---- математика ---- */
function numOptions(n,max,k){
  const set={}; set[n]=1; const out=[n];
  let guard=0;
  while(out.length<k && guard<200){
    guard++;
    let v=n+pick([1,2,3,-1,-2,-3,10,-10,4,-4]);
    if(v<0) v=0; if(v>max+3) v=max;
    if(v===0 && n!==0) continue;
    if(!set[v]){ set[v]=1; out.push(v); }
  }
  while(out.length<k){ const v=out.length+n; if(!set[v]){set[v]=1;out.push(v);} else break; }
  return out;
}
GEN['math.count']=function(){
  const m=LV().max;
  return function(){
    const n=1+rnd(m);
    const em=pick(COUNT_EMOJIS);
    const opts=shuffle(numOptions(n,m,LV().opts));
    return { speak:'Посчитай картинки на экране. Сколько их? Выбери нужную цифру.',
      promptHtml:'<div class="q-count">'+('<span>'+em+'</span>').repeat(n)+'</div>',
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(n),
      hint:'Считай по порядку, показывая пальчиком: один, два, три…' };
  };
};
GEN['math.compare']=function(){
  const m=LV().max;
  return function(){
    let a=1+rnd(m), b=1+rnd(m);
    if(a===b) b = b<m? b+1 : b-1;
    const hard = state.diff==='сложный' || (state.diff==='средний' && Math.random()<.5);
    const em=pick(COUNT_EMOJIS);
    if(hard){
      /* иногда числа равны — иначе знак «=» никогда не верный и только путает */
      if(Math.random()<.25) b=a;
      const sign = a>b ? '>' : (a<b ? '<' : '=');
      const opts=shuffle(['>','<','=']);
      return { speak:'Сравни числа '+a+' и '+b+'. Что между ними: больше, меньше или равно?',
        prompt:'Какой знак нужен между '+a+' и '+b+'?',
        promptHtml:'<div class="op-line">'+a+' &nbsp;?&nbsp; '+b+'</div>',
        options:opts.map(o=>({t:o,cls:'sign'})), answer:opts.indexOf(sign),
        hint: sign==='=' ? ('Числа одинаковые, значит знак «=»: '+a+' равно '+b+'.')
                         : ('Ротик открыт к большему числу: '+Math.max(a,b)+' больше, чем '+Math.min(a,b)+' — нужен знак '+sign+'.') };
    }
    const askMore=Math.random()<.5;
    const opts=shuffle([a,b]);
    return { speak:'Посчитай картинки слева и справа: чего '+(askMore?'больше':'меньше')+'?',
      prompt:(askMore?'Где больше? Выбери большее число.':'Где меньше? Выбери меньшее число.'),
      promptHtml:'<div class="cmp"><div><b>'+a+'</b><br>'+em.repeat(a)+'</div><div><b>'+b+'</b><br>'+em.repeat(b)+'</div></div>',
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(askMore?Math.max(a,b):Math.min(a,b)),
      hint:'Посчитай: слева '+a+', справа '+b+'. '+(askMore?'Больше':'Меньше')+' — '+ (askMore?Math.max(a,b):Math.min(a,b)) +'.' };
  };
};
GEN['math.ops']=function(){
  const m=LV().max;
  return function(){
    const em=pick(COUNT_EMOJIS);
    let a,b,ans,sign;
    if(Math.random()<.55){ a=1+rnd(m-1); b=1+rnd(m-a); ans=a+b; sign='+'; }
    else { a=1+rnd(m-1); b=1+rnd(a); ans=a-b; sign='−'; }
    const opts=shuffle(numOptions(ans,m+2,LV().opts));
    return { speak:'Реши пример: '+a+' '+(sign==='+'?'плюс':'минус')+' '+b+'. Сколько получится?',
      promptHtml:'<div class="op-emoji">'+a+' '+em+' '+sign+' '+b+' '+em+'</div><div class="op-line">'+a+' '+sign+' '+b+' = ?</div>',
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(ans),
      hint:'Всего '+a+', '+ (sign==='+' ? 'добавь ещё '+b : 'убери '+b) +'. Получится '+ans+'.' };
  };
};
GEN['math.sequence']=function(){
  const m=LV().max;
  return function(){
    /* шаг подбираем так, чтобы весь ряд и ответ помещались в 1…m */
    const steps=[1,-1]; if(m>=9){ steps.push(2,-2); }
    const d=pick(steps);
    let first;
    if(d>0){ first=1+rnd(Math.max(1,m-4*d)); }
    else   { first=m-rnd(Math.max(1,m-1-4*(-d))); }
    const shown=[first];
    for(let i=0;i<3;i++){ shown.push(shown[shown.length-1]+d); }
    let ans=shown[3]+d;                       /* ровно следующее число за последним показанным */
    if(ans<1||ans>m){ shown=[1,2,3,4]; ans=5; }
    const opts=shuffle(numOptions(ans,m+8,LV().opts));
    return { speak:'Продолжи ряд: '+shown.join(', ')+'. Какое число дальше?',
      promptHtml:'<div class="op-line">'+shown.join(' · ')+' · ?</div>',
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(ans),
      hint:'Числа '+ (d>0?'растут на '+d:'уменьшаются на '+(-d)) +'. После '+shown[3]+' идёт '+ans+'.' };
  };
};
GEN['math.shapes']=function(){
  return function(){
    const mode = state.diff==='лёгкий' ? 'find' : (Math.random()<.55?'find':'name');
    if(mode==='find'){
      const target=pick(SHAPES);
      const opts=shuffle([target].concat(pickN(SHAPES.filter(s=>s.n!==target.n), LV().opts-1)));
      return { speak:'Покажи фигуру, которая называется «'+target.n+'».',
        prompt:'Найди фигуру:', big:'«'+target.n+'»',
        options:opts.map(o=>({html:o.svg, label:o.n})), answer:opts.indexOf(target),
        hint:'«'+target.n+'» — вот эта фигура.' };
    }
    const target=pick(SHAPES);
    const opts=shuffle([target].concat(pickN(SHAPES.filter(s=>s.n!==target.n), LV().opts-1)));
    return { speak:'Как называется эта фигура?',
      prompt:'Как зовут эту фигуру?', promptHtml:'<div class="shape-show">'+target.svg+'</div>',
      options:opts.map(o=>({t:cap(o.n),cls:'text'})), answer:opts.indexOf(target),
      hint:'У неё '+(target.n==='круг'?'нет уголков':'есть уголки')+'. Это '+target.n+'.' };
  };
};

/* ---- логика ---- */
GEN['logic.odd']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(ODD_OUT); tries++; }while(used[it.items.join()]&&tries<30); used[it.items.join()]=1;
    const opts=shuffle(it.items.slice());
    return { speak:'Что тут лишнее? Нажми на лишний предмет.',
      prompt:'Что лишнее?',
      promptHtml:'<div class="q-count row4">'+it.items.map(x=>'<span>'+x+'</span>').join('')+'</div>',
      options:opts.map(o=>({t:o,cls:'emoji-opt'})), answer:opts.indexOf(it.odd),
      hint:cap(it.why) };
  };
};
GEN['logic.pattern']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(PATTERNS); tries++; }while(used[it.seq.join()]&&tries<30); used[it.seq.join()]=1;
    const opts=shuffle(it.opts.slice());
    return { speak:'Посмотри на ряд. Что должно быть следующим?',
      prompt:'Продолжи ряд:',
      promptHtml:'<div class="op-line seq">'+it.seq.join(' ')+' <b>?</b></div>',
      options:opts.map(o=>({t:o,cls:'emoji-opt'})), answer:opts.indexOf(it.ans),
      hint:'Ряд повторяется. Дальше будет '+it.ans+'.' };
  };
};
GEN['logic.size']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(SIZE_ASK); tries++; }while(used[it.items.join()]&&tries<30); used[it.items.join()]=1;
    const opts=shuffle(it.items.slice());
    return { speak:cap(it.ask), prompt:it.ask,
      promptHtml:'<div class="cmp big">'+it.items.map(x=>'<div>'+x+'</div>').join('')+'</div>',
      options:opts.map(o=>({t:o,cls:'emoji-opt'})), answer:opts.indexOf(it.ans),
      hint:it.ans+' больше, чем '+it.other+'.' };
  };
};
GEN['logic.memory']=function(){ return function(){ return null; }; };

/* ---- мир вокруг ---- */
GEN['world.alive']=function(){
  const bag=shuffle(ALIVE.map(x=>({t:x.t,emoji:x.e,cat:'a'})).concat(NOT_ALIVE.map(x=>({t:x.t,emoji:x.e,cat:'b'}))));
  let i=0;
  return function(){
    let it;
    if(i<bag.length) it=bag[i++]; else { i=1; it=bag[0]; }
    return { speak:'Что это: живое или неживое? '+it.t+'. Нажми на нужную корзинку.',
      prompt:'Это живое или неживое?',
      item:{t:cap(it.t), cat:it.cat, emoji:it.emoji},
      bins:[{id:'a',label:'Живое · растёт, дышит',emoji:'🌱'},{id:'b',label:'Неживое · не растёт',emoji:'❄️'}],
      hint: it.cat==='a' ? (cap(it.t)+' живёт: растёт, дышит, нуждается в уходе — в зелёную корзинку.')
                         : (cap(it.t)+' не живое: оно не растёт и не дышит — в синюю корзинку.') };
  };
};
GEN['world.homes']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(HOMES); tries++; }while(used[it.w]&&tries<30); used[it.w]=1;
    const opts=shuffle(it.opts.map(cap));
    return { speak:'Где живёт '+it.w+'?', picture:it.a, pictureWord:cap(it.w),
      prompt:'Где живёт?', options:opts.map(o=>({t:o,cls:'text'})), answer:opts.indexOf(cap(it.home)),
      hint:cap(it.w)+' живёт в месте: '+it.home+'.' };
  };
};
GEN['world.seasons']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(SEASONS); tries++; }while(used[it.q]&&tries<30); used[it.q]=1;
    const opts=shuffle(it.opts.map(cap));
    return { speak:it.q+' Выбери время года.', picture:it.e,
      prompt:it.q, options:opts.map(o=>({t:o,cls:'text'})), answer:opts.indexOf(cap(it.ans)),
      hint:'Это '+it.ans+'.' };
  };
};
GEN['world.times']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(TIMES); tries++; }while(used[it.q]&&tries<30); used[it.q]=1;
    const opts=shuffle(it.opts.map(cap));
    return { speak:it.q, picture:it.e, prompt:'Какое это время суток?',
      options:opts.map(o=>({t:o,cls:'text'})), answer:opts.indexOf(cap(it.ans)),
      hint:'Это '+it.ans+'.' };
  };
};
GEN['world.materials']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(MATERIALS); tries++; }while(used[it.w]&&tries<30); used[it.w]=1;
    const opts=shuffle(it.opts.map(cap));
    return { speak:'Из чего сделан предмет: '+it.w+'?', picture:it.e, pictureWord:cap(it.w),
      prompt:'Из чего это сделано?', options:opts.map(o=>({t:o,cls:'text'})), answer:opts.indexOf(cap(it.ans)),
      hint:cap(it.w)+' сделан из материала: '+it.ans+'.' };
  };
};
GEN['world.safety']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(SAFETY); tries++; }while(used[it.q]&&tries<30); used[it.q]=1;
    const opts=shuffle(it.opts.slice());
    return { speak:it.q+' Что правильно?', picture:it.e, prompt:it.q,
      options:opts.map(o=>({t:o,cls:'long'})), answer:opts.findIndex(o=>o===it.ans),
      hint:'Правильно: '+it.ans+'.' };
  };
};

/* ---- чтение ---- */
function readPool(){ return state.diff==='лёгкий' ? READ_WORDS.filter(w=>w.w.length<=4) : READ_WORDS; }
GEN['read.wordPic']=function(){
  const pool=readPool(), used={};
  return function(){
    let it,tries=0; do{ it=pick(pool); tries++; }while(used[it.w]&&tries<30); used[it.w]=1;
    const others=pickN(pool.filter(x=>x.e!==it.e), LV().opts-1);
    const opts=shuffle([it].concat(others));
    return { speak:'Прочитай слово: '+it.w+'. Какая это картинка?',
      prompt:'Прочитай:', big:it.w.split('').join(' · '),
      options:opts.map(o=>({t:o.e,cls:'emoji-opt'})), answer:opts.findIndex(o=>o.e===it.e),
      hint:'Это '+it.w.toLowerCase()+'.' };
  };
};
GEN['read.picWord']=function(){
  const pool=readPool(), used={};
  return function(){
    let it,tries=0; do{ it=pick(pool); tries++; }while(used[it.w]&&tries<30); used[it.w]=1;
    const others=pickN(pool.filter(x=>x.w!==it.w), LV().opts-1);
    const opts=shuffle([it].concat(others));
    return { speak:'Посмотри на картинку. Какое это слово?',
      picture:it.e, prompt:'Какое слово подходит?',
      options:opts.map(o=>({t:o.w.split('').join(' '),cls:'word-opt'})), answer:opts.findIndex(o=>o.w===it.w),
      hint:'Это '+it.w.toLowerCase()+'.' };
  };
};
GEN['read.syllables']=function(){
  const pool = state.diff==='лёгкий' ? SYL_WORDS.filter(w=>w.syl.length===2) : SYL_WORDS;
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(pool.length?pool:SYL_WORDS); tries++; }while(used[it.w]&&tries<30); used[it.w]=1;
    return { speak:'Собери слово из слогов: '+it.w+'.',
      prompt:'Собери слово из слогов', picture:it.e, pictureWord:'',
      answer:it.syl.slice(), tiles:shuffle(it.syl.slice()),
      hint:'Первый слог — «'+it.syl[0]+'». В слове '+it.syl.length+' '+((it.syl.length===1)?'слог':(it.syl.length<5?'слога':'слогов'))+'.' };
  };
};

/* ---- прописи (данные для раунда) ---- */
function traceLettersRound(n){
  const L=LV().trace;
  const out=[]; for(let i=0;i<n;i++) out.push(L[i%L.length]);
  return shuffle(out).slice(0,n);
}
/* ---- зарядка ---- */
GEN['health.warmup']=function(){
  let bag=shuffle(WARMUP), i=0;
  return function(){
    const s = (i>=bag.length) ? (bag=shuffle(WARMUP), i=0, bag[i++]) : bag[i++];
    return { emoji:s.e, text:s.t, sub:s.s, speak:s.s };
  };
};
GEN['health.eyes']=function(){
  let bag=shuffle(EYE_GAME), i=0;
  return function(){
    const s = (i>=bag.length) ? (bag=shuffle(EYE_GAME), i=0, bag[i++]) : bag[i++];
    return { emoji:s.e, text:s.t, sub:s.s, speak:s.s };
  };
};

/* ------------------------------ раунд ------------------------------ */
let R=null;
const QUESTIONS=5;
function clearRoundTimer(){ if(R && R._timer){ clearTimeout(R._timer); R._timer=null; } }
function isAudioPlaying(){
  if(curNeural && !curNeural.paused && !curNeural.ended) return true;
  if(curClipAudio && !curClipAudio.paused && !curClipAudio.ended) return true;
  try{ if(('speechSynthesis' in window) && window.speechSynthesis.speaking) return true; }catch(e){}
  return false;
}
function afterSpeech(cb, minMs){
  clearRoundTimer();
  const start=Date.now(), minDelay=minMs||900, maxWait=3800;
  const check=()=>{
    if(!R || R.finished) return;
    const elapsed=Date.now()-start;
    if(elapsed>=maxWait || (elapsed>=minDelay && !isAudioPlaying())){
      R._timer=setTimeout(()=>{ if(R && !R.finished) cb(); }, elapsed>=maxWait? 0 : 180);
      return;
    }
    R._timer=setTimeout(check, 80);
  };
  R._timer=setTimeout(check, minDelay);
}

function startGame(sub,g,islandId){
  clearRoundTimer(); stopNeural(); stopClip();
  $('#stage').onclick=null;
  /* дневное ограничение */
  if(state.day!==todayKey()){ state.day=todayKey(); state.dayRounds=0; state._extra=false; save(); }
  if(restPolicy()==='modal' && !state._extra){ showRest(); return; }

  const factory = GEN[g.gen] ? GEN[g.gen]() : null;
  R={ sub:sub, game:g, kind:g.kind, qs:[], i:0, results:[], stars:0, hints:0, perfect:0, got:null, max:QUESTIONS, finished:false, island:islandId||'' };
  $('#game-title').innerHTML=g.emoji+' '+g.title+' <small class="gt-sub">'+(g.pet?('👣 по методике Л. Г. Петерсон · '+sub.title):sub.title)+'</small>';
  /* если пришли с карты — назад ведём на островок, а не в общий список */
  const bh=$('#btn-home');
  if(bh) bh.textContent = islandId ? '← К островку' : '← Все игры';
  setMood('🙂');
  /* попугай Кеша летит только с островковыми заданиями */
  if(typeof parrotPal==='function') parrotPal(!!islandId);

  if(g.kind==='pairs'){ startPairs(); }
  else if(g.kind==='action'){
    for(let i=0;i<5;i++) R.qs.push(factory());
    R.max=5; renderAction();
  }
  else if(g.kind==='trace'){
    R.max=3;
    if(g.id==='petDict'){
      R.items=shuffle(DICTATIONS).slice(0,3).map(d=>({kind:'grid', d:d, title:d.name, speak:dictSpeak(d)}));
    }
    else if(g.id==='tracePath'){
      R.paths=shuffle(TRACE_PATTERNS).slice(0,3);
      R.items=R.paths.map(p=>({kind:'path', id:p.id, title:p.name, speak:p.speak}));
    } else {
      const ls=traceLettersRound(3);
      R.items=ls.map(l=>({kind:g.id==='letterWrite'?'write':'letter', letter:l, title:'буква '+l.toLowerCase(), speak:'Обведи букву '+l.toLowerCase()+'. Старательно, по пунктиру.'}));
      if(g.id==='letterWrite') R.items.forEach(it=>{ it.speak='Напиши букву '+it.letter.toLowerCase()+' самостоятельно, на память.'; });
    }
    R.idx=0; renderTrace();
  }
  else {
    for(let i=0;i<QUESTIONS;i++) R.qs.push(factory()); if(g.kind==='tiles') nextWordQuestion(); else nextQuestion();
  }
  renderProgress(); renderRoundStars();
  $('#btn-hint').style.display = (g.kind==='pairs') ? 'none':'';
  $('#btn-repeat').style.display = (g.kind==='pairs'||g.kind==='action') ? 'none':'';
  showView('game');
}

$('#btn-home').addEventListener('click',()=>{ clearRoundTimer(); stopNeural(); stopClip(); try{ window.speechSynthesis.cancel(); }catch(e){} setSpeakingUI(false); const fromJourney=!!(R&&R.island); if(R) R.finished=true; $('#stage').onclick=null; stopTrace(); if(fromJourney){ renderJourney(); showView('journey'); } else { renderHub(); showView('hub'); } });

function renderProgress(){
  const total = R.kind==='trace'?R.items.length:(R.kind==='pairs'?R.total:R.qs.length);
  let done = R.kind==='trace'?R.idx:(R.kind==='pairs'?R.matched:R.i);
  let html='';
  for(let i=0;i<total;i++){
    let cls='dot';
    if(i<done){ const v=R.results[i]; cls += (v===undefined || v===1) ? ' done' : ' half'; }
    else if(i===done){ cls += ' cur'; }
    html+='<span class="'+cls+'"></span>';
  }
  $('#progress').innerHTML=html;
}
function renderRoundStars(){ $('#round-stars').innerHTML='⭐'.repeat(R.stars)||'<span class="muted"></span>'; }

function currentSpeak(){
  if(!R) return '';
  if(R.kind==='trace') return R.items[R.idx] ? R.items[R.idx].speak : '';
  if(R.kind==='action') return R.qs[R.i] ? R.qs[R.i].speak : '';
  return R.qs[R.i] ? R.qs[R.i].speak : '';
}
$('#btn-repeat').addEventListener('click',()=>{ if(R) speak(currentSpeak(), R.sub && R.sub.id==='read'); });
$('#btn-hint').addEventListener('click',()=>{ if(!R) return; giveHint(); });

function giveHint(){
  if(R.kind==='choice'||R.kind==='sort'){
    const q=R.qs[R.i]; if(!q) return;
    R.hints++; if(R.qs && R.qs[R.i]) R.qs[R.i]._hint=true;
    speak(q.hint);
    $$('#stage .glow').forEach(x=>x.classList.remove('glow'));
    if(R.kind==='choice'){ const el=$$('#stage .opt')[q.answer]; if(el) el.classList.add('glow'); }
    else { const el=$('#stage .bin[data-id="'+ (q.item.cat) +'"]'); if(el) el.classList.add('glow'); }
    feedback('💡 '+q.hint,'hint');
  } else if(R.kind==='tiles'){
    const q=R.qs[R.i]; if(!q) return; R.hints++; if(R.qs && R.qs[R.i]) R.qs[R.i]._hint=true;
    const need=R.answerGot||0;
    const want=q.answer[need];
    $$('#stage .glow').forEach(x=>x.classList.remove('glow'));
    const el=$$('#stage .tile').filter(t=>!t.classList.contains('used') && t.dataset.v===want)[0];
    if(el) el.classList.add('glow');
    speak(q.hint); feedback('💡 '+q.hint,'hint');
  } else if(R.kind==='trace'){
    R.hints++; if(R.qs && R.qs[R.i]) R.qs[R.i]._hint=true; speak(R.items[R.idx].speak);
    if(R.items[R.idx].kind==='write'){ showTraceGuide(); }
  } else if(R.kind==='action'){
    speak(R.qs[R.i].speak);
  }
}

/* ---------- обычный выбор ---------- */
/* Рамка задания: заголовок-подсказка, вопрос, картинка-стимул, варианты.
   Так ребёнку сразу видно, что надо сделать, а не только кнопки. */
function qKicker(chip, extra){
  return '<div class="q-kicker"><span class="kq">'+chip+'</span>'+
         (extra?'<span class="kq kq-soft">'+extra+'</span>':'')+'</div>';
}
function qStim(inner){
  return inner ? '<div class="q-stim">'+inner+'</div>' : '';
}
function optionsHtml(q){
  if(!q.options) return '';
  /* каждый вариант подписан номером (1. 2. 3. 4.) — так удобно ссылаться
     на варианты голосом и нажимать цифры на клавиатуре */
  return '<div class="options">'+q.options.map((o,i)=>
    '<button class="opt '+(o.cls||'')+'" data-i="'+i+'"><span class="opt-num">'+(i+1)+'</span>'+
    (o.html!==undefined?o.html:o.t)+
    (o.label?'<span class="opt-label">'+o.label+'</span>':'')+
    '<span class="opt-tap">нажми</span></button>').join('')+'</div>';
}
function nextQuestion(){
  R.i = R.results.length;
  if(R.i>=R.qs.length){ finishRound(); return; }
  const q=R.qs[R.i]; q._tried=false; q._hint=false;
  const stim=[];
  if(q.picture) stim.push('<div class="q-picture">'+q.picture+(q.pictureWord?'<div class="q-pw">'+q.pictureWord+'</div>':'')+'</div>');
  if(q.big)     stim.push('<div class="q-big">'+q.big+'</div>');
  if(q.promptHtml) stim.push(q.promptHtml);
  if(q.item){
    /* без значка показываем саму букву крупно: ребёнок читает её, а не гадает по картинке */
    stim.push('<div class="sort-item'+(q.item.emoji?'':' letter-only')+'">'+
      (q.item.emoji?'<span class="si-emoji">'+q.item.emoji+'</span>':'')+
      '<span class="si-letter">'+q.item.t+'</span></div>');
  }
  /* вопрос всегда виден текстом: если генератор дал только озвучку, показываем её */
  const question = q.prompt || q.speak || R.game.title;
  let html = qKicker('Вопрос '+(R.i+1)+' из '+R.qs.length, R.game.title);
  html += '<div class="q-prompt">'+question+'</div>';
  html += qStim(stim.join(''));
  if(q.bins){
    html+='<div class="bins">'+q.bins.map(b=>'<button class="bin'+(b.tone?(' tone-'+b.tone):'')+'" data-id="'+b.id+'"><span class="bin-emoji">'+b.emoji+'</span>'+b.label+'</button>').join('')+'</div>';
  }
  html += optionsHtml(q);
  $('#stage').innerHTML='<div class="q-card">'+html+'</div>';
  feedback('Выбери правильный вариант — ошибиться не страшно','soft');
  renderProgress();
  if(q.memorize){ startMemorize(q); } else { speak(q.speak || question); }
}

$('#stage').addEventListener('click',e=>{
  if(!R||R.finished) return;
  if(e.target.closest('.q-stim') && !e.target.closest('button')){
    const sp=currentSpeak(); if(sp) speak(sp, R.sub && R.sub.id==='read'); return;
  }
  const opt=e.target.closest('.opt');
  if(opt && R.kind==='choice'){ answerChoice(+opt.dataset.i, opt); return; }
  const bin=e.target.closest('.bin');
  if(bin && R.kind==='sort'){ answerSort(bin); return; }
  const tile=e.target.closest('.tile');
  if(tile && R.kind==='tiles'){ tileAdd(tile); return; }
  const cell=e.target.closest('.cell.filled');
  if(cell && R.kind==='tiles'){ tileBack(cell); return; }
});
document.addEventListener('keydown',e=>{
  if(!R||R.finished||R.kind!=='choice') return;
  if(!document.getElementById('view-game').classList.contains('active')) return;
  const n=parseInt(e.key,10);
  if(n>=1&&n<=9){ const el=$$('#stage .opt')[n-1]; if(el) answerChoice(n-1, el); }
});

function answerChoice(i,el){
  const q=R.qs[R.i];
  if(el.classList.contains('right')) return;
  if(i===q.answer){
    el.classList.add('right');
    $$('#stage .opt').forEach(o=>{ if(o!==el) o.classList.add('dim'); });
    sndOk();
    scoreQuestion(q);
    /* если у задания есть своё сообщение (например, исправление фразы
       в игре «Бывает — не бывает») — показываем и произносим его */
    const praise = q.goodMsg ? fmt(q.goodMsg) : fmt(pick(PRAISE));
    feedback('🎉 '+praise,'good');
    if(q.goodMsg){ speak(praise); } else { say('good', praise); }
    if(typeof parrotCheer==='function') parrotCheer();
    afterSpeech(nextQuestion, 900);
  } else {
    q._tried=true;
    el.classList.add('wrong','tried-wrong'); sndBad();
    setTimeout(()=>el.classList.remove('wrong'),600);
    if(!q._saidNear){ q._saidNear=true; say('near', fmt(pick(NEAR))); }
    feedback('🤔 '+fmt(pick(NEAR)),'soft'); setMood('🤔');
    if(typeof parrotNear==='function') parrotNear();
  }
}
function answerSort(bin){
  const q=R.qs[R.i];
  if(bin.classList.contains('right')) return;
  if(bin.dataset.id===q.item.cat){
    bin.classList.add('right'); sndOk(); scoreQuestion(q);
    feedback('🎉 '+fmt(pick(PRAISE)),'good'); say('good', fmt(pick(PRAISE)));
    if(typeof parrotCheer==='function') parrotCheer();
    afterSpeech(nextQuestion, 900);
  } else {
    q._tried=true; bin.classList.add('wrong'); sndBad();
    setTimeout(()=>bin.classList.remove('wrong'),600);
    if(!q._saidNear){ q._saidNear=true; say('near', fmt(pick(NEAR))); }
    feedback('🤔 '+fmt(pick(NEAR)),'soft'); setMood('🤔');
    if(typeof parrotNear==='function') parrotNear();
  }
}
function scoreQuestion(q){
  /* Щадящая шкала ответа: с первого раза — 1, после ошибки — 0.85, с подсказкой — 0.75.
     Звёздочка теперь за каждый верный ответ; если Кира сама исправила ошибку — ей сердечко. */
  const val = q._hint ? 0.75 : (q._tried ? 0.85 : 1);
  R.results.push(val);
  R.stars++;
  if(val===1){ R.perfect=(R.perfect||0)+1; sndStar(); setMood('😍'); sparkleBurst(8); }
  else if(q._tried){ state.hearts=(state.hearts||0)+1; sparkleBurst(4); setMood('🥰'); }
  renderProgress(); renderRoundStars();
  updateHeaderStats();
}

/* ---------- конструктор слова ---------- */
function nextWordQuestion(){
  R.i=R.results.length;
  if(R.i>=R.qs.length){ finishRound(); return; }
  const q=R.qs[R.i]; q._tried=false; q._hint=false;
  R.answerGot=0;
  let html = qKicker('Слово '+(R.i+1)+' из '+R.qs.length, 'нажми кубики по порядку');
  const stim=[];
  if(q.picture) stim.push('<div class="q-picture">'+q.picture+'</div>');
  if(q.prompt)  stim.push('<div class="q-prompt">'+q.prompt+'</div>');
  html += qStim(stim.join(''));
  html+='<div class="answer-line" id="answer-line"></div>';
  html+='<div class="tiles">'+q.tiles.map((t,i)=>'<button class="tile" data-v="'+t+'" data-k="'+i+'">'+t+'</button>').join('')+'</div>';
  $('#stage').innerHTML='<div class="q-card">'+html+'</div>';
  renderAnswerLine();
  feedback('Кубики — это буквы слова. Нажимай их по порядку, слово соберётся само','soft');
  renderProgress();
  speak(q.speak || q.prompt);
}
function renderAnswerLine(){
  const q=R.qs[R.i], line=$('#answer-line'); if(!q||!line) return;
  let html='';
  for(let i=0;i<q.answer.length;i++){
    html+= i<R.answerGot
      ? '<span class="cell filled" data-i="'+i+'">'+R.gotLetters[i]+'</span>'
      : '<span class="cell empty">·</span>';
  }
  line.innerHTML=html;
}
function tileAdd(tile){
  const q=R.qs[R.i]; if(!R.gotLetters) R.gotLetters=[];
  if(!q || tile.classList.contains('used') || R.answerGot>=q.answer.length) return;
  tile.classList.add('used'); tile.classList.remove('glow');
  R.gotLetters[R.answerGot]=tile.dataset.v;
  R.answerGot++;
  renderAnswerLine(); tone(520+80*R.answerGot,.09,'sine',.1,0);
  if(R.answerGot<q.answer.length){
    speak(String(tile.dataset.v||'').toLowerCase());
  }
  if(R.answerGot===q.answer.length){
    const ok=q.answer.every((L,i)=>R.gotLetters[i]===L);
    if(ok){
      const line=$('#answer-line'); if(line) line.classList.add('ok');
      sndOk(); scoreQuestion(q);
      feedback('🎉 '+cap(q.answer.join(''))+'! '+fmt(pick(PRAISE)),'good');
      speak(fmt(pick(PRAISE))+' Слово '+q.answer.join('').toLowerCase()+'.');
      if(typeof parrotCheer==='function') parrotCheer();
      afterSpeech(nextWordQuestion, 1000);
    } else {
      q._tried=true; sndBad();
      const line=$('#answer-line'); if(line) line.classList.add('shake-it');
      setTimeout(()=>{ if(line) line.classList.remove('shake-it'); },500);
      speak(fmt(pick(NEAR)));
      feedback('🤔 '+fmt(pick(NEAR)),'soft'); setMood('🤔');
      if(typeof parrotNear==='function') parrotNear();
      clearRoundTimer(); R._timer=setTimeout(()=>{
        if(!R || R.finished) return;
        $$('#stage .tile').forEach(t=>{ t.classList.remove('used'); t.classList.remove('glow'); });
        R.answerGot=0; R.gotLetters=[]; renderAnswerLine();
      },900);
    }
  }
}
function tileBack(cell){
  const i=+cell.dataset.i; const val=R.gotLetters[i];
  const tile=$$('#stage .tile').filter(t=>t.dataset.v===val && t.classList.contains('used')).pop();
  if(tile) tile.classList.remove('used');
  for(let k=i;k<R.answerGot;k++) R.gotLetters[k]=R.gotLetters[k+1];
  R.answerGot--; tone(440,.06,'sine',.07,0); renderAnswerLine();
}
/* ---------- pairs (память) ---------- */
function startPairs(){
  const n = state.diff==='лёгкий'?4:(state.diff==='средний'?5:6);
  const deck=shuffle(pickN(PAIRS_POOL,n).flatMap(e=>[e,e]));
  R.deck=deck; R.open=[]; R.matched=0; R.mistakes=0; R.total=n; R.lock=false;
  R.max=5;
  $('#stage').innerHTML='<div class="q-card">'+qKicker('Игра на память', n+' пар')
    +'<div class="q-prompt">Переворачивай карточки и находи одинаковые пары</div>'
    +'<div class="pairs">'+deck.map((e,i)=>
      '<div class="card" data-i="'+i+'"><div class="face back">❔</div><div class="face front">'+e+'</div></div>').join('')+'</div></div>';
  feedback('Найди '+n+' пар. Ошибок не бойся — карточки просто переворачиваются обратно','soft');
  renderProgress();
  speak('Игра на память. Открывай карточки и находили одинаковые. Всего пар — '+n+'.');
  $('#stage').onclick=ev=>{
    const c=ev.target.closest('.card'); if(!c||R.lock) return;
    const i=+c.dataset.i;
    if(c.classList.contains('open')||c.classList.contains('matched')) return;
    c.classList.add('open'); tone(600,.08,'sine',.08,0);
    R.open.push(i);
    if(R.open.length===2){
      R.lock=true;
      const [a,b]=R.open;
      if(R.deck[a]===R.deck[b]){
        clearRoundTimer(); R._timer=setTimeout(()=>{
          if(!R || R.finished) return;
          const cards=$$('#stage .card'); if(!cards[a]||!cards[b]) return;
          cards[a].classList.add('matched'); cards[b].classList.add('matched');
          R.matched++; sndOk(); R.stars=Math.min(5,n-Math.floor(R.mistakes/3));
          renderRoundStars(); renderProgress(); feedback('Пара! '+R.deck[a],'good');
          R.open=[]; R.lock=false;
          if(R.matched===R.total) finishPairs();
        },350);
      } else {
        R.mistakes++; sndBad();
        clearRoundTimer(); R._timer=setTimeout(()=>{
          if(!R || R.finished) return;
          const cards=$$('#stage .card'); if(cards[a]) cards[a].classList.remove('open'); if(cards[b]) cards[b].classList.remove('open');
          R.open=[]; R.lock=false; feedback('Не совпало. Запоминай, где какая карточка.','soft');
        },800);
      }
    }
  };
}
function finishPairs(){
  R.got=Math.max(1, 5 - R.mistakes*0.35);
  R.max=5;
  finishRound(true);
}

/* ---------- зарядка ---------- */
function renderAction(){
  R.i=R.results.length;
  if(R.i>=R.qs.length){ finishRound(); return; }
  const q=R.qs[R.i];
  $('#stage').innerHTML='<div class="q-card">'+qKicker('Шаг '+(R.i+1)+' из '+R.qs.length, 'зарядка')
    +'<div class="action-box"><span class="a-emoji">'+q.emoji+'</span><div class="a-text">'+q.text+'</div>'+
    '<div class="action-steps">'+q.sub+'</div></div>'+
    '<div class="action-next"><button class="btn primary" id="act-next">Готово, дальше ▶</button></div></div>';
  feedback('Сделай это движение, потом нажми «Готово»','soft');
  renderProgress();
  speak(q.speak);
  $('#act-next').onclick=()=>{ R.results.push(1); R.stars=Math.min(5,R.results.length); sndStar(); renderProgress(); renderRoundStars(); renderAction(); };
}

/* ---------- прописи ---------- */
let T=null;
function renderTrace(){
  const it=R.items[R.idx];
  if(!it){ finishRound(); return; }
  const head = it.kind==='grid'
    ? '<div class="q-prompt">📓 Диктант по клеточкам: «'+it.title+'» — веди линию по клеточкам</div><div class="dict-steps">'+dictSteps(it.d)+'</div>'
    : it.kind==='path'
    ? '<div class="q-prompt">〰️ '+it.title+'</div>'
    : '<div class="q-prompt">'+(it.kind==='write'?'✍️ Напиши сам: ':'✍️ Обведи по пунктиру: ')+'<b class="trace-head-letter">'+it.letter+'</b></div>';
  $('#stage').innerHTML='<div class="q-card">'+qKicker(
      (it.kind==='grid'?'Дорожка':(it.kind==='path'?'Узор':'Буква'))+' '+(R.idx+1)+' из '+R.items.length,
      it.kind==='write'?'на память':'по пунктиру')+
    '<div class="trace-wrap">'+head+
    '<canvas class="trace" id="trace-canvas" width="560" height="300"></canvas>'+
    '<div class="trace-tools">'+
      '<div class="trace-colors" aria-label="Цвет карандаша">'+
        ['#2f6fd0','#7a54d6','#2fa84f','#e84a7f'].map(col=>
          '<button type="button" class="trace-color'+((state.traceColor||'#2f6fd0')===col?' on':'')+'" data-c="'+col+'" style="background:'+col+'" aria-label="Выбрать цвет"></button>'
        ).join('')+
      '</div>'+
      '<button class="btn small" id="trace-clear">🧽 Стереть</button>'+
      '<button class="btn primary small" id="trace-done">Готово ✓</button>'+
      '<span class="trace-hint">Веди пальчиком или мышкой по пунктиру, не отрываясь</span>'+
    '</div></div></div>';
  feedback(it.kind==='write'?'Напиши букву на память — обводить не надо':'Веди линию по пунктиру, потом «Готово»','soft');
  renderProgress();
  setupTrace(it);
  speak(it.speak);
}
function setupTrace(it){
  const cv=$('#trace-canvas'); if(!cv) return;
  const W=560,H=300;
  const off=document.createElement('canvas'); off.width=W; off.height=H;
  const oc=off.getContext('2d');
  oc.fillStyle='#000';
  oc.textAlign='center'; oc.textBaseline='alphabetic';
  const top=80, bottom=250, marginX=60;
  const cx=(marginX+W)/2;
  if(it.kind==='grid'){
    oc.lineWidth=24; oc.strokeStyle='#000'; oc.lineCap='round'; oc.lineJoin='round';
    drawGridPath(oc, it.d);
  }
  else if(it.kind==='path'){
    oc.lineWidth=26; oc.strokeStyle='#000'; oc.lineCap='round'; oc.lineJoin='round';
    drawPattern(oc,it.id,W,H,top,bottom,marginX);
  } else {
    const size=(bottom-top)/0.72;
    oc.font='700 '+Math.floor(size)+'px "Segoe UI", Arial, sans-serif';
    oc.fillText(it.letter, cx, bottom-2);
  }
  const img=oc.getImageData(0,0,W,H).data;
  const mask=new Uint8Array(W*H); let maskCount=0;
  for(let p=3;p<img.length;p+=4){ if(img[p]>60){ const i=(p-3)/4; mask[i]=1; maskCount++; } }

  const ctx=cv.getContext('2d');
  cv.width=W; cv.height=H;
  T={ cv:cv, ctx:ctx, W:W, H:H, mask:mask, maskCount:maskCount, covered:new Uint8Array(W*H), coveredCount:0,
      drawn:0, onTrack:0, drawing:false, guide:false, color:(state.traceColor||'#2f6fd0'),
      it:it, top:top, bottom:bottom, marginX:marginX, cx:cx };
  paintTraceBase();
  drawGuide();

  const toXY=e=>{ const r=cv.getBoundingClientRect();
    const cxp=(e.touches?e.touches[0].clientX:e.clientX)-r.left;
    const cyp=(e.touches?e.touches[0].clientY:e.clientY)-r.top;
    return { x:cxp*(W/r.width), y:cyp*(H/r.height) }; };

  const down=e=>{ e.preventDefault(); ac(); T.drawing=true; const p=toXY(e); T.last=p; mark(p); strokeTo(p,p); };
  const move=e=>{
    if(!T.drawing) return;
    e.preventDefault();
    const p=toXY(e);
    strokeTo(T.last,p);
    const dist=Math.hypot(p.x-T.last.x, p.y-T.last.y);
    const steps=Math.max(1, Math.ceil(dist/4));
    for(let s=1; s<=steps; s++){
      mark({ x:T.last.x+(p.x-T.last.x)*s/steps, y:T.last.y+(p.y-T.last.y)*s/steps });
    }
    T.last=p;
  };
  const up=()=>{ T.drawing=false; };
  cv.addEventListener('pointerdown',down);
  cv.addEventListener('pointermove',move);
  cv.addEventListener('pointercancel',up);
  window.addEventListener('pointerup',up);
  window.addEventListener('pointercancel',up);
  T.off=[[cv,'pointerdown',down],[cv,'pointermove',move],[cv,'pointercancel',up],[window,'pointerup',up],[window,'pointercancel',up]];
  $$('.trace-color').forEach(btn=>btn.addEventListener('click',()=>{
    T.color=btn.dataset.c; state.traceColor=T.color; save();
    $$('.trace-color').forEach(b=>b.classList.toggle('on', b===btn));
  }));
  $('#trace-clear').onclick=()=>{ paintTraceBase(); drawGuide(); T.covered=new Uint8Array(W*H); T.coveredCount=0; T.drawn=0; T.onTrack=0; };
  $('#trace-done').onclick=()=>gradeTrace();
}
function paintTraceBase(){
  const {ctx,W,H,top,bottom,marginX}=T;
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,W,H);
  if(T.it.kind==='grid'){ drawPaper(ctx,W,H); return; }
  ctx.strokeStyle='#cfe0f5'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(16,top); ctx.lineTo(W-16,top); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16,bottom); ctx.lineTo(W-16,bottom); ctx.stroke();
  const mid=(top+bottom)/2;
  ctx.setLineDash([7,7]); ctx.strokeStyle='#e3e9f2';
  ctx.beginPath(); ctx.moveTo(16,mid); ctx.lineTo(W-16,mid); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle='#f3b6c2'; ctx.beginPath(); ctx.moveTo(marginX,18); ctx.lineTo(marginX,H-18); ctx.stroke();
  /* для «напиши сам» показываем очень бледную букву-образец: ребёнок видит, куда писать */
  if(T.it.kind==='write'){
    ctx.save(); ctx.globalAlpha=.14; ctx.fillStyle='#6b6480';
    ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    const size=(bottom-top)/0.72;
    ctx.font='700 '+Math.floor(size)+'px "Segoe UI", Arial, sans-serif';
    ctx.fillText(T.it.letter,(marginX+W)/2,bottom-2);
    ctx.restore();
  }
}
function drawGuide(){
  if(!T) return;
  const {ctx,W,mask,it,top,bottom,marginX}=T;
  if(it.kind==='write'){ return; }
  ctx.fillStyle='#c8c3d9';
  const step = it.kind==='path'?11:7;
  for(let y=0;y<T.H;y+=step){
    for(let x=0;x<W;x+=step){
      if(mask[y*W+x]){ ctx.beginPath(); ctx.arc(x,y,2.1,0,6.283); ctx.fill(); }
    }
  }
  /* зелёная точка-маячок, откуда удобнее начинать вести узор */
  if(it.kind==='path'){
    const x0=marginX+30, mid=(top+bottom)/2;
    const y0 = it.id==='wave'?mid : (it.id==='zigzag'?top+18 : bottom-24);
    ctx.save();
    ctx.fillStyle='#2fa84f'; ctx.beginPath(); ctx.arc(x0,y0,7,0,6.283); ctx.fill();
    ctx.strokeStyle='#ffffff'; ctx.lineWidth=2; ctx.stroke();
    ctx.restore();
  }
  T.guide=true;
}
function showTraceGuide(){ if(T) drawGuideSoft(); }
function drawGuideSoft(){
  if(!T) return;
  const {ctx,W,mask,it}=T;
  if(it.kind==='write'){
    /* подсказка: образец становится заметнее, но всё равно прозрачнее написанного */
    ctx.save(); ctx.globalAlpha=.42; ctx.fillStyle='#4b8ef1';
    const size=(T.bottom-T.top)/0.72;
    ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    ctx.font='700 '+Math.floor(size)+'px "Segoe UI", Arial, sans-serif';
    ctx.fillText(it.letter, T.cx, T.bottom-2);
    ctx.restore();
  } else drawGuide();
}
function strokeTo(a,b){
  const {ctx}=T;
  ctx.strokeStyle=(T&&T.color)||'#2f6fd0'; ctx.lineWidth=9; ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
}
function mark(p){
  const {W,H,mask,covered}=T;
  const r=9;
  T.drawn++;
  let near=false;
  const x0=Math.max(0,Math.floor(p.x-r-14)), x1=Math.min(W-1,Math.ceil(p.x+r+14));
  const y0=Math.max(0,Math.floor(p.y-r-14)), y1=Math.min(H-1,Math.ceil(p.y+r+14));
  for(let y=y0;y<=y1;y++){
    for(let x=x0;x<=x1;x++){
      const dx=x-p.x, dy=y-p.y, d2=dx*dx+dy*dy;
      if(d2>r*r) continue;
      const i=y*W+x;
      if(mask[i] && !covered[i]){ covered[i]=1; T.coveredCount++; }
    }
    /* рядом с буквой — проверяется ниже */
  }
  /* рядом с линией буквы? (в расширенной зоне) */
  const ax0=Math.max(0,Math.floor(p.x-r-16)), ax1=Math.min(W-1,Math.ceil(p.x+r+16));
  const ay0=Math.max(0,Math.floor(p.y-r-16)), ay1=Math.min(H-1,Math.ceil(p.y+r+16));
  outer:
  for(let y=ay0;y<=ay1;y++){
    for(let x=ax0;x<=ax1;x++){
      if(mask[y*W+x]){ near=true; break outer; }
    }
  }
  if(near) T.onTrack++;
}
function gradeTrace(){
  if(!T) return;
  const cov = T.maskCount? T.coveredCount/T.maskCount : 0;
  const acc = T.drawn? T.onTrack/T.drawn : 0;
  if(T.drawn<10){ feedback('Проведи линию по букве, потом нажми «Готово»','soft'); speak('Проведи по букве, потом нажми готово'); return; }
  /* прописи — не тест на аккуратность: если ребёнок провёл линию и нажал «Готово»,
     задание считается пройденным, а качество только добавляет звёздочки */
  R.traceDone=(R.traceDone||0)+1;
  const val = (cov>=0.5 && acc>=0.55)?1 : ((cov>=0.3 || acc>=0.8)?0.6:0);
  const what = (T.it.kind==='grid') ? 'линия' : (T.it.kind==='path' ? 'дорожка' : 'буква');
  const verb = (T.it.kind==='grid'||T.it.kind==='path') ? 'проведи' : 'обведи';
  R.results.push(val);
  if(val===1){
    R.stars++; R.perfect=(R.perfect||0)+1; sndOk(); confetti(30); setMood('😍');
    feedback('Отлично! '+cap(what)+' почти целиком — '+Math.round(cov*100)+'%','good');
    say('good', fmt(pick(PRAISE)));
  } else if(val>=0.6){
    /* неполная, но старательная линия — тоже звезда и сердечко за старание */
    R.stars++; state.hearts=(state.hearts||0)+1; sndStar(); sparkleBurst(5); setMood('🥰');
    feedback('Хорошо! Закрыто '+Math.round(cov*100)+'% '+what+'. Веди линию чуть плотнее — и будет отлично.','soft');
    speak('Неплохо! Давай ещё раз, старательно.');
  } else {
    tone(523,.16,'sine',.1,0); tone(659,.18,'sine',.09,.13); setMood('🙂');
    feedback('Получилось '+Math.round(cov*100)+'%. '+cap(verb)+' '+what+' ещё разок — у тебя получится!','soft');
    speak('Почти! Попробуй '+verb+' '+what+' ещё разок, '+dative(state.name)+'.');
  }
  renderProgress(); renderRoundStars(); updateHeaderStats();
  stopTrace();
  T=null;
  afterSpeech(()=>{
    R.idx++;
    if(R.idx>=R.items.length) finishRound();
    else renderTrace();
  }, 950);
}
function stopTrace(){
  if(!T||!T.off) return;
  T.off.forEach(o=>{ try{ o[0].removeEventListener(o[1],o[2]); }catch(e){} });
}

/* ---------- дорожки-узоры ---------- */
function drawPattern(c,id,W,H,top,bottom,marginX){
  const x0=marginX+30, x1=W-30, mid=(top+bottom)/2, amp=(bottom-top)/2-22;
  c.beginPath();
  if(id==='wave'){
    c.moveTo(x0,mid);
    for(let x=x0;x<=x1;x+=2){ const y=mid+Math.sin((x-x0)/34)*amp; c.lineTo(x,y); }
  } else if(id==='zigzag'){
    const steps=8, w=(x1-x0)/steps;
    c.moveTo(x0,top+18);
    for(let i=1;i<=steps;i++){ c.lineTo(x0+w*i, i%2? bottom-18 : top+18); }
  } else if(id==='loops'){
    const loops=5, w=(x1-x0)/loops;
    c.moveTo(x0,bottom-24);
    for(let i=0;i<loops;i++){
      const bx=x0+w*i;
      c.bezierCurveTo(bx+w*0.15, bottom-24-amp*1.4, bx+w*0.55, bottom-24-amp*1.9, bx+w*0.62, mid-amp*0.4);
      c.bezierCurveTo(bx+w*0.66, bottom-24-amp*0.2, bx+w*0.9, bottom-24, bx+w, bottom-24);
    }
  } else { /* hills — верхние горки */
    const n=4, w=(x1-x0)/n;
    c.moveTo(x0,bottom-24);
    for(let i=0;i<n;i++){
      const bx=x0+w*i;
      c.lineTo(bx+w*0.2,bottom-24);
      c.bezierCurveTo(bx+w*0.3,top+16, bx+w*0.7,top+16, bx+w*0.8,bottom-24);
      c.lineTo(bx+w,bottom-24);
    }
  }
  c.stroke();
}

/* ============================================================
    Щадящая система наград: наклейки трёх цветов, сердечки,
    сундучок сюрпризов и полка медалей
    ============================================================ */
const TIER_CLS={ common:'', rare:'tier-rare', legend:'tier-legend' };
const TIER_NAME={ common:'обычная наклейка 🏅', rare:'блестящая наклейка ✨ — редкая', legend:'сказочная наклейка 👑 — очень редкая' };
const TIER_HINT={ common:'обычная: за пятёрку или четвёрку',
                  rare:'блестящая: светится голубым ореолом — почти только за пятёрку',
                  legend:'сказочная: с золотым ореолом и радужным кольцом — почти только за чистый круг без ошибок' };
/* Пятёрка — наклейка всегда; четвёрка — часто; тройка — сердечки за старание.
   «Чистый» круг (без ошибок и подсказок) даёт блестящие и сказочные наклейки. */
function rollSticker(grade, clean){
  if(grade===3) return null;
  if(grade===4 && Math.random()>0.55) return null;
  const r=Math.random();
  let tier='common';
  if(grade===5){
    if(clean && r<0.28) tier='legend';
    else if(clean && r<0.65) tier='rare';
    else if(r<0.3) tier='rare';
  } else if(r<0.18) tier='rare';
  return { e:pick(STICKERS), tier:tier };
}

/* Сундучок открывается сам после каждой третьей пятёрки — всегда с сюрпризом */
const CHEST=[
  {e:'🎈', t:'Букет шариков!',           stars:4},
  {e:'🍭', t:'Сладкий сюрприз!',         stars:3},
  {e:'🦄', t:'Маленький единорог прискакал!', stars:5},
  {e:'🌟', t:'Звёздный дождик!',         stars:6},
  {e:'🌈', t:'Радуга — блестящая наклейка сверху!', stars:2, sticker:'rare'},
  {e:'🎀', t:'Бантик для Киры!',         stars:2, sticker:'rare'},
  {e:'👑', t:'Сказочная наклейка!',      stars:4, sticker:'legend'},
  {e:'🍓', t:'Ягодка за старание!',      stars:3},
  {e:'🐝', t:'Пчёлка принесла капельку мёда!', stars:3},
  {e:'💗', t:'Три сердечка за старание!', stars:1, hearts:3}
];
function bumpChest(){
  state.chestN=(state.chestN||0)+1;
  if(state.chestN<3) return null;
  state.chestN=0; state.chestOpens=(state.chestOpens||0)+1;
  const s=pick(CHEST);
  state.stars += (s.stars||0);
  if(s.hearts) state.hearts=(state.hearts||0)+s.hearts;
  if(s.sticker) state.stickers.push({ e:pick(STICKERS), tier:s.sticker });
  return s;
}

/* ---------- медали: их нельзя потерять, они остаются навсегда ---------- */
function n5(s){ return s.grades.filter(g=>g.grade===5).length; }
function nClean(s){ return s.grades.filter(g=>g.clean).length; }
function playedSubject(s, sid, min){
  const title=(SUBJECTS.filter(x=>x.id===sid)[0]||{}).title||'';
  return s.grades.some(g=>g.grade>=(min||1) && (g.sid===sid || g.subject===title));
}
const MEDALS=[
  {id:'first5',   e:'🌟', t:'Первая пятёрка',        d:'{name} получила первую пятёрку',              tier:'common', ok:s=>n5(s)>=1},
  {id:'five5',    e:'🏅', t:'Пять пятёрок',          d:'В дневнике 5 пятёрок',                      tier:'common', ok:s=>n5(s)>=5},
  {id:'ten5',     e:'🥇', t:'Десять пятёрок',        d:'В дневнике 10 пятёрок',                     tier:'rare',   ok:s=>n5(s)>=10},
  {id:'twenty5',  e:'🏆', t:'Двадцать пятёрок',      d:'В дневнике 20 пятёрок',                     tier:'legend', ok:s=>n5(s)>=20},
  {id:'clean',    e:'💎', t:'Без единой ошибки',     d:'Круг заданий без ошибок и без подсказок',   tier:'rare',   ok:s=>nClean(s)>=1},
  {id:'clean5',   e:'👑', t:'Пять чистых кругов',    d:'5 кругов без ошибок',                       tier:'legend', ok:s=>nClean(s)>=5},
  {id:'streak3',  e:'🔥', t:'Три дня подряд',        d:'Занимается 3 дня подряд',                   tier:'common', ok:s=>(s.streak||0)>=3},
  {id:'streak7',  e:'🔥', t:'Целая неделя занятий',  d:'Занимается 7 дней подряд',                  tier:'rare',   ok:s=>(s.streak||0)>=7},
  {id:'stars30',  e:'⭐', t:'30 звёздочек',          d:'В копилке 30 звёздочек',                    tier:'common', ok:s=>s.stars>=30},
  {id:'stars100', e:'🌠', t:'100 звёздочек',         d:'В копилке 100 звёздочек',                   tier:'rare',   ok:s=>s.stars>=100},
  {id:'hearts20', e:'💗', t:'20 сердечек',           d:'За старание собрано 20 сердечек',           tier:'common', ok:s=>(s.hearts||0)>=20},
  {id:'fixer',    e:'🛠', t:'Исправляешь ошибки',    d:'Сама исправила ошибки в 5 кругах',          tier:'common', ok:s=>s.grades.filter(g=>g.grade>=4 && g.hints>0).length>=5},
  {id:'stickers8',e:'🏆', t:'8 наклеек',             d:'На стене 8 наклеек',                        tier:'common', ok:s=>s.stickers.length>=8},
  {id:'shiny',    e:'✨', t:'Блестящая наклейка',    d:'В коллекции есть блестящая наклейка',       tier:'rare',   ok:s=>s.stickers.some(x=>x.tier==='rare')},
  {id:'legend',   e:'🦄', t:'Сказочная наклейка',    d:'В коллекции есть сказочная наклейка',       tier:'legend', ok:s=>s.stickers.some(x=>x.tier==='legend')},
  {id:'chest',    e:'🎁', t:'Сундучок открыт',       d:'Три пятёрки открыли сундучок',              tier:'common', ok:s=>(s.chestOpens||0)>=1},
  {id:'chest3',   e:'🎁', t:'Три сундучка',          d:'Открыто 3 сундучка с сюрпризами',           tier:'rare',   ok:s=>(s.chestOpens||0)>=3},
  {id:'reader',   e:'📖', t:'Читательница',          d:'Чтение: оценка 4 или 5',                    tier:'common', ok:s=>playedSubject(s,'read',4)},
  {id:'mathgirl', e:'🔢', t:'Математичка',           d:'Математика: оценка 4 или 5',                tier:'common', ok:s=>playedSubject(s,'math',4)},
  {id:'writer',   e:'✍️', t:'Аккуратные буквы',      d:'Прописи и рука: оценка 4 или 5',            tier:'common', ok:s=>playedSubject(s,'write',4)},
  {id:'pet',      e:'👣', t:'По ступенькам Петерсон',d:'Игра по методике Петерсон: оценка 4 или 5', tier:'rare',   ok:s=>s.grades.some(g=>g.pet && g.grade>=4)},
  {id:'sport',    e:'🤸', t:'Зарядка-чемпион',       d:'Сыграны зарядка или гимнастика для глазок', tier:'common', ok:s=>playedSubject(s,'health',3)},
  {id:'allthemes',e:'🌈', t:'Все темы сыграны',      d:'{name} сыграла во всех разделах',             tier:'legend', ok:s=>SUBJECTS.every(sub=>playedSubject(s,sub.id,1))},
  {id:'isle1',  e:'⛵', t:'Первый островок',      d:'Открыт первый островок архипелага',        tier:'common', ok:s=>openedCountFor(s)>=1},
  {id:'isle5',  e:'🗺', t:'Пять островков',       d:'Открыто 5 островков маршрута',             tier:'rare',   ok:s=>openedCountFor(s)>=5},
  {id:'isleAll',e:'🏝️', t:'Весь архипелаг',      d:'Открыты все островки маршрута',            tier:'legend', ok:s=>islandList().length>0 && openedCountFor(s)>=islandList().length},
  {id:'top',    e:'👑', t:'Почти первоклассница',  d:'Достигла верхнего уровня',                  tier:'legend', ok:s=>levelInfo().cur.xp>=LEVELS[LEVELS.length-1].xp}
];
function medalById(id){ return MEDALS.filter(m=>m.id===id)[0]; }
function checkMedals(){
  const got=[];
  MEDALS.forEach(m=>{
    if(state.medals.indexOf(m.id)>=0) return;
    let ok=false; try{ ok=m.ok(state); }catch(e){ ok=false; }
    if(ok){ state.medals.push(m.id); got.push(m); }
  });
  if(got.length) save();
  return got;
}
function celebrateMedals(list){
  if(!list.length) return;
  list.forEach(m=> toast('Новая медаль: '+m.t+' — '+fmt(m.d), m.e, 'medal'));
  confetti(80); sndFanfare(); setMood('🥳');
  /* фраза — одна и та же всегда: нейро-голос знает её наизусть,
     название медали Кира читает в подсказке и на полке */
  speakLater(fmt('Новая медаль! Поздравляем, {name}!'));
}

