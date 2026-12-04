/* ============================================================
   parrot.js — Попугай Паша: живой помощник в путешествии
   ------------------------------------------------------------
   Паша живёт на карте плавания и на островке, куда Кира приплыла.
   Он умеет:
     • радоваться правильным ответам (хлопает крыльями и кричит);
     • ободрять, когда ответ не получился;
     • подсказывать и повторять задание медленно;
     • считать звёздочки вместе с Кирой (считалка);
     • рассказывать про попугаев.
   Нажми на попугая — он ответит.
   ============================================================ */
'use strict';

const PARROT_SVG =
  '<svg class="parrot-svg" viewBox="0 0 120 120" aria-hidden="true">' +
    '<path class="p-branch" d="M2 106 C 30 102 56 98 84 92"/>' +
    '<path class="p-tail"  d="M50 84 C 32 94 18 102 6 110"/>' +
    '<ellipse class="p-body" cx="62" cy="64" rx="25" ry="27"/>' +
    '<path class="p-wing" d="M58 46 C 42 54 40 76 54 86 C 66 82 70 60 58 46 Z"/>' +
    '<circle class="p-head" cx="72" cy="36" r="20"/>' +
    '<path class="p-crest" d="M74 18 C 82 10 92 8 98 10 C 90 14 84 20 78 22 Z"/>' +
    '<path class="p-beak" d="M88 30 C 102 32 104 44 96 48 C 92 46 88 40 88 30 Z"/>' +
    '<circle class="p-eye" cx="74" cy="32" r="6.5"/>' +
    '<circle class="p-pupil" cx="75" cy="32" r="2.8"/>' +
    '<path class="p-foot" d="M56 90 h12 M62 90 v6"/>' +
  '</svg>';

const PARROT_LINES = {
  cheer: [
    'Ура! Правильно! 🦜',
    'Вот это ответ, {name}!',
    'Клюк-клюк! Молодец!',
    'Верно! Я аж перья растоперил!',
    'Так и есть! Красиво!',
    'Пять из пяти — я кричу от радости!'
  ],
  near: [
    'Почти! Попробуй ещё разок.',
    'Не беда! Смотри повнимательнее.',
    'Я тоже иногда путаю. Давай ещё раз!',
    'Хм, не тот вариант. Другой ближе!'
  ],
  facts: [
    'Попугаи умеют повторять слова — и я умею!',
    'У попугая около ста перьев только на голове.',
    'Попугай спит, прижав крылья, как зонтик.',
    'Попугаи дружат: мне очень приятно, что ты рядом!'
  ],
  greet: [
    'Привет, {name}! Я Паша. Нажми на меня — подскажу, куда плыть.',
    'Паша на связи! Кликни — расскажу, что делать дальше.'
  ]
};
const PARROT_NUMS = ['один','два','три','четыре','пять','шесть','семь','восемь','девять','десять'];

function parrotPick(a){ return a[Math.floor(Math.random()*a.length)]; }

function parrotSquawk(){
  try{
    tone(1180,.06,'square',.07,0);
    tone(1480,.05,'square',.06,.05);
    tone(940,.09,'square',.05,.11);
  }catch(e){}
}
function parrotFlap(el){
  if(!el) return;
  el.classList.remove('flap');
  void el.offsetWidth;
  el.classList.add('flap');
  setTimeout(()=>{ if(el) el.classList.remove('flap'); }, 1400);
}
function parrotBubble(el, text){
  if(!el) return;
  el.textContent = String(text||'').replace(/\{name\}/g, (typeof state!=='undefined' && state.name) ? state.name : 'Кира');
}

/* ---------- попугай на карте плавания ---------- */
function parrotMapSay(text, speakIt){
  const b = document.getElementById('parrot-say');
  parrotBubble(b, text);
  parrotFlap(document.getElementById('parrot-btn'));
  if(speakIt && typeof speak==='function') speak(text);
}
function parrotTally(){
  const el = document.getElementById('parrot-tally');
  if(!el || typeof islandList!=='function') return;
  const l = islandList(); if(!l.length){ el.textContent=''; return; }
  const idx = (typeof focusIslandIdx==='function') ? focusIslandIdx() : 0;
  const isl = l[idx]; if(!isl){ el.textContent=''; return; }
  const dn = islandDone(isl), tt = isl.tasks.length;
  el.innerHTML = isl.emoji+' «'+isl.name+'»: '+dn+' из '+tt+' ⚓'+
    (isOpenedIsland(isl) ? ' · островок открыт!' : ' · осталось '+(tt-dn)+' '+pluralTask(tt-dn));
  const btn = document.getElementById('parrot-btn');
  if(btn) btn.classList.toggle('happy', dn>0);
}
function parrotMapHelp(){
  if(typeof islandList!=='function' || !islandList().length){
    parrotMapSay('Карта плавания ещё не готова, но скоро мы поплывем!', true);
    return;
  }
  const l = islandList(), idx = focusIslandIdx(), isl = l[idx];
  const nt = nextTaskOfIsland(isl);
  if(nt){
    parrotMapSay('Нажми на ➡ «'+nt.g.title+'» — это следующее задание островка. '+kindHint(nt.g.kind), true);
  } else if(isOpenedIsland(isl) && l[idx+1]){
    parrotMapSay('Островок «'+isl.name+'» открыт! Плывём к следующему: «'+l[idx+1].name+'».', true);
  } else if(isOpenedIsland(isl)){
    parrotMapSay('Весь архипелаг открыт! Ты настоящий капитан ⛵', true);
  } else {
    parrotMapSay(parrotPick(PARROT_LINES.facts), true);
  }
}

/* ---------- попугай рядом с игрой ---------- */
function parrotPal(on){
  const el = document.getElementById('parrot-pal');
  if(!el) return;
  el.classList.toggle('hidden', !on);
  if(on){
    const b = document.getElementById('parrot-game-say');
    parrotBubble(b, parrotPick(PARROT_LINES.greet));
  }
}
function parrotGameSay(text){
  const el = document.getElementById('parrot-pal');
  parrotBubble(document.getElementById('parrot-game-say'), text);
  parrotFlap(el);
}
function parrotCheer(){
  const el = document.getElementById('parrot-pal');
  if(!el || el.classList.contains('hidden')) return;
  parrotGameSay(parrotPick(PARROT_LINES.cheer));
  parrotSquawk();
  if(typeof sparkleBurst==='function') sparkleBurst(6);
}
function parrotNear(){
  const el = document.getElementById('parrot-pal');
  if(!el || el.classList.contains('hidden')) return;
  parrotGameSay(parrotPick(PARROT_LINES.near));
  parrotSquawk();
}
/* клик по попугаю: он либо помогает, либо играет со счёталкой */
function parrotGameHelp(){
  const el = document.getElementById('parrot-pal');
  if(!el || el.classList.contains('hidden')) return;
  parrotFlap(el);
  if(typeof R==='undefined' || !R || R.finished){ parrotGameSay(parrotPick(PARROT_LINES.facts)); return; }
  const q = R.qs && R.qs[R.i];
  if(q && q._tried && q.hint && typeof giveHint==='function'){
    giveHint();
    parrotGameSay('💡 '+q.hint);
    return;
  }
  const stars = R.stars || 0;
  if(stars > 0 && typeof speak==='function'){
    const n = Math.min(stars, 10);
    const list = [];
    for(let i=1;i<=n;i++) list.push(PARROT_NUMS[i-1]);
    const words = '⭐ '.repeat(n).trim();
    const text = 'Посчитаем вместе: '+words+' — '+list.join(', ')+'.'+(n>=5?' Целая горка звёздочек!':'');
    parrotGameSay('Считалка: '+list.join(', ')+' ⭐');
    speak(text);
    return;
  }
  const sp = (typeof currentSpeak==='function') ? currentSpeak() : '';
  if(sp){
    parrotGameSay('Повторю медленно: '+sp);
    if(typeof speak==='function') speak(sp, true);
  } else {
    parrotGameSay(parrotPick(PARROT_LINES.facts));
  }
}

/* реакция на итоговую оценку кругa */
function parrotRound(grade){
  const el = document.getElementById('parrot-pal');
  if(!el || el.classList.contains('hidden')) return;
  const lines = grade===5 ? ['Пятёрка! Я кричал во весь голос! 🦜', 'Отлично! Паша гордится тобой!']
            : grade===4 ? ['Четвёрка! До пятёрки совсем близко!']
                        : ['Тройка — ты не бросила задание, и это главное!'];
  parrotGameSay(parrotPick(lines));
  parrotFlap(el);
  parrotSquawk();
}

/* ---------- всплеск радости, когда островок открыт ---------- */
function parrotIslandOpen(isl){
  parrotFlap(document.getElementById('parrot-btn'));
  parrotSquawk();
  parrotMapSay('Ура! Островок «'+((isl&&isl.name)||'')+'» открыт! ⚓ Плывём дальше!', true);
}

/* ---------- initializing ---------- */
(function initParrot(){
  const arts = document.querySelectorAll('.parrot-art');
  for(let i=0;i<arts.length;i++) arts[i].innerHTML = PARROT_SVG;
  const mapBtn = document.getElementById('parrot-btn');
  if(mapBtn) mapBtn.addEventListener('click', ()=>{ if(typeof ac==='function') ac(); parrotMapHelp(); });
  const gameBtn = document.getElementById('parrot-game-btn');
  if(gameBtn) gameBtn.addEventListener('click', ()=>{ if(typeof ac==='function') ac(); parrotGameHelp(); });
  parrotMapSay(parrotPick(PARROT_LINES.greet));
})();
