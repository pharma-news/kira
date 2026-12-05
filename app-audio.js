/* ============================================================
   app-audio.js — озвучка: голоса, нейро-фразы, клипы
   вынесено из app.js, порядок подключения важен
   ============================================================ */
'use strict';
/* ------------------------------ озвучка ------------------------------ */
let voices=[], keepAlive=0, voicePolls=0, refreshingVoices=false;
function refreshVoices(){
  if(refreshingVoices) return voices;   /* защита от круга: fillVoiceList → ruVoices → refreshVoices → … */
  refreshingVoices=true;
  try{ if('speechSynthesis' in window) voices=window.speechSynthesis.getVoices()||[]; }catch(e){}
  try{ if(document.getElementById('set-voice')) fillVoiceList(); }catch(e){}
  refreshingVoices=false;
  return voices;
}
/* Android и iPad отдают список голосов не сразу — слушаем событие и подсраховываемся опросом */
function watchVoices(){
  if(!('speechSynthesis' in window)) return;
  refreshVoices();
  try{ window.speechSynthesis.addEventListener('voiceschanged', refreshVoices); }catch(e){}
  try{ window.speechSynthesis.onvoiceschanged = refreshVoices; }catch(e){}
  const poll=()=>{ voicePolls++; refreshVoices(); if(voices.length<3 && voicePolls<14) setTimeout(poll, 400); };
  setTimeout(poll, 250);
}
const GOOD_RU=/(milena|katya|alena|alenka|irina|tatyana|tatiana|elena|arina|daria|nika|pavla|kolya|maxim|yuri|ruslan|svetlana|natalia|olga|google|yandex|salikhov|antonok|speech5|natural|online|neural|русск|голос)/i;
function vScore(v){
  const lang=(v.lang||'').toLowerCase(), name=v.name||'';
  let s=0;
  if(lang.indexOf('ru')===0) s+=100;
  if(/online|natural|neural/i.test(name)) s+=45;
  if(/online/i.test(name)) s+=6;
  if(/google/i.test(name)) s+=32;
  if(GOOD_RU.test(name)) s+=26;
  if(/female|женск/i.test(name)) s+=8;
  if(/espeak|sapi|novell|compact/i.test(name)) s-=18;
  return s;
}
function allVoices(){ if(!voices.length) refreshVoices(); return voices.slice(); }
function ruVoices(){ return allVoices().filter(v=>/^ru/i.test(v.lang||'')); }
function pickVoice(){
  if(state.voiceName){
    const hit=allVoices().filter(v=>v.name===state.voiceName)[0];
    if(hit) return hit;
  }
  const ru=ruVoices();
  if(ru.length) return ru.slice().sort((a,b)=>vScore(b)-vScore(a))[0];
  if(state.speakForeign){ const all=allVoices(); return all.length? all.slice().sort((a,b)=>vScore(b)-vScore(a))[0] : null; }
  return null;
}
let speakSeq=0;
function setSpeakingUI(on){
  const c=$('#caption'), b=$('#btn-repeat');
  if(c) c.classList.toggle('speaking', !!on);
  if(b) b.classList.toggle('speaking', !!on);
}
/* Числа прописью. Нейро-голос (Silero) и много браузерных голосов молчат на
   арабских цифрах: «5» в середине фразы просто выпадает из звука. Поэтому перед
   озвучкой и перед подсчётом ключа цифры всегда превращаем в слова.
   Тот же алгоритм повторяет tools/generate_audio.py — иначе ключи не совпадут. */
const NUM_WORDS={0:'ноль',1:'один',2:'два',3:'три',4:'четыре',5:'пять',6:'шесть',7:'семь',
  8:'восемь',9:'девять',10:'десять',11:'одиннадцать',12:'двенадцать',13:'тринадцать',
  14:'четырнадцать',15:'пятнадцать',16:'шестнадцать',17:'семнадцать',18:'восемнадцать',
  19:'девятнадцать',20:'двадцать',30:'тридцать',40:'сорок',50:'пятьдесят',60:'шестьдесят',
  70:'семьдесят',80:'восемьдесят',90:'девяносто',100:'сто',200:'двести',300:'триста',
  400:'четыреста',500:'пятьсот',600:'шестьсот',700:'семьсот',800:'восемьсот',900:'девятьсот'};
function numToRu(n){
  const x=Math.abs(Math.round(Number(n)));
  if(!isFinite(x)) return String(n);
  if(NUM_WORDS[x]) return NUM_WORDS[x];
  if(x<100){ const t=Math.floor(x/10)*10, o=x%10; return NUM_WORDS[t]+' '+NUM_WORDS[o]; }
  if(x<1000){ const h=Math.floor(x/100)*100, r=x%100;
    return NUM_WORDS[h]+' '+(r?numToRu(r):''); }
  return String(x);   /* очень большие числа оставляем цифрами: голос прочтёт их сам */
}
function numbersToWords(s){ return String(s).replace(/\d+/g, m=>numToRu(m)); }

function prepSpeechText(t){
  let s=String(t||'');
  try{ s=s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu,' '); }catch(e){}
  s=s.replace(/(\d)\s*\+\s*(\d)/g,'$1 плюс $2')
     .replace(/(\d)\s*[−\-]\s*(\d)/g,'$1 минус $2')
     .replace(/(\d)\s*[×*]\s*(\d)/g,'$1 умножить на $2')
     .replace(/\s*=\s*\?/g,', сколько будет?')
     .replace(/\s*=\s*/g,' равно ')
     .replace(/\s*>\s*/g,' больше ')
     .replace(/\s*<\s*/g,' меньше ')
     .replace(/[«»„“]/g,'')
     .replace(/\s*[—–]\s*/g,', ');
  s=numbersToWords(s);
  s=s.replace(/\s+/g,' ').trim();
  return s;
}
function caption(text, src){
  const c=$('#caption'); if(!c) return;
  const ico = src==='neural' ? '🎙 ' : (src==='clip' ? '💗 ' : (src==='tts' ? '🤖 ' : '🗣 '));
  c.textContent=ico+text;
  c.classList.add('show');
  clearTimeout(caption._t);
  caption._t=setTimeout(()=>c.classList.remove('show'), 7500);
}
/* длинные фразы Chrome и Android обрывают — режем по предложениям */
function chunkText(t){
  const s=String(t).replace(/\s+/g,' ').trim();
  if(s.length<=150) return [s];
  const parts=s.match(/[^.!?…]+[.!?…]*/g)||[s]; const out=[]; let cur='';
  parts.forEach(p=>{ if((cur+p).trim().length>150){ if(cur.trim()) out.push(cur.trim()); cur=p; } else cur+=p; });
  if(cur.trim()) out.push(cur.trim());
  return out;
}
/* Интонация по типу фразы: вопрос идёт вверх, похвала — выше и чуть медленнее,
     середина длинного текста — ровно, конец — чуть вниз. Голос звучит живее. */
function prosody(part, idx, n, slow){
  const base = Number(state.voiceRate)||0.93;
  let rate = slow ? Math.max(0.55, base-0.18) : base;
  let pitch = 1.06;
  const t = String(part).trim();
  if(/\?\s*$/.test(t))       { pitch = 1.26; rate += 0.03; }
  else if(/[!…]\s*$/.test(t)){ pitch = 1.28; rate -= 0.05; }
  else if(n>1 && idx===n-1)  { pitch = 1.00; rate -= 0.02; }
  if(n>1 && idx===0 && pitch<1.2) pitch += 0.06;
  if(/(?:пят[ёе]рка|молодец|умница|отлично|такой успех|так держать)/i.test(t)) pitch += 0.06;
  return { rate: Math.min(1.3, Math.max(0.5, rate)), pitch: Math.min(1.6, Math.max(0.7, pitch)) };
}
let curNeural=null;
/* записи, которые нейро-голос не нашёл: копим их, чтобы взрослый мог одним файлом
   отдать их генератору (tools/extra_phrases.txt) — и озвучка перестанет молчать */
let missSaveT=null;
function scheduleMissSave(){ clearTimeout(missSaveT); missSaveT=setTimeout(save,1500); }
function noteAudioMiss(text, why){
  const t=String(text||'').trim(); if(!t) return;
  state.audioMiss=state.audioMiss||[];
  const k=audioKey(t);
  for(let i=0;i<state.audioMiss.length;i++){ if(state.audioMiss[i] && state.audioMiss[i].k===k) return; }
  state.audioMiss.push({k:k, t:t});
  if(state.audioMiss.length>500) state.audioMiss.splice(0, state.audioMiss.length-500);
  scheduleMissSave();
  try{ console.warn('[озвучка] '+((why==='err')?'сбой файла':'нет нейро-фразы')+': '+prepSpeechText(t)); }catch(e){}
}
function audioMissList(){ return state.audioMiss||[]; }
/* Файлы, которые не сумели загрузиться (404, битый mp3). В этой сессии мы их больше
   не пробуем — сразу говорим запасным голосом браузера. Если таких файлов набралось
   много, значит папки audio/ рядом с сайтом просто нет (например, сайт открыт с
   GitHub Pages, где mp3 не лежат) — об этом говорим один раз, не мучая ребёнка тишиной. */
const audioBroken={};
let neuralDowngraded=false;
function audioBrokenCount(){ let n=0; for(const k in audioBroken) n++; return n; }
function markNeuralDowngraded(){
  if(neuralDowngraded) return;
  neuralDowngraded=true;
  toast('Нейро-записи не находятся рядом с сайтом — говорю запасным голосом', '🔉', 'chest');
  try{ console.warn('[озвучка] файл audio/ не грузится: включён запасной голос браузера'); }catch(e){}
}
/* какой нейро-голос сейчас выбран (или первый из доступных) */
function neuralSpeakerInUse(){
  const man=(typeof window!=='undefined' && window.AUDIO_MANIFEST) ? window.AUDIO_MANIFEST : null;
  if(!man || !man.speakers) return '';
  const list=Object.keys(man.speakers);
  return (state.neuralSpeaker && man.speakers[state.neuralSpeaker]) ? state.neuralSpeaker : (list[0]||'');
}
/* какой файл манифеста соответствует фразе (пусто — значит записи нет) */
function neuralFileFor(k){
  const man=(typeof window!=='undefined' && window.AUDIO_MANIFEST) ? window.AUDIO_MANIFEST : null;
  if(!man) return '';
  if(man.speakers){
    const sp=neuralSpeakerInUse();
    const f=sp && man.speakers[sp] && man.speakers[sp][k];
    return f ? ('audio/'+sp+'/'+f) : '';
  }
  return man[k] ? ('audio/'+man[k]) : '';
}
function audioKey(text){
  const s=prepSpeechText(text).toLowerCase();
  if(!s) return '';
  let h=0x811c9dc5;
  for(let i=0;i<s.length;i++){
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return 'f_'+('00000000'+h.toString(16)).slice(-8)+'_'+s.length;
}
function stopNeural(){
  if(curNeural){
    try{ curNeural.pause(); curNeural.currentTime=0; }catch(e){}
    curNeural=null;
  }
}
const NEURAL_LABELS={
  xenia:'Ксения (xenia — тёплый)',
  kseniya:'Ксения (kseniya — мягкий)',
  baya:'Бая (baya — звонкий)',
  aidar:'Айдар (aidar — мужской)',
  eugene:'Евгений (eugene — мужской)'
};
function neuralSpeakers(){
  const man=(typeof window!=='undefined' && window.AUDIO_MANIFEST) ? window.AUDIO_MANIFEST : null;
  if(!man || !man.speakers) return [];
  return Object.keys(man.speakers);
}
function fillNeuralList(){
  const sel=$('#set-neural-speaker'); if(!sel) return;
  const list=neuralSpeakers();
  sel.innerHTML='';
  if(!list.length){
    const o=document.createElement('option'); o.value=''; o.textContent='Не сгенерированы (запустите generate_audio.py)';
    sel.appendChild(o); sel.disabled=true; return;
  }
  sel.disabled=false;
  list.forEach(sp=>{
    const o=document.createElement('option'); o.value=sp;
    o.textContent=(NEURAL_LABELS[sp]||sp)+' · '+Object.keys(window.AUDIO_MANIFEST.speakers[sp]||{}).length+' фраз';
    sel.appendChild(o);
  });
  const cur=state.neuralSpeaker && list.indexOf(state.neuralSpeaker)>=0 ? state.neuralSpeaker : list[0];
  state.neuralSpeaker=cur; sel.value=cur;
}
function playNeural(text, slow){
  const man=(typeof window!=='undefined' && window.AUDIO_MANIFEST) ? window.AUDIO_MANIFEST : null;
  if(!man) return false;
  const k=audioKey(text); if(!k) return false;
  if(audioBroken[k]) return false;
  const path=neuralFileFor(k);
  if(!path){ noteAudioMiss(text, 'miss'); return false; }
  try{
    stopNeural();
    try{ window.speechSynthesis.cancel(); }catch(e){}
    clearInterval(keepAlive);
    const a=new Audio(path);
    a.volume=1;
    a.preload='auto';
    a.playbackRate = slow ? 0.88 : 1.0;
    curNeural=a;
    setSpeakingUI(true);
    let failed=false;
    /* файл не загрузился: помечаем ключ сломанным и подхватываем запасной голос,
       чтобы ребёнок не остался без звука посреди задания */
    const fail=()=>{
      if(failed) return; failed=true;
      if(curNeural===a) curNeural=null;
      setSpeakingUI(false);
      audioBroken[k]=1;
      noteAudioMiss(text, 'err');
      if(audioBrokenCount()>=6) markNeuralDowngraded();
      speakBrowser(text, slow);
    };
    a.onended=()=>{ if(curNeural===a) curNeural=null; setSpeakingUI(false); };
    a.onerror=fail;
    const p=a.play();
    if(p && p.catch) p.catch(e=>{
      /* звук нельзя включить без касания экрана — это не поломка файла:
         файл не портим, просим коснуться страницы (субтитр уже показан) */
      if(e && (e.name==='NotAllowedError' || e.name==='AbortError')){
        if(curNeural===a) curNeural=null;
        setSpeakingUI(false);
      } else fail();
    });
    return true;
  }catch(e){ setSpeakingUI(false); return false; }
}
/* не перекрывать已经开始тую речь: ждём, пока голос договорит (макс. ~6 секунд) */
function speakLater(text, tries){
  const t=tries||0;
  if(isAudioPlaying() && t<12){ setTimeout(()=>speakLater(text, t+1), 500); return; }
  speak(text);
}
function speak(text, slow){
  if(!state.sound || !text) return;
  if(playNeural(text, slow)){ caption(text, 'neural'); return; }
  speakBrowser(text, slow);
}
/* запасной голос — встроенный в браузер: он звучит, даже если папки audio/ нет */
function speakBrowser(text, slow){
  if(!state.sound || !text) return;
  caption(text, 'tts');
  stopNeural();
  if(!('speechSynthesis' in window)) return;
  const v=pickVoice();
  if(!v && !state.speakForeign) return;   /* русского голоса нет — молчим, показываем субтитр */
  const clean=prepSpeechText(text);
  if(!clean) return;
  const ss=window.speechSynthesis;
  const mySeq=++speakSeq;
  const wasBusy=ss.speaking || ss.pending;
  try{
    ss.cancel();
    clearInterval(keepAlive);
    setSpeakingUI(false);
    const run=()=>{
      if(mySeq!==speakSeq || !state.sound) return;
      const parts=chunkText(clean);
      parts.forEach((part,i)=>{
        const pr=prosody(part, i, parts.length, slow);
        const u=new SpeechSynthesisUtterance(i>0 ? ' '+part : part);
        u.lang='ru-RU';
        if(v) u.voice=v;
        u.rate = pr.rate; u.pitch = pr.pitch; u.volume=1;
        if(i===0) u.onstart=()=>{ if(mySeq===speakSeq) setSpeakingUI(true); };
        if(i===parts.length-1){
          const done=()=>{ if(mySeq===speakSeq){ setSpeakingUI(false); clearInterval(keepAlive); } };
          u.onend=done; u.onerror=done;
        }
        ss.speak(u);
      });
      try{ ss.resume(); }catch(e){}
      /* Chrome/Android иногда «засыпают» посреди фразы — периодически будим движок */
      keepAlive=setInterval(()=>{ try{ ss.resume(); }catch(e){} }, 5000);
      setTimeout(()=>{ if(mySeq===speakSeq){ clearInterval(keepAlive); setSpeakingUI(false); } }, 25000);
    };
    if(wasBusy) setTimeout(run, 45);
    else run();
  }catch(e){ setSpeakingUI(false); }
}
function speechPlatform(){
  const ua=navigator.userAgent||'';
  if(/iPad|iPhone|iPod/.test(ua) || (navigator.platform==='MacIntel' && (navigator.maxTouchPoints||0)>1)) return 'ipad';
  if(/Android/.test(ua)) return 'android';
  if(/Windows/.test(ua)) return 'windows';
  if(/Mac/.test(ua)) return 'mac';
  return 'other';
}
const HOWTO={
  ipad:'Планшет iPad: 1) Настройки → Универсальный доступ → Устное содержание → Голоса → «Русский» → скачать Милена (или Катя) — без скачивания голос может не появиться. 2) Проверьте, что не включён «Бесшумный режим»: переключатель сбоку планшета или значок колокольчика в Пункте управления — на планшете он глушит и озвучку тоже. 3) Прибавьте громкость кнопками сбоку. 4) Вернитесь на сайт и нажмите «Найти голоса заново».',
  android:'Планшет Android: Настройки → Система → Язык и ввод → Текст в речь (TTS) → движок «Google Text-to-Speech» → Языки → скачать «Русский». Затем полностью закройте Chrome и откройте снова (или нажмите «Найти голоса заново»). Самый красивый голос — «Google русский».',
  windows:'Windows/Edge: Параметры → Время и язык → Язык и регион → Русский → «…» → Скачать «Голосовой синтез». В Edge лучше всего звучат онлайн-голоса: выберите в списке выше «Microsoft Katya Online (Natural)» или «Microsoft Irina Online (Natural)».',
  mac:'macOS: Системные настройки → Универсальный доступ → Устное содержание → Настройки → Русский → скачать Milena или Katya, затем обновить страницу.',
  other:'Если русского голоса нет: скачайте голосовой синтез в настройках языка системы, затем нажмите «Найти голоса заново».'
};
function voiceInfoText(){
  const list=neuralSpeakers();
  const curSp=state.neuralSpeaker && list.indexOf(state.neuralSpeaker)>=0 ? state.neuralSpeaker : list[0];
  const nCount=curSp ? Object.keys(window.AUDIO_MANIFEST.speakers[curSp]||{}).length : 0;
  const nNote=nCount ? ('🎙 Нейро-озвучка ('+curSp+'): подключено '+nCount+' фраз. ') : '';
  const p=speechPlatform();
  if(!('speechSynthesis' in window)) return '🔉 В этом браузере нет голосового движка — задания будут только текстом и субтитрами. Откройте сайт в Chrome, Edge или Safari.';
  const ru=ruVoices(), v=pickVoice();
  if(!voices.length) return '🔉 Голоса ещё не загрузились. Нажмите «Найти голоса заново».'+ (HOWTO[p]?' '+HOWTO[p]:'');
  if(!ru.length) return '🔉 Русский голос в системе не найден (всего голосов: '+voices.length+', все — других языков), поэтому задание показывается субтитром. '+HOWTO[p]+' Можно включить озвучку чужим голосом ниже — будет громко, но непонятно.';
  return nNote + '🔉 Запасной синтез: '+ (v?('«'+v.name+'» ('+v.lang+')'):'нет') +
    '. Русских голосов в системе: '+ru.length+
    '. Нажмите «Послушать этот голос», чтобы проверить, нравится ли он '+dative(state.name)+'.';
}
function fillVoiceList(){
  const nsel=$('#set-neural-speaker');
  if(nsel){
    nsel.addEventListener('change',e=>{
      state.neuralSpeaker=e.target.value||''; save();
      $('#voice-info').textContent=voiceInfoText();
      ac(); state.sound=true; save(); paintSoundBtn();
      const cb=$('#set-sound'); if(cb) cb.checked=true;
      speak(dative(state.name)+', пятёрка! Тебе нравится, как я говорю?', true);
    });
  }
  const sel=$('#set-voice'); if(!sel) return;
  const cur=state.voiceName||'';
  const ru=ruVoices().sort((a,b)=>vScore(b)-vScore(a));
  const others=allVoices().filter(v=>!/^ru/i.test(v.lang||'')).sort((a,b)=>vScore(b)-vScore(a));
  sel.innerHTML='<option value="">Авто — самый красивый русский</option>';
  const opt=v=>{
    const o=document.createElement('option');
    o.value=v.name;
    o.textContent='⭐ '+v.name+' · '+v.lang;
    sel.appendChild(o);
  };
  ru.forEach(opt);
  if(others.length){
    const g=document.createElement('optgroup'); g.label='другие языки (звучат непонятно)';
    others.slice(0,12).forEach(v=>{
      const o=document.createElement('option'); o.value=v.name; o.textContent=v.name+' · '+v.lang; g.appendChild(o);
    });
    sel.appendChild(g);
  }
  sel.value=cur;
  if(sel.value!==cur) sel.value='';
}

/* ---------------- живой голос: записанные фразы вместо синтеза ----------------
   Синтез на планшете хороший, но самый тёплый голос для пятилетки — мамин.
   Фразы можно записать один раз прямо на планшете (нужен микрофон и адрес https://),
   дальше сайт будет хвалить Киру этим голосом, а не роботом. */
const CLIPS={
  pyaterka:{ text:'{nameD}, пятёрка!',        use:'самая важная похвала в конце игры' },
  good:    { text:'Умница! Отлично получилось!', use:'за правильный ответ' },
  near:    { text:'Почти правильно! Давай ещё разок.', use:'за ответ рядом с верным' },
  four:    { text:'{name} получила четвёрку! Молодец! Ещё чуть-чуть старания, и будет пятёрка.', use:'за четвёрку' },
  three:   { text:'Тройка, но {name} большая молодец, что старалась. Давай повторим, и будет пятёрка!', use:'за тройку' },
  level:   { text:'{name} получила новый уровень! Так держать!', use:'новый уровень' },
  rest:    { text:'Хватит играть, глазкам нужен отдых. Завтра будет ещё больше пятёрок!', use:'напоминание об отдыхе' }
};
let clipStore={}, recordingId=null, rec=null;
const CLIP_DB='kiraVoiceClips', CLIP_STORE='clips';
function openClipDB(){ return new Promise(res=>{
  try{ const r=indexedDB.open(CLIP_DB,1);
    r.onupgradeneeded=()=>{ try{ r.result.createObjectStore(CLIP_STORE); }catch(e){} };
    r.onsuccess=()=>res(r.result); r.onerror=()=>res(null); }catch(e){ res(null); }
}); }
function clipReq(p){ return new Promise(res=>{ if(!p){ res(null); return; } p.onsuccess=()=>res(p.result); p.onerror=()=>res(null); }); }
async function loadClips(){
  const db=await openClipDB();
  if(db){
    try{
      const st=db.transaction(CLIP_STORE,'readonly').objectStore(CLIP_STORE);
      const keys=await clipReq(st.getAllKeys()), vals=await clipReq(st.getAll());
      (keys||[]).forEach((k,i)=>{ clipStore[k]=vals[i]; });
    }catch(e){}
  }
  Object.keys(CLIPS).forEach(id=>{
    if(!clipStore[id]){
      try{ const v=localStorage.getItem('clip:'+id); if(v) clipStore[id]=v; }catch(e){}
    }
  });
  paintClipList();
}
async function clipSave(id,dataUrl){
  clipStore[id]=dataUrl;
  const db=await openClipDB();
  if(db){ try{ const tx=db.transaction(CLIP_STORE,'readwrite'); tx.objectStore(CLIP_STORE).put(dataUrl,id);
    await new Promise(res=>{ tx.oncomplete=res; tx.onerror=res; tx.onabort=res; }); }catch(e){} }
  else{ try{ localStorage.setItem('clip:'+id, dataUrl); }catch(e){} }
  paintClipList();
}
async function clipDelete(id){
  delete clipStore[id];
  const db=await openClipDB();
  if(db){ try{ const tx=db.transaction(CLIP_STORE,'readwrite'); tx.objectStore(CLIP_STORE).delete(id);
    await new Promise(res=>{ tx.oncomplete=res; tx.onerror=res; tx.onabort=res; }); }catch(e){} }
  try{ localStorage.removeItem('clip:'+id); }catch(e){}
  paintClipList();
}
let curClipAudio=null;
function stopClip(){
  if(curClipAudio){ try{ curClipAudio.pause(); curClipAudio.currentTime=0; }catch(e){} curClipAudio=null; }
}
function playClip(id){
  const url=clipStore[id]; if(!url) return false;
  try{
    stopClip();
    const a=new Audio(url); a.volume=1; curClipAudio=a;
    const done=()=>{ if(curClipAudio===a) curClipAudio=null; };
    a.onended=done; a.onerror=done;
    const p=a.play(); if(p&&p.catch) p.catch(done);
    return true;
  }catch(e){ return false; }
}
/* похвала: сначала мамин голос, если записан, иначе синтез */
function say(id, fallback){
  if(!state.sound) return;
  if(playClip(id)){
    stopNeural();
    try{ window.speechSynthesis.cancel(); }catch(e){}
    clearInterval(keepAlive);
    caption(fmt(CLIPS[id].text), 'clip');
    return;
  }
  speak(fallback);
}
function clipMsg(text){ const el=$('#clip-msg'); if(el) el.textContent=text; }
function paintClipList(){
  const box=$('#clip-list'); if(!box) return;
  box.innerHTML='';
  Object.keys(CLIPS).forEach(id=>{
    const c=CLIPS[id], has=!!clipStore[id], rec_now=recordingId===id;
    const row=document.createElement('div'); row.className='clip-row'+(has?' has':'');
    row.innerHTML='<div class="clip-txt"><b>'+fmt(c.text)+'</b><small>'+c.use+'</small></div>';
    const btns=document.createElement('div'); btns.className='clip-btns';
    const bRec=document.createElement('button'); bRec.className='btn small'+(rec_now?' primary':'');
    bRec.textContent = rec_now ? '⏹ Стоп' : (has?'🎙 Переписать':'🎙 Записать');
    bRec.addEventListener('click',()=>{ rec_now? stopRecord() : startRecord(id); });
    btns.appendChild(bRec);
    if(has && !rec_now){
      const bPlay=document.createElement('button'); bPlay.className='btn small ghost'; bPlay.textContent='▶ Прослушать';
      bPlay.addEventListener('click',()=>{ ac(); if(!playClip(id)) clipMsg('Запись не играет — перезагрузите страницу.'); });
      btns.appendChild(bPlay);
      const bDel=document.createElement('button'); bDel.className='btn small ghost'; bDel.textContent='✖';
      bDel.addEventListener('click',async()=>{ await clipDelete(id); clipMsg('Запись удалена: «'+c.text+'»'); });
      btns.appendChild(bDel);
    }
    row.appendChild(btns);
    const mark=document.createElement('div'); mark.className='clip-mark'; mark.textContent = rec_now?'🔴 идёт запись…' : (has?'✅ записано':'—');
    row.appendChild(mark);
    box.appendChild(row);
  });
}
function startRecord(id){
  if(recordingId) stopRecord();
  const md=navigator.mediaDevices;
  if(!md || !md.getUserMedia || typeof MediaRecorder==='undefined'){
    clipMsg('Браузер не умеет записывать звук. Попробуйте Chrome на Android или Safari на iPad, адрес сайта при этом должен начинаться с https://');
    return;
  }
  md.getUserMedia({audio:true}).then(stream=>{
    let chunks=[];
    let mr;
    try{ mr=new MediaRecorder(stream); }catch(e){
      clipMsg('Не удалось начать запись: '+e.message); stream.getTracks().forEach(t=>t.stop()); return;
    }
    mr.ondataavailable=e=>{ if(e.data && e.data.size) chunks.push(e.data); };
    mr.onstop=()=>{
      stream.getTracks().forEach(t=>t.stop());
      const blob=new Blob(chunks,{type:(chunks[0]&&chunks[0].type)||'audio/webm'});
      const fr=new FileReader();
      fr.onload=async()=>{ await clipSave(id, fr.result); clipMsg('Записано: «'+fmt(CLIPS[id].text)+'» ('+Math.max(1,Math.round(blob.size/1024))+' КБ). Можно проверить кнопкой «Прослушать».'); };
      fr.onerror=()=>clipMsg('Запись не сохранилась: браузер не смог прочитать звук.');
      fr.readAsDataURL(blob);
      recordingId=null; paintClipList();
    };
    rec=mr; recordingId=id; mr.start(250);
    ac();
    clipMsg('Говорите в микрофон планшета спокойно и близко: «'+fmt(CLIPS[id].text)+'». Потом нажмите «Стоп».');
    paintClipList();
  }).catch(e=>{
    recordingId=null; paintClipList();
    clipMsg('Микрофон недоступен: '+(e && e.message ? e.message : 'разрешите доступ к микрофону в настройках браузера')+'.');
  });
}
function stopRecord(){ if(rec && recordingId){ try{ rec.stop(); }catch(e){} } rec=null; }

