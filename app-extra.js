/* ============================================================
   app-extra.js — дополнения: уровни, блёстки, генераторы, запуск
   вынесено из app.js, порядок подключения важен
   ============================================================ */
'use strict';
/* ------------------------------ старт ------------------------------ */
function feedback(text,cls){
  const f=$('#feedback'); f.textContent=text; f.className='feedback '+(cls||'');
}
/* запуск программы — в самом конце файла, когда объявлены все данные */

/* ============================================================
   ДОПОЛНЕНИЕ: программа Петерсон, новые игры, уровни, блёстки
   ============================================================ */

/* ---------- уровни и опыт ----------
   Уровни наступают чаще и никогда не откатываются назад: опыт только растёт. */
const LEVELS=[
  {xp:0,    name:'🌱 Новенькая',            medal:'🌱'},
  {xp:25,   name:'🌸 Ученица',              medal:'🌸'},
  {xp:60,   name:'💗 Хорошая ученица',      medal:'💗'},
  {xp:110,  name:'⭐ Звёздочка',            medal:'⭐'},
  {xp:180,  name:'🦄 Умница-единорог',      medal:'🦄'},
  {xp:260,  name:'🌈 Волшебница',           medal:'🌈'},
  {xp:360,  name:'👑 Почти первоклассница', medal:'👑'}
];
function levelInfo(){
  let cur=LEVELS[0], next=null, idx=0;
  for(let i=0;i<LEVELS.length;i++){ if(state.xp>=LEVELS[i].xp){ cur=LEVELS[i]; next=LEVELS[i+1]||null; idx=i; } }
  return {cur:cur, next:next, idx:idx};
}
function yesterdayKey(){ const d=new Date(); d.setDate(d.getDate()-1); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function parseDay(k){ const p=String(k).split('-'); return new Date(Number(p[0]), Number(p[1])-1, Number(p[2])); }
function dayDiff(aKey,bKey){ return Math.round((parseDay(bKey)-parseDay(aKey))/86400000); }
function paintLevel(){
  const li=levelInfo();
  const nm=$('#level-name'), xpT=$('#level-xp'), fill=$('#xp-fill'), medal=$('#hero-medal');
  if(nm) nm.textContent=li.cur.name+' · уровень '+(li.idx+1)+' из '+LEVELS.length;
  if(medal) medal.textContent=li.cur.medal;
  if(li.next){
    const span=li.next.xp-li.cur.xp, done=state.xp-li.cur.xp;
    if(xpT) xpT.textContent=done+' / '+span+' XP · до «'+li.next.name+'»';
    if(fill){ fill.style.width=Math.max(3, Math.min(100, Math.round(done/span*100)))+'%'; fill.classList.remove('full'); }
  } else {
    if(xpT) xpT.textContent='Все уровни получены! '+state.xp+' XP';
    if(fill){ fill.style.width='100%'; fill.classList.add('full'); }
  }
}
function addXp(n, why){
  const before=levelInfo().cur;
  state.xp=(state.xp||0)+n;
  const after=levelInfo().cur;
  if(after.xp>before.xp){
    confetti(140); sndFanfare(); sparkleBurst(14);
    toast('Новый уровень: '+after.name+'! (+'+(after.xp-before.xp)+' XP)', '🎉');
    say('level', fmt('Новый уровень! Так держать, {name}!'));
    setMood('🤩');
  }
  paintLevel();
}
/* Щадящая серия дней: один день отдыха не сжигает серию, она «замораживается» на 🛡 */
function bumpStreak(){
  const k=todayKey();
  if(state.lastDay===k) return;
  if(!state.lastDay){ state.streak=1; state.streakGap=0; }
  else if(state.lastDay===yesterdayKey()){ state.streak=(state.streak||0)+1; state.streakGap=0; }
  else if(state.streakGap<1 && dayDiff(state.lastDay,k)<=2){
    state.streakGap=1;
    toast('Серия не сгорела: вчера '+state.name+' отдыхала 🛡 Серия '+(state.streak||1)+' дн.', '🔥');
  } else { state.streak=1; state.streakGap=0; }
  state.lastDay=k;
  if(state.streak>=3){ toast('Серия дней: '+state.streak+'! '+state.name+' занимается каждый день', '🔥'); }
  save();
}

/* ---------- тосты (мелкие приятные сообщения) ---------- */
function toast(text, emoji, cls){
  const box=$('#toasts'); if(!box) return;
  const t=document.createElement('div'); t.className='toast'+(cls?(' '+cls):'');
  t.innerHTML='<span>'+(emoji||'💗')+'</span> '+text;
  box.appendChild(t);
  setTimeout(()=>{ t.classList.add('out'); setTimeout(()=>t.remove(),400); }, 3600);
}

/* ---------- блёстки под курсором ---------- */
const SPK=['✨','💗','⭐','🌸','💫','🎀','🦋'];
let spkLast=0;
document.addEventListener('pointermove', e=>{
  if(!state.sparkles) return;
  if(document.hidden) return;
  const gap=window.KIRA_LOW_POWER?240:80;
  const now=Date.now(); if(now-spkLast<gap) return; spkLast=now;
  const box=$('#sparkles'); if(!box) return;
  const s=document.createElement('span'); s.className='spk'; s.textContent=SPK[rnd(SPK.length)];
  s.style.left=(e.clientX+(Math.random()*22-11))+'px';
  s.style.top=(e.clientY+(Math.random()*22-11))+'px';
  s.style.fontSize=(13+Math.random()*14)+'px';
  box.appendChild(s);
  setTimeout(()=>s.remove(),1000);
},{passive:true});
function sparkleBurst(n){
  if(!state.sparkles) return;
  const box=$('#sparkles'); if(!box) return;
  const cx=window.innerWidth/2, cy=window.innerHeight*0.42;
  for(let i=0;i<(n||10);i++){
    const s=document.createElement('span'); s.className='spk burst'; s.textContent=SPK[rnd(SPK.length)];
    s.style.left=(cx+(Math.random()*260-130))+'px';
    s.style.top=(cy+(Math.random()*180-90))+'px';
    s.style.fontSize=(16+Math.random()*18)+'px';
    box.appendChild(s);
    setTimeout(()=>s.remove(),1200);
  }
}

/* ---------- настроение Киры ---------- */
function setMood(em){
  const m=$('#mood'); if(!m) return;
  m.textContent=em;
  m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop');
}

/* ============================================================
   Генераторы: математика по программе Л. Г. Петерсон
   ============================================================ */
GEN['pet.signs']=function(){
  let n=0;
  return function(){
    const attrs=['цвет','форма','размер'];
    const attr=attrs[n%3]; n++;
    const shapes4=P_SHAPES.filter(s=>s!=='овал');
    const colKeys=Object.keys(P_COLORS);
    let group, odd;
    if(attr==='цвет'){
      const col=pick(colKeys), sh=pickN(shapes4,4);
      group=[{shape:sh[0],color:col,big:true},{shape:sh[1],color:col,big:true},{shape:sh[2],color:col,big:true}];
      odd={shape:sh[3],color:pick(colKeys.filter(c=>c!==col)),big:true};
    } else if(attr==='форма'){
      const sh=pick(shapes4), cols=pickN(colKeys,4);
      group=[{shape:sh,color:cols[0],big:true},{shape:sh,color:cols[1],big:true},{shape:sh,color:cols[2],big:true}];
      odd={shape:pick(shapes4.filter(s=>s!==sh)),color:cols[3],big:true};
    } else {
      const sh=pickN(shapes4,4), col=pick(colKeys);
      group=[{shape:sh[0],color:col,big:true},{shape:sh[1],color:col,big:true},{shape:sh[2],color:col,big:true}];
      odd={shape:sh[3],color:col,big:false};
    }
    const items=group.concat([odd]);
    const opts=shuffle(items);
    const attrD = attr==='цвет' ? 'цвету' : (attr==='форма' ? 'форме' : 'размеру');
    return { speak:'Смотри на фигурки. По признаку «'+attr+'» три фигурки подходят друг другу, а одна — не подходит. Нажми на лишнюю фигурку.',
      prompt:'Что лишнее по '+attrD+'?',
      options:opts.map(o=>({html:pSvg(o.shape,o.color,o.big?96:58), cls:'pic-opt'})), answer:opts.indexOf(odd),
      hint:'Сравни фигурки только по '+attrD+': у трёх он одинаковый, а у этой — другой.' };
  };
};
GEN['pet.group']=function(){
  let bag=[]; let i=0;
  const refill=()=>{
    const which=Math.random()<.5;
    const a=shuffle(PET_ROUND).slice(0,3).map(x=>({t:x.t, emoji:x.e, cat:'a'}));
    const b=shuffle(PET_SQUARE).slice(0,3).map(x=>({t:x.t, emoji:x.e, cat:'b'}));
    bag=shuffle(a.concat(b)); i=0;
  };
  refill();
  return function(){
    if(i>=bag.length) refill();
    const it=bag[i++];
    return { speak:'Куда положить предмет: '+it.t+'? Если он круглый, без уголков — в первую корзинку. Если у него 4 уголка — во вторую.',
      item:{t:it.t, cat:it.cat, emoji:it.emoji},
      bins:[{id:'a',label:'Круглое · без уголков',emoji:'⭕'},{id:'b',label:'С углами · 4 уголка',emoji:'🟦'}],
      hint:'У предмета «'+it.t+'» '+(it.cat==='a'?'форма круглая, уголков нет — первая корзинка':'форма квадратная или прямоугольная, 4 уголка — вторая корзинка')+'.' };
  };
};
GEN['pet.space']=function(){
  const used={};
  return function(){
    let row,tries=0;
    do{ row=pick(PET_ROWS); tries++; }while(used[row.join()]&&tries<20); used[row.join()]=1;
    const r=shuffle(row.slice());
    const kinds=['справа','слева','между'];
    const kind=pick(kinds);
    let answer, prompt, speak, optsIdx;
    const rowHtml='<div class="pet-row big">'+r.map(x=>'<span>'+x+'</span>').join('')+'</div>';
    if(kind==='между'){
      const s=rnd(r.length-2);
      answer=r[s+1];
      prompt='Кто стоит между '+r[s]+' и '+r[s+2]+'?';
      speak='Рассмотри ряд предметов. Кто стоит между '+r[s]+' и '+r[s+2]+'? Тот, кто стоит сразу после одного и сразу перед другим.';
    } else {
      const anchorIdx = kind==='справа' ? rnd(r.length-1) : 1+rnd(r.length-1);
      const anchor=r[anchorIdx];
      answer = kind==='справа' ? r[anchorIdx+1] : r[anchorIdx-1];
      /* объясняем, где «право» и «лево»: ряд на экране читают как стоящий перед нами */
      prompt='Кто стоит '+kind+' от '+anchor+'? Право и лево смотрим на экране: самая левая картинка — слева.';
      speak='Рассмотри ряд предметов. Кто стоит '+kind+' от '+anchor+'? Лево и право считаем на экране: вот самая левая картинка, вот самая правая.';
    }
    const opts=shuffle([answer].concat(pickN(r.filter(x=>x!==answer), 2)));
    return { promptHtml:rowHtml,
      prompt:prompt, speak:speak,
      options:opts.map(o=>({t:o,cls:'emoji-opt'})), answer:opts.indexOf(answer),
      hint:'Считаем глазами: вот '+r.join(' '), hintRow:r };
  };
};
GEN['pet.ordinal']=function(){
  return function(){
    const r=shuffle(pick(PET_ROWS).slice());
    const idx=rnd(r.length);
    const askNumber=Math.random()<.5;
    if(askNumber){
      const opts=shuffle([idx+1].concat(pickN([1,2,3,4,5,6].filter(x=>x!==idx+1),2)));
      return { promptHtml:'<div class="pet-row big">'+r.map(x=>'<span>'+x+'</span>').join('')+'</div>',
        prompt:'Какой по счёту '+r[idx]+', если считать слева направо?',
        speak:'Какой по счёту предмет '+r[idx]+', если считать слева направо? Первый — это самый левый.',
        options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(idx+1),
        hint:'Считаем слева: '+r.map((x,i)=>(i+1)+'-'+x).join(',  ')+'.' };
    }
    const opts=shuffle([r[idx]].concat(pickN(r.filter(x=>x!==r[idx]),2)));
    return { promptHtml:'<div class="pet-row big">'+r.map((x,i)=>'<span>'+(i===idx?'👉':'')+x+'</span>').join('')+'</div>',
      prompt:'Кто стоит '+ordName(idx+1)+', если считать слева направо?',
      speak:'Кто стоит '+ordName(idx+1)+', если считать слева направо? Первый — это самый левый.',
      options:opts.map(o=>({t:o,cls:'emoji-opt'})), answer:opts.indexOf(r[idx]),
      hint:ordName(idx+1)+' в этом ряду — это '+r[idx]+'.' };
  };
};
function ordName(n){ return ['первым','вторым','третьим','четвёртым','пятым','шестым'][n-1]||('номер '+n); }
GEN['pet.neighbors']=function(){
  const max=state.diff==='лёгкий'?10:20;
  return function(){
    const n=2+rnd(max-3);
    const before=Math.random()<.5;
    const ans=before? n-1 : n+1;
    const cands=[before? n+1 : n-1, n+2, n-2, ans+2, ans-2].filter(v=>v>=1&&v<=max&&v!==ans);
    const uniq=[]; cands.forEach(v=>{ if(uniq.indexOf(v)<0) uniq.push(v); });
    const opts=shuffle([ans].concat(pickN(uniq,2)));
    const words=(before?'до':'после')+' числа '+n;
    const lo=Math.max(1,n-2), hi=Math.min(max,n+2);
    const line=[]; for(let v=lo;v<=hi;v++) line.push(v===n?'('+n+')':v);
    return { prompt:'Какое число живёт '+words+'?',
      promptHtml:'<div class="numline">'+(before?'<b>?</b> <span class="nn-arrow">→</span> <b>'+n+'</b>':'<b>'+n+'</b> <span class="nn-arrow">→</span> <b>?</b>')+'</div>',
      speak:'Какое число живёт '+words+'? '+n+(before?' минус 1':' плюс 1')+'.',
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(ans),
      hint:'Ряд рядом с '+n+': '+line.join(', ')+'. Стрелка '+(before?'идёт назад — это число перед '+n:'идёт вперёд — это число после '+n)+'. Числа от '+lo+' до '+hi+'.' };
  };
};
/* вариант ответа из трёх разных чисел (без повторов) */
function numOpts(ans, cands){
  const list=[ans];
  for(const c of cands){ if(list.length>=3) break; if(c>=0 && c!==ans && list.indexOf(c)<0) list.push(c); }
  let k=1;
  while(list.length<3){ const c=ans+k; if(c>0 && list.indexOf(c)<0) list.push(c); k++; }
  return shuffle(list);
}
GEN['pet.bonds']=function(){
  const max=state.diff==='лёгкий'?5:(state.diff==='средний'?7:10);
  return function(){
    const total=3+rnd(max-2);
    const a=1+rnd(total-2);
    const ans=total-a;
    const opts=numOpts(ans,[total, a, ans+1, ans+2, ans-1, ans+3]);
    const em=pick(COUNT_EMOJIS);
    return { prompt:'Сколько спряталось: '+total+' — это '+a+' и ещё сколько?',
      promptHtml:'<div class="bond"><span class="bwhole">'+total+'</span><span class="bplus">=</span><span class="bpart">'+a+'</span><span class="bplus">+</span><span class="bpart q">?</span></div>',
      speak:'Сколько спряталось? Число '+total+' — это '+a+' и ещё сколько?',
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(ans),
      hint:'Всего '+total+', видно '+a+', значит спряталось '+ans+'.' };
  };
};
GEN['pet.diff']=function(){
  const max=state.diff==='лёгкий'?6:(state.diff==='средний'?8:10);
  return function(){
    let a=2+rnd(max-1), b=1+rnd(a-1);
    const diff=a-b;
    const askMore=Math.random()<.7;
    const ansNum=diff;   /* и в вопросе «на сколько больше», и в вопросе «на сколько меньше» ответ — разница */
    /* обманки держим около разницы: без чисел a и b, иначе ответ виден на картинке */
    const opts=numOpts(diff,[diff+1,diff-1,diff+2,diff-2,diff+3]);
    const em=pick(COUNT_EMOJIS), em2=pick(COUNT_EMOJIS);
    return { promptHtml:'<div class="cmp"><div><b>'+a+'</b><br>'+em.repeat(a)+'</div><div><b>'+b+'</b><br>'+em2.repeat(b)+'</div></div>',
      prompt: askMore? 'На сколько '+a+' больше, чем '+b+'?' : 'На сколько '+b+' меньше, чем '+a+'?',
      speak: askMore? 'На сколько '+a+' больше, чем '+b+'?' : 'На сколько '+b+' меньше, чем '+a+'?',
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(ansNum),
      hint:'Считаем по одному: '+b+' из '+a+' убрали поровну — осталось '+diff+'. Значит '+a+' больше на '+diff+'.' };
  };
};
GEN['pet.parts']=function(){
  return function(){
    const shape=pick(['круг','квадрат']);
    const parts=Math.random()<.55?2:4;
    const colored=parts===4?1:1;
    const kind=state.diff==='лёгкий' ? 'parts' : (Math.random()<.6?'parts':'name');
    if(kind==='parts'){
      const opts=shuffle([parts].concat(pickN([2,3,4].filter(x=>x!==parts),2)));
      return { promptHtml:'<div class="shape-show">'+pDivided(shape,parts,'розовый',190)+'</div>',
        prompt:'На сколько равных частей разделили '+shape+'?',
        speak:'На сколько равных частей разделили '+shape+'? Части должны быть одинаковыми.',
        options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(parts),
        hint:'Посчитай одинаковые части: их '+parts+'.' };
    }
    const name=parts===2?'половина':'четверть';
    const opts=shuffle([name].concat(pickN(['целое','половина','четверть','три части'].filter(x=>x!==name),2)));
    return { promptHtml:'<div class="shape-show">'+pDivided(shape,parts,'розовый',190)+'</div>',
      prompt:'Как называется закрашенная часть '+shape+'а?',
      speak:'Как называется закрашенная часть '+shape+'а?',
      options:opts.map(o=>({t:o,cls:'long'})), answer:opts.indexOf(name),
      hint:'Закрашена '+name+' — одна из '+parts+' равных частей.' };
  };
};
GEN['pet.table']=function(){
  return function(){
    const shapes=pickN(P_SHAPES.filter(s=>s!=='овал'),3);
    const colors=pickN(Object.keys(P_COLORS),3);
    const cells=[];
    for(let r=0;r<3;r++) for(let c=0;c<3;c++) cells.push({shape:shapes[r], color:colors[c]});
    const missing=8;
    const answer=cells[missing];
    const wrong=[{shape:shapes[0],color:colors[2]},{shape:shapes[2],color:colors[0]},{shape:shapes[1],color:colors[1]}]
      .filter(x=>!(x.shape===answer.shape&&x.color===answer.color));
    const opts=shuffle([answer].concat(pickN(wrong,2)));
    return { promptHtml:'<div class="pet-table">'+cells.map((x,i)=>
        '<div class="pc'+(i===missing?' emptycell':'')+'">'+(i===missing?'❔':pSvg(x.shape,x.color,52))+'</div>').join('')+'</div>',
      prompt:'Какая фигура пропущена в волшебном квадрате?',
      speak:'Рассмотри волшебный квадрат: в каждой строчке все фигурки одной формы, а в каждой колонке — одного цвета. Какая фигурка пропущена?',
      options:opts.map(o=>({html:pSvg(o.shape,o.color,68),cls:'pic-opt'})), answer:opts.indexOf(answer),
      hint:'Пустая клеточка — в нижней строчке справа. По строчкам форма одна: '+shapes[2]+'. По колонкам цвет один: '+colors[2]+'. Значит, пропущена '+colors[2]+' '+shapes[2]+'.' };
  };
};
GEN['pet.measure']=function(){
  /* мерка всегда короче ленты и берётся по несколько раз: 2, 3, 4 или 5 раз.
     Лента не длиннее 10 клеток — иначе полоса не помещается на экране. */
  const steps=[[2,4],[2,6],[2,8],[2,10],[3,6],[3,9],[4,8],[5,10]];
  const kl=n=>(n===1?'клетка':(n<5?'клетки':'клеток'));
  return function(){
    const st=pick(steps), unit=st[0], total=st[1];
    const ans=total/unit;
    /* НЕ берём в варианты число клеток мерки и число клеток ленты:
       пятилетка тыкнет в то, что видит на картинке, а не отмерит. */
    const cands=[];
    for(let d=1; d<=4; d++){ [ans+d, ans-d].forEach(v=>{
      if(v>0 && v!==ans && v!==unit && v!==total && cands.indexOf(v)<0) cands.push(v);
    }); }
    const opts=shuffle([ans].concat(pickN(cands,2)));
    return { promptHtml:'<div class="ruler"><div class="ruler-strip" style="--cells:'+total+'"></div>'+
             '<div class="ruler-unit" style="--cells:'+unit+'">мерка = '+unit+' '+kl(unit)+'</div></div>',
      prompt:'Сколько раз мерка укладывается в розовую ленту?',
      speak:'Сколько раз мерка длиной в '+unit+' '+kl(unit)+' укладывается в ленту длиной в '+total+' '+kl(total)+'?',
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(ans),
      hint:'Отмеряй мерку по очереди, начиная с левого края ленты: '+Array.from({length:ans},(_,i)=>unit*(i+1)).join(', ')+'. Всего '+ans+' '+(ans===1?'раз':(ans<=4?'раза':'раз'))+'.' };
  };
};
GEN['pet.time']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(TIME_ORDER); tries++; }while(used[it.q]&&tries<30); used[it.q]=1;
    const opts=shuffle([it.a,it.b]);
    return { promptHtml:'<div class="cmp big">'+opts.map(x=>'<div>'+x+'</div>').join('')+'</div>',
      prompt:it.q, speak:it.q+' Нажми на то, что было раньше.',
      options:opts.map(o=>({t:o,cls:'emoji-opt big2'})), answer:opts.indexOf(it.ans),
      hint:'Сначала было '+it.ans+', потом — другое.' };
  };
};
GEN['pet.dictation']=function(){ return function(){ return null; }; };

/* ============================================================
   Генераторы: новые игры в остальных разделах
   ============================================================ */
GEN['abc.lastSound']=function(){
  const used={};
  return function(){
    /* берём только слова, чья последняя буква уже пройдена в этом уровне сложности */
    const L=LV().letters;
    const pool=LAST_SOUND.filter(x=>L.indexOf(x.l)>=0);
    let it,tries=0; do{ it=pick(pool.length?pool:LAST_SOUND); tries++; }while(used[it.w]&&tries<30); used[it.w]=1;
    const otherLetters=[];
    pool.forEach(x=>{ if(x.l!==it.l && otherLetters.indexOf(x.l)<0) otherLetters.push(x.l); });
    LAST_SOUND.forEach(x=>{ if(otherLetters.length<LV().opts && x.l!==it.l && otherLetters.indexOf(x.l)<0) otherLetters.push(x.l); });
    const others=pickN(otherLetters, LV().opts-1);
    const opts=shuffle([it.l].concat(others));
    return { picture:it.e, pictureWord:cap(it.w), prompt:'Последняя буква в слове:',
      speak:'Послушай слово '+it.w+'. Какая буква стоит в конце?',
      options:opts.map(o=>({t:o,cls:'big-letter'})), answer:opts.indexOf(it.l),
      hint:'Слово «'+cap(it.w)+'» заканчивается на «'+it.l.toLowerCase()+'».' };
  };
};
GEN['abc.lookalike']=function(){
  const used={};
  return function(){
    /* обе буквы пары должны быть пройдены в текущем уровне */
    const L=LV().letters;
    const pool=LOOKALIKE.filter(p=>L.indexOf(p.a)>=0 && L.indexOf(p.b)>=0);
    let it,tries=0; do{ it=pick(pool.length?pool:LOOKALIKE); tries++; }while(used[it.a+it.b]&&tries<30); used[it.a+it.b]=1;
    const flip=Math.random()<.5;
    const target=flip?it.b:it.a, twin=flip?it.a:it.b;
    /* показываем обе буквы строчными — так ребёнок узнаёт их так же, как в азбуке */
    const opts=shuffle([target, twin].map(x=>x.toLowerCase()));
    return { prompt:'Найди букву «'+target.toLowerCase()+'» — она похожа на «'+twin.toLowerCase()+'», но это не она!',
      speak:'Найди букву «'+target.toLowerCase()+'». Рядом есть очень похожая буква — будь внимательна.',
      options:opts.map(o=>({t:o,cls:'big-letter'})), answer:opts.indexOf(target.toLowerCase()),
      hint:'Нужная буква «'+target.toLowerCase()+'» — вот эта, а «'+twin.toLowerCase()+'» — похожая, но не она.' };
  };
};
GEN['math.angles']=function(){
  /* число углов есть у каждой фигуры из SHAPES — включая новые ромб,
     пятиугольник и шестиугольник из тетрадей Петерсон */
  const ANG={'круг':0,'квадрат':4,'треугольник':3,'прямоугольник':4,'овал':0,
             'ромб':4,'пятиугольник':5,'шестиугольник':6};
  return function(){
    const sh=pick(SHAPES);
    const n=ANG[sh.n];
    const opts=shuffle([n].concat(pickN([1,2,3,4,5,6,0].filter(x=>x!==n),2)));
    return { promptHtml:'<div class="shape-show">'+sh.svg+'</div>',
      prompt:'Сколько у фигуры «'+sh.n+'» углов?',
      speak:'Сколько у фигуры '+sh.n+' углов?',
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(n),
      hint: n===0?'У круга и у овала нет ни одного уголка — они округлые, края гладкие.':
            ('Это '+sh.n+'. В нём ровно '+n+' '+(n===1?'угол':(n<5?'угла':'углов'))+'. Считай уголки по краю фигуры.') };
  };
};
GEN['read.letterPos']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(LETTER_POS); tries++; }while(used[it.w+it.l]&&tries<30); used[it.w+it.l]=1;
    const opts=shuffle([it.pos].concat(pickN([1,2,3,4,5].filter(x=>x!==it.pos&&x<=it.w.length),2)));
    /* буквы в клеточках с номерами: ребёнок считает вслух 1, 2, 3… и сразу видит счёт */
    const cells=it.w.split('').map((c,i)=>'<b class="wc"><span class="wc-num">'+(i+1)+'</span>'+c+'</b>').join('');
    return { promptHtml:'<div class="word-cells">'+cells+'</div>',
      prompt:'На котором месте стоит буква «'+it.l+'»? Считай буквы слева направо.',
      speak:'Прочитай слово '+it.w+'. На котором месте стоит буква '+it.l.toLowerCase()+'?',
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(it.pos),
      hint:'Считаем слева направо: '+it.w.split('').map((c,i)=>(i+1)+') '+c).join(', ')+
           ' — буква «'+it.l.toLowerCase()+'» стоит на месте '+it.pos+'.' };
  };
};
GEN['world.jobs']=function(){
  const used={};
  return function(){
    let it,tries=0; do{ it=pick(JOBS); tries++; }while(used[it.who]&&tries<30); used[it.who]=1;
    const opts=shuffle(it.opts.slice());
    return { picture:it.e, pictureWord:cap(it.who), prompt:it.q,
      speak:it.q, options:opts.map(o=>({t:o,cls:'long'})), answer:opts.indexOf(it.ans),
      hint:cap(it.who)+' '+it.ans+'.' };
  };
};
GEN['world.transport']=function(){
  let bag=[], i=0;
  const refill=()=>{
    const a=shuffle(TRANSPORT_GROUND).slice(0,3).map(x=>({t:x.t, emoji:x.e, cat:'a'}));
    const b=shuffle(TRANSPORT_AIR).slice(0,3).map(x=>({t:x.t, emoji:x.e, cat:'b'}));
    const c=shuffle(TRANSPORT_WATER).slice(0,3).map(x=>({t:x.t, emoji:x.e, cat:'c'}));
    bag=shuffle(a.concat(b).concat(c)); i=0;
  };
  refill();
  const where=cat => cat==='a'?'ездит по земле':(cat==='b'?'летает по воздуху':'плывёт по воде');
  return function(){
    if(i>=bag.length) refill();
    const it=bag[i++];
    return { speak:'Где ездит '+it.t+'? По земле, по воздуху или по воде — нажми на нужную корзинку.',
      prompt:'Где ездит этот транспорт?',
      item:{t:it.t, cat:it.cat, emoji:it.emoji},
      bins:[{id:'a',label:'По земле',emoji:'🛣️'},{id:'b',label:'По воздуху',emoji:'🌤️'},{id:'c',label:'По воде',emoji:'🌊'}],
      hint:cap(it.t)+' '+where(it.cat)+'.' };
  };
};
GEN['logic.countShapes']=function(){
  return function(){
    const d=makeCountShapes();
    const opts=shuffle([d.n].concat(pickN([d.n+1,d.n+2,d.n-1,d.n-2].filter(v=>v>0&&v!==d.n),2)));
    return { promptHtml:'<div class="pet-row big mixed">'+d.row.map(x=>'<span>'+x.g+'</span>').join('')+'</div>',
      prompt:'Сколько тут фигурок «'+d.target+'»?',
      speak:'Считаем только то, что называется «'+d.target+'». Сколько таких фигурок?',
      options:opts.map(o=>({t:String(o),cls:'text'})), answer:opts.indexOf(d.n),
      hint:'Обведи глазами все '+d.plural+': их '+d.n+'.' };
  };
};
GEN['logic.memseq']=function(){
  const used={};
  return function(){
    let seq,tries=0; do{ seq=pick(SEQ_SETS); tries++; }while(used[seq.join()]&&tries<30); used[seq.join()]=1;
    const r=seq.slice();
    const pos=1+rnd(r.length-1);
    const answer=r[pos-1];
    const opts=shuffle([answer].concat(pickN(r.filter(x=>x!==answer),2)));
    return { memorize:r,
      promptHtml:'<div class="pet-row big seqrow">'+r.map(x=>'<span>'+x+'</span>').join('')+'</div>',
      prompt:'Какой предмет стоял '+ordName(pos)+'?',
      speak:'Запоминай порядок! ... А теперь: какой предмет стоял '+ordName(pos)+'?',
      options:opts.map(o=>({t:o,cls:'emoji-opt'})), answer:opts.indexOf(answer),
      hint:'Порядок был такой: '+r.join(' ') };
  };
};

/* ============================================================
   Колесо игр, задание дня, «запомни порядок», диктант по клеточкам
   ============================================================ */
/* Опыт стал щедрее: каждый верный ответ даёт звёздочки, и оценка за старание тоже */
function xpForGrade(grade, stars){ return stars*2 + (grade===5?10:(grade===4?7:5)); }
function checkDaily(grade){
  const k=todayKey();
  if(!state.daily || state.daily.date!==k || !R || !R.game) return;
  if(state.daily.game===R.game.id && !state.daily.done){
    state.daily.done=true;
    state.stars+=3; state.hearts=(state.hearts||0)+1; addXp(8);
    toast('Задание дня выполнено! +3 ⭐ и сердечко 💗 сверху', '💗');
    confetti(70); sparkleBurst(10);
    save(); updateHeaderStats();
  }
}
function hashStr(s){ let h=7; for(let i=0;i<s.length;i++){ h=(h*31+s.charCodeAt(i))>>>0; } return h; }
function dailyGame(){
  const k=todayKey();
  if(!state.daily || state.daily.date!==k || !state.daily.game || !gameOf(state.daily.game)){
    const all=allGames();
    state.daily={date:k, game:all[hashStr(k)%all.length].g.id, done:false};
    save();
  }
  return gameOf(state.daily.game);
}
function renderQuick(){
  const box=$('#quick-row'); if(!box) return;
  const dg=dailyGame();
  const done=state.daily && state.daily.date===todayKey() && state.daily.done;
  const shinies=(state.stickers||[]).filter(s=>s.tier==='rare').length;
  const legends=(state.stickers||[]).filter(s=>s.tier==='legend').length;
  const toChest=Math.max(0, 3-(state.chestN||0));
  const nx=nextIsland();
  box.innerHTML=
    '<div class="qcard wheel-card">'+
      '<div class="qcard-emoji wheel-emoji">🎡</div>'+
      '<div class="qcard-body">'+
        '<h3>Кручу-верчу — какую игру?</h3>'+
        '<div class="wheel-strip"><span class="wheel-now" data-id="">нажми «Крутить»</span></div>'+
        '<div class="qcard-btns"><button class="btn primary small" id="btn-wheel">🎡 Крутить!</button> '+
        '<button class="btn small hidden" id="btn-wheel-go">Играть ▶</button></div>'+
      '</div>'+
    '</div>'+
    '<div class="qcard daily-card'+(done?' done':'')+'">'+
      '<div class="qcard-emoji">'+(done?'✅':(dg?dg.emoji:'🎀'))+'</div>'+
      '<div class="qcard-body">'+
        '<h3>Задание дня</h3>'+
        '<p class="qcard-line">'+(done
            ?state.name+' справилась! Бонус получен: ⭐⭐⭐ и 💗'
            :('Спрятана игра «'+(dg?dg.title:'—')+'» — за неё дают ещё 3 ⭐ и 💗'))+'</p>'+
        '<div class="qcard-btns">'+(done
            ?'<span class="chip stars">Бонус получен ⭐⭐⭐💗'
            :'<button class="btn primary small" id="btn-daily">💗 Играть</button>')+'</div>'+
      '</div>'+
    '</div>'+
    '<div class="qcard journey-card">'+
      '<div class="qcard-emoji">'+(islandList().length?((nx||{isl:{emoji:'🏝️'}}).isl.emoji):'🏝️')+'</div>'+
      '<div class="qcard-body">'+
        '<h3>🧭 Путешествие</h3>'+
        '<p class="qcard-line">Открыто <b>'+openedCount()+' из '+islandList().length+'</b> островков'+
        (nx?(', плыть к: <b>«'+nx.isl.name+'»</b>'):', весь архипелаг открыт! 👑')+'</p>'+
        '<div class="qcard-btns"><button class="btn primary small" id="btn-to-journey">⛵ В путь!</button></div>'+
      '</div>'+
    '</div>'+
    '<div class="qcard collect-card">'+
      '<div class="qcard-emoji">🏆</div>'+
      '<div class="qcard-body">'+
        '<h3>Коллекция '+state.name+'</h3>'+
        '<p class="qcard-line">Наклеек <b>'+state.stickers.length+'</b> (✨ '+shinies+', 👑 '+legends+'), '+
        'медалей <b>'+(state.medals||[]).length+' из '+MEDALS.length+'</b>, сердечек <b>'+(state.hearts||0)+'</b>. '+
        (toChest>0?('До сундучка 🎁: ещё '+toChest+'.'):'Сундучок 🎁 готов!')+'</p>'+
        '<div class="qcard-btns"><button class="btn small" id="btn-to-diary">📔 Дневник</button></div>'+
      '</div>'+
    '</div>';
  const bw=$('#btn-wheel'); if(bw) bw.addEventListener('click',()=>{ ac(); spinWheel(); });
  const bd=$('#btn-daily'); if(bd) bd.addEventListener('click',()=>{ ac(); const g=dailyGame(); if(g) startGame(subjectOf(g.id), g); });
  const btd=$('#btn-to-diary'); if(btd) btd.addEventListener('click',()=>{ ac(); renderDiary(); showView('diary'); });
  const btj=$('#btn-to-journey'); if(btj) btj.addEventListener('click',()=>{
    ac();
    const nx2=nextIsland();
    if(nx2){ /* есть куда плыть — сразу ныряем на островок */
      setFocusIsland(nx2.isl.id);
      journeyMode='island';
      renderJourney();
      showView('journey');
      const sec=$('#jisland .island'); if(sec) sec.classList.add('isle-enter');
    } else {       /* весь архипелаг открыт — показываем море */
      journeyMode='map';
      renderJourney();
      showView('journey');
    }
  });
}
function spinWheel(){
  const all=allGames();
  const nowEl=document.querySelector('.wheel-now'), goBtn=$('#btn-wheel-go'), wheelEm=document.querySelector('.wheel-emoji');
  const bw=$('#btn-wheel');
  if(!nowEl||!goBtn) return;
  nowEl.textContent='крутим…'; nowEl.dataset.id='';
  bw.classList.add('hidden'); goBtn.classList.add('hidden');
  let left=16+rnd(8), delay=60;
  const step=()=>{
    const g=all[rnd(all.length)].g;
    nowEl.textContent=g.emoji+' '+g.title;
    nowEl.dataset.id=g.id;
    if(wheelEm) wheelEm.textContent=g.emoji;
    tone(340+left*24,.05,'square',.04,0);
    left--;
    if(left>0){ delay*=1.09; setTimeout(step, delay); }
    else {
      goBtn.classList.remove('hidden'); bw.classList.remove('hidden');
      goBtn.onclick=()=>{ const gg=gameOf(nowEl.dataset.id); if(gg) startGame(subjectOf(gg.id), gg); };
      tone(880,.16,'sine',.12,0);
    }
  };
  step();
}

/* ---- запоминаем порядок (игра на внимание) ---- */
function startMemorize(q){
  const row=document.querySelector('#stage .seqrow');
  const opts=$$('#stage .opt');
  const wrap=document.querySelector('#stage .options');
  opts.forEach(o=>{ o.disabled=true; o.classList.add('pending'); });
  /* ответы прячем до закрытия карточек, чтобы не подсказывать и не отвлекать */
  if(wrap) wrap.classList.add('mem-wait');
  if(row) row.classList.add('mem-on');
  feedback('Запоминай порядок! 🔎','good');
  speak('Запоминай порядок: '+q.memorize.join(', ')+'. Запомнила? Сейчас я всё спрячу!');
  clearRoundTimer(); R._timer=setTimeout(()=>{
    if(!R || R.finished) return;
    if(row){ row.classList.add('mem-off'); row.innerHTML=q.memorize.map(()=>'<span class="hide">❔</span>').join(''); }
    if(wrap) wrap.classList.remove('mem-wait');  /* карточки закрылись — показываем ответы */
    opts.forEach(o=>{ o.disabled=false; o.classList.remove('pending'); });
    feedback('Вспомни: '+q.prompt,'soft');
    speak(q.prompt);
  }, 4200);
}

/* ---- графический диктант по клеточкам ---- */
const GRID={cell:34, ox:44, oy:16};
function gridXY(pt){ return [GRID.ox + pt[0]*GRID.cell, GRID.oy + pt[1]*GRID.cell]; }
function drawGridPath(c,d){
  const pts=d.pts, a=gridXY(pts[0]);
  c.beginPath(); c.moveTo(a[0],a[1]);
  for(let i=1;i<pts.length;i++){ const b=gridXY(pts[i]); c.lineTo(b[0],b[1]); }
  c.stroke();
}
function drawPaper(c,W,H){
  c.strokeStyle='#cfe3f7'; c.lineWidth=1;
  for(let x=GRID.ox%GRID.cell; x<W; x+=GRID.cell){ c.beginPath(); c.moveTo(x+0.5,0); c.lineTo(x+0.5,H); c.stroke(); }
  for(let y=GRID.oy%GRID.cell; y<H; y+=GRID.cell){ c.beginPath(); c.moveTo(0,y+0.5); c.lineTo(W,y+0.5); c.stroke(); }
  c.fillStyle='#ff8fb8';
  for(let x=GRID.ox; x<W; x+=GRID.cell){ for(let y=GRID.oy; y<H; y+=GRID.cell){ c.beginPath(); c.arc(x,y,1.5,0,6.283); c.fill(); } }
}
function dictMoves(d){
  const out=[];
  for(let i=1;i<d.pts.length;i++){
    const a=d.pts[i-1], b=d.pts[i];
    const dx=b[0]-a[0], dy=b[1]-a[1];
    const n=Math.abs(dx||dy);
    const word='на '+n+' '+(n===1?'клетку':(n<=4?'клетки':'клеток'));
    if(dx>0) out.push({ar:'→', w:'вправо '+word});
    else if(dx<0) out.push({ar:'←', w:'влево '+word});
    else if(dy>0) out.push({ar:'↓', w:'вниз '+word});
    else out.push({ar:'↑', w:'вверх '+word});
  }
  return out;
}
function dictSteps(d){ return dictMoves(d).map((m,i)=>'<span class="dstep"><b>'+(i+1)+'</b> '+m.ar+' '+m.w+'</span>').join(''); }
function dictSpeak(d){
  return 'Рисуем по клеточкам дорожку. Слушай инструкции: '+dictMoves(d).map(m=>m.w).join(', ')+'. Веди линию по клеточкам, не отрывая карандаш.';
}

/* ---- настройка блёсток ---- */
$('#set-sparkle').addEventListener('change',e=>{ state.sparkles=e.target.checked; save(); });

/* ============================================================
   Игры по книге Л. Г. Петерсон, Н. П. Холиной
   «Раз — ступенька, два — ступенька», часть 1 (data3.js).
   Каждое задание снято с конкретного занятия книги.
   ============================================================ */
function bBag(arr){ const bag=shuffle(arr.slice()); let i=0;
  return function(){ if(i>=bag.length){ i=0; } return bag[i++]; }; }
/* варианты-числа только в диапазоне lo..hi (чтобы на лесенке не появлялось «0») */
function bRangeOpts(ans, lo, hi){
  const cand=[]; for(let v=lo;v<=hi;v++){ if(v!==ans) cand.push(v); }
  return shuffle([ans].concat(shuffle(cand).slice(0,2)));
}
/* «Сколько пар?»: неправильные ответы держим рядом с верным (k±1, k±2) —
   так ребёнок именно считает пары, а не угадывает далёкое число */
function bPairsOpts(k){
  const cand=[]; [k+1,k-1,k+2,k-2].forEach(v=>{ if(v>=1&&v<=8&&v!==k) cand.push(v); });
  return shuffle([k].concat(shuffle(cand).slice(0,2)));
}
/* «Пропущенные цифры»: два набора-обманки, похожих на верный (сдвиг на 1 или на 2),
   чтобы вариант был один-единственный верный и при этом нечитаемый «на глаз» */
function bGapsAlts(good, mx){
  const txt=good.slice().sort((a,b)=>a-b).join(' и ');
  const shift=(arr,d)=>{
    const s=arr.map(v=>v+d);
    if(s.some(v=>v<1||v>mx)) return '';
    const t=s.sort((a,b)=>a-b).join(' и ');
    return t===txt?'':t;
  };
  const out=[];
  [1,-1,2,-2].forEach(d=>{ const t=shift(good,d); if(t && out.indexOf(t)<0) out.push(t); });
  return out.slice(0,2);
}
const B_PLURAL = {'круг':'круги','квадрат':'квадраты','треугольник':'треугольники','овал':'овалы','прямоугольник':'прямоугольники'};
const B_GENIT  = {'красный':'красного','синий':'синего','зелёный':'зелёного','жёлтый':'жёлтого',
                  'розовый':'розового','фиолетовый':'фиолетового','голубой':'голубого'};
const ORD_FEM = ['первая','вторая','третья','четвёртая','пятая','шестая','седьмая'];
function ordFem(n){ return ORD_FEM[n-1] || ('номер '+n); }

/* 1. «Четвёртый лишний» — зан. 7, 25, 27, 29 */
GEN['book.fourth']=function(){
  const next=bBag(B_FOURTH);
  return function(){
    const it=next(), order=shuffle([0,1,2,3]);
    return { speak:'Посмотри на четыре картинки. Три из них называют одним словом: '+it.g+'. Какая лишняя?',
      prompt:'Что лишнее? Три картинки — это '+it.g+'.',
      options:order.map(i=>({t:it.its[i], cls:'emoji-opt'})),
      answer:order.indexOf(it.odd),
      hint:'Лишняя картинка — '+it.its[it.odd]+': '+it.why+'.' };
  };
};

/* 2. «Что изменилось?» — зан. 4, 5, 8 */
GEN['book.changed']=function(){
  return function(){
    const attr=pick(B_ATTRS);
    const cols=pickN(Object.keys(P_COLORS),2);
    const shs=pickN(P_SHAPES.filter(s=>s!=='овал'),2);
    let s1=shs[0], c1=cols[0], big1=true, s2=s1, c2=c1, big2=true;
    if(attr==='цвет'){ c2=cols[1]; } else if(attr==='форма'){ s2=shs[1]; } else { big2=false; }
    const row='<div class="pet-row big seqrow"><span>'+pSvg(s1,c1,big1?96:58)+'</span>'+
              '<span class="ch-arrow">→</span><span>'+pSvg(s2,c2,big2?96:58)+'</span></div>';
    const os=shuffle(B_ATTRS.slice());
    return { promptHtml:row, prompt:'Что изменилось у фигурки?',
      speak:'Сравни две фигурки. Что в них изменилось: цвет, форма или размер?',
      options:os.map(o=>({t:o, cls:'text'})), answer:os.indexOf(attr),
      hint:'Было: '+s1+' '+c1+(big1?' большой':' маленький')+'. Стало: '+s2+' '+c2+(big2?' большой':' маленький')+
           '. Значит, изменилось: '+attr+'.' };
  };
};

/* 3. «Разложи по признаку» — зан. 8, 15 */
GEN['book.attr']=function(){
  return function(){
    const K=Object.keys(P_COLORS), byColor=Math.random()<.5;
    if(byColor){
      const c1=pick(K), c2=pick(K.filter(c=>c!==c1));
      const sa=pick(P_SHAPES), sb=pick(P_SHAPES.filter(s=>s!==sa));
      const bins=[{id:'a',emoji:pSvg(sa,c1,40)+pSvg(sb,c1,40),label:'все '+B_GENIT[c1]+' цвета'},
                  {id:'b',emoji:pSvg(sa,c2,40)+pSvg(sb,c2,40),label:'все '+B_GENIT[c2]+' цвета'}];
      const cat=Math.random()<.5?'a':'b';
      const col=(cat==='a')?c1:c2, sh=pick(P_SHAPES);
      return { prompt:'Клади в мешок так, чтобы в нём всё было ОДНОГО ЦВЕТА',
        speak:'Разложи фигурки по мешкам так, чтобы в мешке всё было одного цвета. В какой мешок положить '+col+' '+sh+'?',
        item:{cat:cat, t:col+' '+sh, emoji:pSvg(sh,col,66)}, bins:bins,
        hint:'Смотри на цвет, а не на форму: фигурка '+col+' '+sh+' — в мешок «'+bins[cat==='a'?0:1].label+'».' };
    }
    const s1=pick(P_SHAPES), s2=pick(P_SHAPES.filter(s=>s!==s1));
    const ca=pick(K), cb=pick(K.filter(c=>c!==ca));
    const bins=[{id:'a',emoji:pSvg(s1,ca,40)+pSvg(s1,cb,40),label:'все — '+B_PLURAL[s1]},
                {id:'b',emoji:pSvg(s2,ca,40)+pSvg(s2,cb,40),label:'все — '+B_PLURAL[s2]}];
    const cat=Math.random()<.5?'a':'b';
    const sh=(cat==='a')?s1:s2, col=pick(K);
    return { prompt:'Клади в мешок так, чтобы в нём всё было ОДНОЙ ФОРМЫ',
      speak:'Разложи фигурки по мешкам так, чтобы в мешке всё было одной формы. В какой мешок положить '+col+' '+sh+'?',
      item:{cat:cat, t:col+' '+sh, emoji:pSvg(sh,col,66)}, bins:bins,
      hint:'Смотри на форму, а не на цвет: это '+sh+' — в мешок «'+bins[cat==='a'?0:1].label+'».' };
  };
};

/* 4. «Какая фигура дальше?» — зан. 5, 21, 29 */
GEN['book.seq']=function(){
  return function(){
    const attr=pick(['цвет','форма','размер']);
    const cols=pickN(Object.keys(P_COLORS),2);
    const shs=pickN(P_SHAPES.filter(s=>s!=='овал'),2);
    const flipColor=o=>({shape:o.shape, color:o.color===cols[0]?cols[1]:cols[0], big:o.big});
    const flipShape =o=>({shape:o.shape===shs[0]?shs[1]:shs[0], color:o.color, big:o.big});
    const flipSize  =o=>({shape:o.shape, color:o.color, big:!o.big});
    const flip = attr==='цвет'?flipColor : (attr==='форма'?flipShape:flipSize);
    const seq=[{shape:shs[0], color:cols[0], big:true}];
    for(let i=1;i<3;i++) seq.push(flip(seq[i-1]));
    const ans=flip(seq[2]);
    let wrong=[flipColor(ans), flipShape(ans)];
    if(wrong[1].shape===ans.shape) wrong[1]=flipSize(ans);
    if(wrong[0].color===ans.color) wrong[0]=flipSize(ans);
    const all=shuffle([ans].concat(wrong));
    const row='<div class="pet-row big seqrow">'+seq.map(o=>'<span>'+pSvg(o.shape,o.color,o.big?78:50)+'</span>').join('')+
              '<span class="qmark">❔</span></div>';
    return { promptHtml:row, prompt:'Какая фигура будет следующей?',
      speak:'Посмотри на ряд фигур: что-то в них меняется по очереди. Какая фигура будет следующей?',
      options:all.map(o=>({html:pSvg(o.shape,o.color,o.big?82:54), cls:'pic-opt'})), answer:all.indexOf(ans),
      hint:'В этом ряду каждый раз меняется '+attr+'. Следующая фигура — '+ans.shape+' '+ans.color+(ans.big?' большой':' маленький')+'.' };
  };
};

/* 5. «Ступеньки» — зан. 6 */
function bStairs(n, mark){
  const stepW=54, stepH=40, padL=16, padB=14, padT=20;
  const W=padL+n*stepW+14, H=padT+n*stepH+padB;
  let out='';
  for(let i=0;i<n;i++){
    const y=H-padB-(i+1)*stepH, w=(i+1)*stepW;
    out+='<rect x="'+padL+'" y="'+y+'" width="'+w+'" height="'+stepH+'" fill="#fff0f6" stroke="#ff9bbd" stroke-width="3"/>'+
         '<text x="'+(padL+w-stepW/2)+'" y="'+(y+stepH/2+9)+'" text-anchor="middle" font-size="26" font-weight="700" fill="#b5527d">'+(i+1)+'</text>';
  }
  if(mark){ const i=mark-1, w=(i+1)*stepW;
    out+='<text x="'+(padL+w-stepW/2)+'" y="'+(H-padB-(i+1)*stepH-4)+'" text-anchor="middle" font-size="30">🐤</text>'; }
  return '<div class="pet-row"><svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'">'+out+'</svg></div>';
}
GEN['book.stairs']=function(){
  let n=0;
  return function(){
    const steps=4+(n%3); n++;
    const kind=pick(['who','top','jump']);
    if(kind==='who'){
      const m=1+rnd(steps);
      const os=bRangeOpts(m,1,steps);
      return { promptHtml:bStairs(steps,m), prompt:'На какой ступеньке сидит цыплёнок?',
        speak:'Ступеньки считают снизу вверх. На какой ступеньке сидит цыплёнок?',
        options:os.map(o=>({t:String(o),cls:'text'})), answer:os.indexOf(m),
        hint:'Считаем снизу: первая, вторая… цыплёнок на ступеньке '+m+'.' };
    }
    if(kind==='top'){
      const from=2+rnd(Math.min(3,steps-2));
      const ans=steps-from+1;
      const os=bRangeOpts(ans,1,steps);
      return { promptHtml:bStairs(steps,0), prompt:'Какая ступенька '+ordFem(from)+' сверху?',
        speak:'Ступеньки считают снизу, а теперь посчитай сверху. Какая ступенька '+ordFem(from)+' сверху?',
        options:os.map(o=>({t:String(o),cls:'text'})), answer:os.indexOf(ans),
        hint:'Считаем сверху: '+ordFem(1)+' — это '+steps+', '+ordFem(2)+' — '+(steps-1)+'… значит '+ordFem(from)+' сверху — это '+ans+'.' };
    }
    const a=1+rnd(steps-2), b=a+1+rnd(steps-a-1<1?1:steps-a-1);
    const diff=b-a;
    const os=bRangeOpts(diff,1,steps-1);
    return { promptHtml:bStairs(steps,0), prompt:'Сколько ступенек вверх от '+a+' до '+b+'?',
      speak:'Поднимемся по лесенке: сколько ступенек вверх нужно пройти от '+a+' до '+b+'?',
      options:os.map(o=>({t:String(o),cls:'text'})), answer:os.indexOf(diff),
      hint:'Считаем шажки: '+Array.from({length:diff},(_,i)=>a+i+1).join(', ')+'. Всего '+diff+' ступеньки вверх.' };
  };
};

/* 6. «Поставь знак» — зан. 29, 30 */
GEN['book.sign']=function(){
  return function(){
    const maxN=state.diff==='лёгкий'?5:(state.diff==='средний'?8:10);
    const eq=Math.random()<.3;
    let a=1+rnd(maxN), b=a;
    if(!eq){ b=1+rnd(maxN); if(b===a) b=(a%maxN)+1; }
    const sh=pick(P_SHAPES), col=pick(Object.keys(P_COLORS));
    const setOf=k=>'<span class="setrow">'+Array.from({length:k},()=>pSvg(sh,col,30)).join('')+'</span>';
    const row='<div class="cmp"><div>'+setOf(a)+'<b>'+a+'</b></div><div>'+setOf(b)+'<b>'+b+'</b></div></div>';
    let os, ans;
    if(eq){ os=['=','>','<']; ans='='; }
    else  { os=['>','<','=']; ans=(a>b)?'>':'<'; }
    return { promptHtml:row, prompt:'Какой знак нужно поставить?',
      speak:'Посчитай фигурки слева и справа. Какой знак нужно поставить: равно, больше или меньше?',
      options:os.map(o=>({t:o,cls:'sign'})), answer:os.indexOf(ans),
      hint: eq ? 'Фигурок одинаково: '+a+' и '+b+'. Значит, ставим знак «равно».'
               : 'Где фигурок больше — туда знак и открыт. Их больше там, где '+Math.max(a,b)+', значит нужен знак '+ans+'.' };
  };
};

/* 7. «Внутри и снаружи» — зан. 17 */
GEN['book.inside']=function(){
  const next=bBag(B_SCENES);
  const CX=190, CY=150, RX=100, RY=70, W=380, H=300, HALO=27, GAP=40;
  /* Каждый предмет ставим на фиксированном расстоянии от розовой границы:
     внутри или снаружи — всегда заметно, линия не «слипается» с картинкой. */
  const place=(it)=>{
    const a=Math.atan2(it.y-115, it.x-175);
    const localR=1/Math.sqrt(Math.pow(Math.cos(a)/RX,2)+Math.pow(Math.sin(a)/RY,2));
    const d=it.in ? (localR-GAP) : (localR+GAP);
    const x=Math.round(Math.max(34, Math.min(W-34, CX+d*Math.cos(a))));
    const y=Math.round(Math.max(38, Math.min(H-38, CY+d*Math.sin(a))));
    return {x:x, y:y};
  };
  return function(){
    const sc=next(), it=pick(sc.items);
    const pos=sc.items.map(o=>({e:o.e, t:o.t, in:o.in, p:place(o)}));
    const tgt=pos.filter(o=>o.t===it.t)[0];
    const W=380, H=260;
    const half=Math.round(it.t.length*7.9)+9;
    let lx=Math.max(half+4, Math.min(W-half-4, tgt.p.x));
    let below=tgt.p.y+40 <= H-10;
    let ly=below ? tgt.p.y+40 : tgt.p.y-34;
    let svg='<svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'">'+
      '<ellipse cx="'+CX+'" cy="'+CY+'" rx="'+RX+'" ry="'+RY+'" fill="#fff0f6" stroke="#e0245e" stroke-width="7"/>'+
      '<circle cx="'+tgt.p.x+'" cy="'+tgt.p.y+'" r="'+HALO+'" fill="#ffe6a6" stroke="#e0a100" stroke-width="3"/>'+
      pos.map(o=>'<text x="'+o.p.x+'" y="'+(o.p.y+10)+'" font-size="'+(o===tgt?31:26)+'" text-anchor="middle">'+o.e+'</text>').join('')+
      '<rect x="'+(lx-half)+'" y="'+(ly-15)+'" width="'+(half*2)+'" height="21" rx="9" fill="#ffffff" opacity=".86"/>'+
      '<text x="'+lx+'" y="'+ly+'" font-size="15" font-weight="700" fill="#7a3a52" text-anchor="middle">'+it.t+'</text>'+
      '</svg>';
    return { promptHtml:'<div class="pet-row">'+svg+'</div>'+
        '<div class="io-legend">🌸 Розовый овал — это граница, как заборчик. Смотрим, где предмет: <b>внутри</b> овала или <b>снаружи</b>.</div>',
      prompt:'Где '+it.t+' — внутри розовой линии или снаружи?',
      speak:'Посмотри на картинку: тут '+sc.name+'. Большая розовая линия — это граница, как заборчик. '+cap(it.t)+' стоит внутри этой линии или снаружи неё?',
      options:[{t:'Внутри линии', cls:'text'},{t:'Снаружи линии', cls:'text'}],
      answer:(tgt.in?0:1),
      hint: it.in ? 'Розовая линия обнимает «'+it.t+'» — он внутри овала, за линией.'
                  : '«'+it.t+'» стоит за розовой линией — он снаружи, вне овала.' };
  };
};

/* 8. «Линии: прямая, кривая, отрезок, луч, ломаная» — зан. 19–21 */
const B_LINE_HINT={'прямая':'Прямая идёт ровно-ровно, без изгибов, и у неё нет концов.',
  'отрезок':'Отрезок — это кусочек прямой: у него есть два конца (точки).',
  'луч':'У луча только один конец, а в другую сторону он идёт долго-долго.',
  'кривая':'Кривая линия изогнута, как дорожка или волна.',
  'ломаная':'Ломаная состоит из палочек-звеньев, которые поворачивают.'};
GEN['book.line']=function(){
  const names=['прямая','отрезок','луч','кривая','ломаная'];
  const used={};
  return function(){
    let nm,tries=0; do{ nm=pick(names); tries++; }while(used[nm]&&tries<25); used[nm]=1;
    const os=shuffle(names.filter(x=>x!==nm).concat(nm)).slice(0,3);
    if(!os.some(o=>o===nm)) os[2]=nm;
    const shuffled=shuffle(os);
    /* винительный падеж: «найди прямую», а не «найди на прямая» */
    const ACC={'прямая':'прямую','отрезок':'отрезок','луч':'луч','кривая':'кривую','ломаная':'ломаную'};
    if(Math.random()<.5){
      return { promptHtml:'<div class="pet-row">'+bLineSvg(nm,250)+'</div>',
        prompt:'Как называется эта линия?', speak:'Как называется эта линия?',
        options:shuffled.map(o=>({t:o,cls:'text'})), answer:shuffled.indexOf(nm),
        hint:nm+': '+B_LINE_HINT[nm] };
    }
    return { prompt:'Найди '+ACC[nm]+' — нажми на эту линию', speak:'Найди '+ACC[nm]+' — нажми на эту линию.',
      options:shuffled.map(o=>({html:bLineSvg(o,190), cls:'pic-opt line-opt'})), answer:shuffled.indexOf(nm),
      hint:nm+': '+B_LINE_HINT[nm] };
  };
};

/* 9. «Замкнутая линия или нет?» — зан. 22–23 */
GEN['book.closed']=function(){
  let n=0;
  return function(){
    const yes=(n%2===0); n++;
    const os=['замкнутая','незамкнутая'];
    return { promptHtml:'<div class="pet-row">'+bClosedSvg(yes,240)+'</div>',
      prompt:'Линия замкнутая или незамкнутая?',
      speak:'Проведи пальцем по линии. Если вернулся туда, где начал, — она замкнутая. Если остались концы — незамкнутая.',
      options:os.map(o=>({t:o,cls:'text'})), answer:yes?0:1,
      hint: yes?'Веди пальцем по всей линии: концов нет, ты возвращаешься на старт — она замкнутая.'
               :'У этой линии видны два конца — её не замкнули, она незамкнутая.' };
  };
};

/* 10. «Какой это угол?» — зан. 25 */
const B_ANGLE_HINT='Прямой угол — квадратный, как уголок тетради. Острый — меньше прямого, он колючий. Тупой — больше прямого, он раскрыт широко.';
GEN['book.angle']=function(){
  const names=['прямой','острый','тупой'];
  const bag=shuffle(B_ANGLE_SCENES.slice()); let bi=0;
  return function(){
    let nm, pic, what='';
    if(Math.random()<.55 || bi>=bag.length){
      nm=pick(names); pic='<div class="pet-row">'+bAngleSvg(nm,240)+'</div>';
    } else {
      const sc=bag[bi++]; nm=sc.kind; what=sc.t;
      const parts=sc.svg();
      pic='<div class="pet-row"><svg viewBox="0 0 220 170" width="240" height="'+Math.round(240*170/220)+'">'+
          parts.body+parts.rays+'</svg></div>';
    }
    const os=shuffle(names.slice());
    return { promptHtml:pic,
      prompt: what ? 'Какой угол нарисован: прямой, острый или тупой?' : 'Какой это угол?',
      speak: what ? 'Посмотри на картинку: '+what+'. Какой там нарисован угол: прямой, острый или тупой?'
                  : 'Бывает прямой угол — как уголок тетради, острый — меньше него, тупой — больше. Какой это угол?',
      options:os.map(o=>({t:o,cls:'text'})), answer:os.indexOf(nm),
      hint:'Этот угол — '+nm+' '+((what?('в «'+what+'»'):''))+': '+
           (nm==='прямой' ? 'он квадратный, как уголок тетради — стороны идут ровно вниз и вправо.'
            : nm==='острый' ? 'он меньше прямого, стороны раскрыты узко.'
            : 'он больше прямого, стороны раскрыты широко.')+' сверь с уголком тетради.' };
  };
};

/* 11. «Сколько пар?» — зан. 15, 17–18 */
GEN['book.pairs']=function(){
  const next=bBag(B_PAIRS);
  return function(){
    const it=next(), k=2+rnd(4);
    const row='<div class="q-count pairs-row">'+Array.from({length:k},()=>'<span class="pairbox">'+it.e+it.e+'</span>').join('')+'</div>';
    const os=bPairsOpts(k);
    return { promptHtml:row, prompt:'Сколько тут пар?',
      speak:'Пара — это два одинаковых предмета рядом: '+it.one+' и '+it.one+' — это одна пара. Посчитай, сколько получилось пар.',
      options:os.map(o=>({t:String(o),cls:'text'})), answer:os.indexOf(k),
      hint:'Соединяем по двое: '+Array.from({length:k},(_,i)=>i+1).join(', ')+'. Всего пар — '+k+'.' };
  };
};

/* 12. «Пропущенные цифры» — зан. 16–28 */
GEN['book.gaps']=function(){
  return function(){
    const mx=pick(B_GAP_MAX);
    const cnt=(state.diff==='лёгкий'||mx<=5)?1:2;
    const pos=[];
    let guard=0;
    while(pos.length<cnt && guard<60){ guard++; const p=1+rnd(mx-3); if(pos.indexOf(p)<0) pos.push(p); }
    pos.sort((a,b)=>a-b);
    const seq=[]; for(let i=0;i<mx;i++) seq.push(pos.indexOf(i)<0 ? (i+1) : 0);
    const good=pos.map(p=>p+1);
    const txt=good.join(' и ');
    const row='<div class="numline num-cells">'+seq.map(v=>v?'<span class="ncell">'+v+'</span>':'<span class="ncell empty">❔</span>').join('')+'</div>';
    const nx=v=>v===mx?v-1:v+1, pv=v=>v===1?v+1:v-1, nn=v=>v<=mx-2?v+2:v-2;
    const jn=a=>a.slice().sort((x,y)=>x-y).join(' и ');
    let uniq=[];
    [jn(good.map(nx)), jn(good.map(pv)), jn(good.map(nn))]
      .filter(t2=>t2!==txt && t2.split(' и ').every(v=>+v>=1 && +v<=mx))
      .forEach(t2=>{ if(uniq.indexOf(t2)<0) uniq.push(t2); });
    /* если ряд короткий (цифр 5) и обманок не хватает — берём сдвинутые наборы */
    if(uniq.length<2) bGapsAlts(good, mx).forEach(t2=>{ if(uniq.indexOf(t2)<0) uniq.push(t2); });
    const os=shuffle([txt].concat(uniq.slice(0,2)));
    return { promptHtml:row, prompt: cnt>1?'Какие цифры спрятались?':'Какая цифра спряталась?',
      speak:'Числа идут по порядку, но часть закрыта. Скажи, '+(cnt>1?'какие цифры спрятались':'какая цифра спряталась')+'.',
      options:os.map(o=>({t:o,cls: o.length>2?'long':'big-letter'})), answer:os.indexOf(txt),
      hint:'Считаем по порядку: '+seq.map(v=>v||'?').join(', ')+'. Спряталось: '+txt+'.' };
  };
};

/* 13. «Узор по клеточкам» — низ страниц книги */
GEN['book.cells']=function(){
  return function(){
    const k=2+(Math.random()<.5?1:0);
    const pat=pickN(B_CELLS,k);
    const cells=[]; for(let r=0;r<2;r++) pat.forEach(c=>cells.push(c));
    const ans=pat[0];
    const row='<div class="cellrow">'+cells.map(c=>'<span class="cellc" style="background:'+c.hex+'"></span>').join('')+
              '<span class="cellc next">❔</span></div>';
    /* НЕ берём «первые две» клетки из списка: так неправильные ответы
       всегда выглядели одинаково и угадывались без узора */
    const os=shuffle([ans].concat(pickN(B_CELLS.filter(c=>c.hex!==ans.hex),2)));
    return { promptHtml:row, prompt:'Какой цвет будет в следующей клеточке?',
      speak:'Это узор по клеточкам, как внизу страницы книги. Посмотри, какой цвет повторяется, и выбери цвет следующей клеточки.',
      options:os.map(o=>({html:'<span class="cellc" style="background:'+o.hex+'"></span>', label:o.name, cls:'color-opt'})),
      answer:os.indexOf(ans),
      hint:'Узор повторяется по кругу: '+pat.map(c=>c.name).join(', ')+'. Значит, следующая клеточка — '+ans.fem+'.' };
  };
};

/* 14. «Подбери заплатку» — зан. 2, 11 */
GEN['book.patch']=function(){
  const next=bBag(B_PATCH);
  return function(){
    const it=next();
    const os=shuffle(pickN(P_SHAPES.filter(s=>s!==it.shape),2).concat(it.shape));
    const col=pick(Object.keys(P_COLORS));
    return { picture:it.e, pictureWord:it.t,
      prompt:'Какая заплатка закроет дырку? '+it.g,
      speak:'Посмотри на картинку: это '+it.t+'. Дырка на предмете в форме «'+it.shape+'». Выбери заплатку такой же формы.',
      options:os.map(s=>({html:pSvg(s,col,74), cls:'pic-opt'})), answer:os.indexOf(it.shape),
      hint:'Заплатка должна быть такой же формы, как дырка, — это '+it.shape+'.' };
  };
};

/* 15. «Какая мерка подойдёт?» — зан. 28 */
GEN['book.measure']=function(){
  const next=bBag(B_MEASURE);
  return function(){
    const it=next();
    const os=shuffle([it.good].concat(it.bad));
    return { prompt:'🤔 '+it.q, speak:it.q+' Подумай, чем удобно это измерить.',
      options:os.map(o=>({t:o,cls:'long'})), answer:os.indexOf(it.good),
      hint:'Выбери то, чем удобно это сделать: «'+it.good+'».' };
  };
};

/* ------------------------------ ЗАПУСК ------------------------------ */
applyUI();
paintSoundBtn(); updateHeaderStats(); paintLevel();
/* медали за то, что уже достигнуто раньше: тихо, без праздничных сообщений */
try{ checkMedals(); }catch(e){}
renderHub();
document.addEventListener('pointerdown',function once(){
  ac();
  /* на планшете и телефоне голос можно «разбудить» только первым касанием */
  if('speechSynthesis' in window){
    try{
      window.speechSynthesis.resume();
      const warm=new SpeechSynthesisUtterance(' ');
      warm.volume=0; warm.lang='ru-RU';
      window.speechSynthesis.speak(warm);
    }catch(e){}
  }
  document.removeEventListener('pointerdown',once);
},{once:true});
watchVoices();
loadClips();
if('speechSynthesis' in window){
  setTimeout(()=>{ refreshVoices(); }, 1200);
  setTimeout(()=>{ refreshVoices(); }, 3000);
}
