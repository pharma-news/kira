/* ============================================================
   app-adults.js — итог раунда, дневник, взрослым
   вынесено из app.js, порядок подключения важен
   ============================================================ */
'use strict';
/* ------------------------------ итог раунда ------------------------------ */
/* Щадящая шкала оценки: пятёрка не требует «все пять с первого раза».
   Двойки нет вообще: тройка — это «старалась, давай повторим». */
function gradeFromPct(pct){
  if(pct>=0.85) return 5;
  if(pct>=0.6)  return 4;
  return 3;
}
function finishRound(preset){
  if(R.finished) return;
  R.finished=true;
  const got = (R.got!==null? R.got : R.results.reduce((a,b)=>a+b,0));
  const max = R.max || QUESTIONS;
  const pct = got/max;
  /* прописи и дорожки: все задания пройдены — всегда пятёрка, рисование не наказываем */
  const grade = (R.kind==='trace' && R.traceDone===R.items.length) ? 5 : gradeFromPct(pct);
  /* «чистый» круг — всё с первого раза и без подсказок: за него блестящие и сказочные наклейки */
  const clean = R.hints===0 && (R.perfect||0)>=R.results.length && pct>=0.9 && R.results.length>0;
  const record={ d:new Date().toISOString(), subject:R.sub.title, game:R.game.title, grade:grade,
                 stars:R.stars, hints:R.hints, kind:R.kind, sid:R.sub.id, pet:!!R.game.pet, clean:clean };
  state.grades.push(record);
  /* журнал не растёт бесконечно: храним последние 2000 оценок, остальное удалённое save() уже не поместит */
  if(state.grades.length>2000) state.grades.splice(0, state.grades.length-2000);
  state.stars += R.stars;
  state.stickers = state.stickers||[];

  const sticker = rollSticker(grade, clean);
  if(sticker) state.stickers.push(sticker);
  const hearts = grade===3 ? 2 : (clean ? 2 : 1);
  state.hearts=(state.hearts||0)+hearts;
  const chest = grade===5 ? bumpChest() : null;

  const best=state.best[R.game.id];
  if(!best || best.grade<grade || (best.grade===grade && (best.stars||0)<R.stars)) state.best[R.game.id]={grade:grade,stars:R.stars};
  if(state.day!==todayKey()){ state.day=todayKey(); state.dayRounds=0; }
  state.dayRounds++; state._extra=false;
  bumpStreak(); addXp(xpForGrade(grade, R.stars)); checkDaily(grade);
  /* архипелаг: возможно, этим кругом закрылся островок (считаем и из «Игр», и с карты) */
  const jr = journeyAfterRound(R);
  const newMedals = checkMedals();
  save(); updateHeaderStats();

  /* озвучка и показ */
  const dg=dative(state.name);
  const gEl=$('#res-grade'); gEl.textContent=grade;
  gEl.className='biggrade'+(grade===5?'':(grade===4?' g4':' g3'));
  if(grade===5){
    $('#res-title').textContent = dg+', пятёрка!';
    $('#res-text').textContent = clean
      ? 'Ни одной ошибки и без подсказок — это настоящая отличница! ✨'
      : (R.kind==='trace'
          ? 'Ты старательно обвела все '+R.items.length+' задания — пятёрка за старание! В дневник приклеена наклейка.'
          : 'Ты справилась'+(R.hints?' и сама всё проверила по подсказке':' и исправила ошибки')+
            ' — так учатся настоящие ученики. В дневник приклеена наклейка.');
    sndFanfare(); confetti(clean?200:150); sparkleBurst(clean?18:10); setMood('🤩');
    say('pyaterka', dg+', пятёрка! Умница, '+state.name+'! Так держать!');
  } else if(grade===4){
    $('#res-title').textContent = 'Четвёрка! Молодец, '+state.name+'!';
    $('#res-text').textContent = 'Хороший результат: до пятёрки всего один-два верных ответа. Ты уже очень близко!';
    confetti(70); tone(659,.2,'sine',.15,0); tone(880,.22,'sine',.13,.15); setMood('😃');
    say('four', state.name+' получила четвёрку! Молодец! Ещё чуть-чуть старания, и будет пятёрка.');
  } else {
    $('#res-title').textContent = 'Тройка — и это уже успех!';
    $('#res-text').textContent = state.name+' старалась и не бросила задание — за это '+hearts+' сердечка 💗 в копилку. '+
      'Давай повторим это же: в следующий раз получится больше. Ошибки — это нормально, так учатся все.';
    tone(523,.18,'sine',.12,0); tone(659,.2,'sine',.11,.14); setMood('😊');
    say('three', 'Тройка, но '+state.name+' большая молодец, что старалась. Давай повторим, и будет пятёрка!');
  }
  $('#res-stars').innerHTML = '⭐'.repeat(Math.min(5,R.stars)) + (hearts ? ' ' + '💗'.repeat(hearts) : '');
  if(typeof parrotRound==='function') parrotRound(grade);
  const stEl=$('#res-sticker');
  stEl.innerHTML = sticker
    ? '<span class="sticker new '+TIER_CLS[sticker.tier]+'" title="'+TIER_HINT[sticker.tier]+'">'+sticker.e+'</span>'+
      '<span class="note '+TIER_CLS[sticker.tier]+'">'+TIER_NAME[sticker.tier]+'</span>'
    : '<span class="note">За пятёрку и четвёрку в дневник попадает наклейка 🏅 — ещё чуть-чуть, и она будет!</span>';
  /* чем редче наклейка, тем сильнее сюрприз: сказочная — большой конфетти-дождь */
  if(sticker && sticker.tier==='legend'){
    confetti(210); sparkleBurst(28); toast('Сказочная наклейка 👑 — такая выдаётся редко!', '👑', 'chest');
  } else if(sticker && sticker.tier==='rare'){
    sparkleBurst(16); toast('Блестящая наклейка ✨ — редкая!', '✨', '');
  }
  const chEl=$('#res-chest');
  if(chest){
    chEl.classList.remove('hidden');
    chEl.textContent='🎁 Сундучок открылся: '+chest.t+'  +'+(chest.stars||0)+' ⭐'+(chest.hearts?('  +'+chest.hearts+' 💗'):'');
    confetti(90); sndFanfare(); toast('Сундучок: '+chest.t, '🎁', 'chest');
  } else chEl.classList.add('hidden');
  const mdEl=$('#res-medals');
  if(newMedals.length){
    mdEl.innerHTML=newMedals.map(m=>'<span class="medal-mini got'+(m.tier==='legend'?' legend':'')+'" title="'+fmt(m.d)+'">'+m.e+' '+m.t+'</span>').join('');
    celebrateMedals(newMedals);
  } else mdEl.innerHTML='';
  /* ---------- островок: сколько заданий пройдено и открылся ли он ---------- */
  const jEl=$('#res-journey'), jGo=$('#res-journey-go'), nxBtn=$('#res-next');
  lastJourney = jr || null;
  if(jr){
    const isl=jr.isl;
    if(jr.awarded && jr.prize){
      jEl.innerHTML='<div class="rj-open">'+isl.emoji+' <b>Островок «'+isl.name+'» открыт!</b> Все '+jr.total+' заданий пройдены.'+
        '<span class="rj-prize">Приз путешественника: +'+jr.prize.stars+' ⭐ · +'+jr.prize.hearts+' 💗 · +'+jr.prize.xp+' XP'+
        (jr.prize.sticker?(' · '+TIER_NAME[jr.prize.sticker]):'')+'</span></div>'+
        '<div class="rj-dots">'+islandDots(jr.done, jr.total)+'</div>';
    } else {
      const left=jr.total-jr.done;
      jEl.innerHTML='<div class="rj-run">'+isl.emoji+' Островок «'+isl.name+'»: '+jr.done+' из '+jr.total+' '+
        islandDots(jr.done, jr.total)+
        '<span class="rj-prize">Ещё '+left+' '+pluralTask(left)+' — и островок откроется, а за ним следующий.</span></div>';
    }
    jEl.classList.remove('hidden');
    if(jr.next){
      jGo.classList.remove('hidden');
      jGo.textContent='➡ Следующее задание островка: «'+jr.next.g.title+'»';
      jEl.innerHTML+='<div class="rj-parrot">🦜 Попугай Кеша советует нажать на эту кнопку — так островок откроется быстрее!</div>';
    } else if(jr.nextIsl){
      jGo.classList.remove('hidden');
      jGo.textContent='🏝 К следующему островку: '+jr.nextIsl.name;
      jEl.innerHTML+='<div class="rj-parrot">🦜 Кеша: «Островок открыт! Пора плыть дальше.»</div>';
    } else {
      jGo.classList.add('hidden');
    }
    if(nxBtn) nxBtn.textContent='🗺 К карте плавания';
    if(jr.awarded) setTimeout(()=>{ celebrateIsland(jr.isl); }, 900);
  } else {
    jEl.classList.add('hidden'); jEl.innerHTML='';
    jGo.classList.add('hidden');
    if(nxBtn) nxBtn.textContent='Другая игра';
  }
  openModal($('#result'));
  R._lastGrade=grade;
}
$('#res-close').addEventListener('click',()=>{ closeResult(); renderDiary(); showView('diary'); afterResultRest(); });
$('#res-next').addEventListener('click',()=>{
  closeResult();
  if(R && R.island){ renderJourney(); showView('journey'); }
  else { renderHub(); showView('hub'); }
  afterResultRest();
});
$('#res-journey-go').addEventListener('click',()=>{
  const jr=lastJourney; if(!jr) return;
  ac(); closeResult();
  if(jr.next){ setFocusIsland(jr.isl.id); startGame(jr.next.sub, jr.next.g, jr.isl.id); return; }
  if(jr.nextIsl){ setFocusIsland(jr.nextIsl.id); renderJourney(); showView('journey'); }
  else { renderJourney(); showView('journey'); }
});
$('#res-again').addEventListener('click',()=>{ const sub=R.sub,g=R.game; closeResult(); startGame(sub,g); });
function closeResult(){ $('#result').classList.add('hidden'); }
/* что делать, когда сыграно 4 игры: показать окно отдыха или не мешать вовсе */
function restPolicy(){
  if(!state.limit) return 'none';
  if(state.dayRounds<4) return 'none';
  return (state.restNag===false) ? 'quiet' : 'modal';
}
function afterResultRest(){
  if(restPolicy()==='modal') showRest();
}
$('#btn-sound').addEventListener('click',()=>{
  state.sound=!state.sound; save(); paintSoundBtn();
  if(state.sound){ ac(); sndStar(); speak('Звук включён. Учимся дальше, '+state.name+'!'); }
  else { stopNeural(); setSpeakingUI(false); try{ window.speechSynthesis.cancel(); }catch(e){} }
});
function paintSoundBtn(){ $('#btn-sound').textContent = state.sound?'🔊 Звук вкл.':'🔇 Звук выкл.'; }

function showRest(){
  const fives=state.grades.filter(g=>g.grade===5).length;
  $('#rest-title').textContent=state.name+' сегодня большая молодец!';
  $('#rest-text').textContent='Сыграно игр сегодня: '+state.dayRounds+', пятёрок уже '+fives+
    ', сердечек за старание '+(state.hearts||0)+'. Глазкам нужен отдых: попрыгай, попей водички, порисуй. '+
    'Завтра будет ещё больше пятёрок!';
  openModal($('#rest'));
  say('rest', 'Хватит играть, глазкам нужен отдых. Завтра будет ещё больше пятёрок!');
}
/* окно отдыха не выбрасывает ребёнка с карты плавания: возвращаем туда, откуда он плыл */
function afterRestWhere(){
  const j=$('#view-journey');
  if((j && j.classList.contains('active')) || (R && R.island)){ renderJourney(); showView('journey'); }
  else { renderHub(); showView('hub'); }
}
$('#rest-ok').addEventListener('click',()=>{ $('#rest').classList.add('hidden'); afterRestWhere(); });
$('#rest-more').addEventListener('click',()=>{ state._extra=true; $('#rest').classList.add('hidden'); afterRestWhere(); });

/* ------------------------------ дневник ------------------------------ */
function updateHeaderStats(){
  $('#stars-count').textContent=state.stars;
  const h=$('#hearts-count'); if(h) h.textContent=(state.hearts||0);
  const sc=$('#sticker-count'); if(!sc) return;
  sc.textContent=(state.stickers||[]).length;
  /* счётчик наклеек светится золотом, если в коллекции уже есть сказочная 👑 */
  const chip=sc.closest('.chip');
  if(chip) chip.classList.toggle('chip-legend', (state.stickers||[]).some(s=>s && s.tier==='legend'));
}
/* стена наклеек по цветам «блеска»: обычные, блестящие, сказочные */
function stickerGroups(){
  return [['common','Обычные 🏅'],['rare','Блестящие ✨ · редкие'],['legend','Сказочные 👑 · очень редкие']].map(pair=>{
    const tier=pair[0], label=pair[1];
    const items=(state.stickers||[]).filter(s=>((s && s.tier)||'common')===tier);
    if(!items.length) return '';
    return '<div class="sticker-group'+(tier==='common'?'':' '+tier)+'">'+
      '<span class="sg-title">'+label+' · '+items.length+'</span>'+
      items.map(s=>'<span class="sticker '+TIER_CLS[tier]+'">'+s.e+'</span>').join('')+'</div>';
  }).join('');
}
/* полка медалей: в дневнике — все медали (полученные и те, что ещё ждут),
   на главной — только полученные */
function medalShelf(el, onlyGot){
  if(!el) return;
  const got=state.medals||[];
  if(onlyGot){
    el.innerHTML = got.length
      ? '<span class="hm-label">Медали Киры:</span>'+got.map(id=>{
          const m=medalById(id); if(!m) return '';
          return '<span class="medal-mini got'+(m.tier==='legend'?' legend':'')+'" title="'+fmt(m.d)+'">'+m.e+' '+m.t+'</span>';
        }).join('')
      : '<span class="hm-empty">Медали появятся за первые успехи — медаль «Первая пятёрка» уже совсем близко 🌟</span>';
    return;
  }
  el.innerHTML = MEDALS.map(m=>{
    const has=got.indexOf(m.id)>=0;
    return '<div class="medal-chip'+(has?' got':'')+(m.tier==='legend'?' legend':'')+'">'+
      '<span class="m-e">'+(has?m.e:'🔒')+'</span><span class="m-t">'+m.t+'</span>'+
      '<span>'+fmt(m.d)+'</span></div>';
  }).join('');
}
function renderDiary(){
  updateHeaderStats();
  const gs=state.grades;
  const fives=gs.filter(g=>g.grade===5).length, fours=gs.filter(g=>g.grade===4).length;
  const avg = gs.length? (gs.reduce((a,b)=>a+b.grade,0)/gs.length).toFixed(2) : '—';
  $('#diary-stats').innerHTML=
    stat(gs.length,'иг сыграно')+stat(fives,'пятёрок')+stat(fours,'четвёрок')+
    stat(state.stars,'звёздочек ⭐','gold')+stat((state.hearts||0),'сердечек 💗')+
    stat((state.stickers||[]).length,'наклеек 🏅','mint')+
    stat((state.medals||[]).length+' из '+MEDALS.length,'медалей 🏆','sky')+
    stat(avg,'средняя оценка');
  medalShelf($('#medal-shelf'), false);
  renderPassport();
  const wall=$('#sticker-wall');
  const groups=stickerGroups();
  wall.innerHTML = groups ||
    '<div class="sticker-empty">Наклейки появятся, когда '+state.name+' получит первую пятёрку — они бывают обычные, блестящие ✨ и сказочные 👑.</div>';
  const t=$('#diary-table');
  if(!gs.length){ t.innerHTML='<tr><td class="empty-note">Пока пусто. Сыграй в любую игру — и сюда поставят оценку.</td></tr>'; return; }
  const rows=gs.slice().reverse().map(g=>
    '<tr><td>'+dateLabel(g.d)+'</td><td>'+g.subject+'</td><td>'+g.game+'</td>'+
    '<td class="grade g'+g.grade+'">'+g.grade+'</td><td>'+(g.stars?'⭐'.repeat(Math.min(5,g.stars)):'')+'</td>'+
    '<td>'+(g.clean?'без ошибок ✨':(g.hints?('подсказок: '+g.hints):'старалась'))+'</td></tr>').join('');
  t.innerHTML='<tr><th>Дата</th><th>Раздел</th><th>Игра</th><th>Оценка</th><th>Звёзды</th><th>Как старалась</th></tr>'+rows;
}
function stat(v,l,cls){
  return '<div class="stat'+(cls?(' '+cls):'')+'"><div class="stat-val">'+v+'</div><div class="stat-lbl">'+l+'</div></div>';
}
$('#btn-print').addEventListener('click',()=>{ renderDiary(); showView('diary'); setTimeout(()=>window.print(),250); });
function parentLock(){
  const a=2+rnd(7), b=2+rnd(7);
  const ans=prompt('Проверка для взрослых: сколько будет '+a+' + '+b+'?');
  return ans!==null && Number(String(ans).trim())===(a+b);
}
$('#btn-clear-diary').addEventListener('click',()=>{
  if(!parentLock()) return;
  if(!confirm('Удалить все оценки, наклейки, сердечки и медали? Звёздочки и уровень тоже обнулятся.')) return;
  state.grades=[]; state.stickers=[]; state.best={}; state.stars=0; state.hearts=0;
  state.medals=[]; state.chestN=0; state.chestOpens=0;
  state.xp=0; state.streak=0; state.streakGap=0; state.lastDay=null; state.daily={date:'', game:'', done:false};
  save(); updateHeaderStats(); paintLevel(); renderDiary(); renderHub();
});

/* ------------------------------ взрослым ------------------------------ */
function renderAdults(){
  $('#set-name').value=state.name;
  $('#set-diff').value=state.diff;
  $('#set-sound').checked=!!state.sound;
  $('#set-limit').checked=!!state.limit;
  const restChk=$('#set-restnag'); if(restChk) restChk.checked = state.restNag!==false;
  const limitLbl = restChk && restChk.closest('.check');
  if(limitLbl) limitLbl.previousElementSibling.style.opacity = (state.restNag===false)?'.62':'1';
  $('#set-foreign').checked=!!state.speakForeign;
  $('#set-sparkle').checked=!!state.sparkles;
  fillNeuralList();
  fillVoiceList();
  paintClipList();
  const rl=$('#set-rate'); if(rl) rl.value=Number(state.voiceRate)||0.93;
  const rv=$('#rate-val'); if(rv) rv.textContent=rateWord(state.voiceRate);
  $('#voice-info').textContent=voiceInfoText();
  applyUI();
  $('#plan-table').innerHTML='<tr><th>День</th><th>Занятие 1</th><th>Занятие 2</th><th>Занятие 3</th></tr>'+
    PLAN.map(r=>'<tr>'+r.map((c,i)=>'<td>'+c+'</td>').join('')+'</tr>').join('');
  $('#book-table').innerHTML='<tr><th>Пособие</th><th>Чему учит</th><th>Игра на сайте</th></tr>'+
    BOOKS.map(r=>'<tr><td>'+r[0]+'<br><small style="color:#8a7fb0">'+(r[3]||'')+'</small></td><td>'+r[1]+'</td><td>'+r[2]+'</td></tr>').join('');
  $('#bookmap-table').innerHTML='<tr><th>Занятия книги</th><th>Страницы</th><th>Чему учит занятие</th><th>Игры на сайте</th></tr>'+
    BOOK_MAP.map(r=>'<tr><td><b>'+r[0]+'</b></td><td>с. '+r[1]+'</td><td>'+r[2]+'</td><td>'+r[3]+'</td></tr>').join('');
  const bm=$('#bookmap-table');
  if(bm && bm.parentNode && !document.getElementById('pet-note')){
    const p=document.createElement('p'); p.id='pet-note'; p.className='pet-note';
    p.textContent='Игры по методике Л. Г. Петерсон разложены по обычным темам: 🔢 Математика, 🧠 Логика и память, 🔤 Азбука и грамотея, 🌍 Мир вокруг, ✍️ Прописи и рука и 📐 Линии, фигуры и углы. Все эти игры помечены значком 👣 «по Петерсон» — их '+allGames().filter(x=>x.g.pet).length+', и на главной есть фильтр «Только по Петерсон».';
    bm.parentNode.insertBefore(p, bm);
  }
  /* вторая карта книги: тетрадь «Игралочка», часть 3 (данные в data4.js) */
  const ig=$('#igmap-table');
  if(ig && typeof IGR_MAP !== 'undefined'){
    ig.innerHTML='<tr><th>Занятия тетради</th><th>Страницы</th><th>Чему учит занятие</th><th>Игры на сайте</th></tr>'+
      IGR_MAP.map(r=>'<tr><td><b>'+r[0]+'</b></td><td>с. '+r[1]+'</td><td>'+r[2]+'</td><td>'+r[3]+'</td></tr>').join('');
  }
  const sk=$('#skills-list');
  sk.innerHTML=SKILLS.map((s,i)=>
    '<label class="check"><input type="checkbox" data-i="'+i+'" '+(state.skills[i]?'checked':'')+'> '+s+'</label>').join('');
  sk.querySelectorAll('input').forEach(inp=>inp.addEventListener('change',()=>{
    state.skills[inp.dataset.i]=inp.checked; save();
  }));
  /* что сайт не смог озвучить нейро-голосом — это видно только из практики */
  const mi=$('#miss-info');
  if(mi){
    const miss=audioMissList();
    const man=(typeof window!=='undefined' && window.AUDIO_MANIFEST) ? window.AUDIO_MANIFEST : null;
    const sp=neuralSpeakerInUse();
    const reg=(man && man.speakers && man.speakers[sp]) ? Object.keys(man.speakers[sp]).length : 0;
    let head;
    if(!man){
      head='Список нейро-записей (<b>audio/manifest.js</b>) не найден — сайт говорит голосом браузера.';
    } else if(audioBrokenCount()>0){
      head='Нейро-записей в списке: <b>'+reg+'</b> (голос '+sp+'). <b>⚠️ Не загрузилось файлов в этой сессии: '
        +audioBrokenCount()+'</b>. Значит папки <b>audio/'+sp+'/</b> рядом с сайтом нет '
        +'(например, сайт открыт с GitHub Pages, а mp3 в репозиторий не клали) или файл повреждён. '
        +'Озвучка сама перешла на голос браузера — тишины не будет.';
    } else {
      head='Нейро-записей в списке: <b>'+reg+'</b> (голос '+sp+'), все загружаются нормально 🎙';
    }
    const body = !miss.length
      ? ' Ни одна прозвучавшая здесь фраза не потерялась.'
      : (' Сайт не нашёл нейро-запись для <b>'+miss.length+'</b> фраз(ы). Такие фразы звучат запасным голосом браузера, '
         +'а если русского голоса на устройстве нет — молчат (вот откуда «пропадают слова»). '+
         'Скачайте список, положите файл в <b>tools/extra_phrases.txt</b> и запустите <b>python tools/generate_audio.py</b> — '
         +'эти фразы будут озвучены нейро-голосом.');
    mi.innerHTML = head+body;
  }
}
(function wireAudioMiss(){
  const be=$('#btn-miss-export');
  if(be) be.addEventListener('click',()=>{
    const list=audioMissList();
    if(!list.length){ toast('Пропущенных фраз нет — озвучка полная 🎙', '✅'); return; }
    const txt='# фразы, которые сайт не нашёл в нейро-озвучке (сгенерировано сайтом)\n'+list.map(m=>m.t).join('\n');
    try{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));
      a.download='extra_phrases.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href), 5000);
      toast('Скачали '+list.length+' фраз(ы) — положите файл в tools/extra_phrases.txt', '⬇');
    }catch(e){ toast('Не удалось скачать список', '⚠️'); }
  });
  const bc=$('#btn-miss-clear');
  if(bc) bc.addEventListener('click',()=>{ state.audioMiss=[]; save(); renderAdults(); toast('Список пропусков очищен', '🧹'); });
})();
$('#set-name').addEventListener('input',e=>{
  state.name=((e.target.value||'').replace(/[<>&"']/g,'').trim())||'Кира';
  $('#kid-name-top').textContent=state.name; $('#kid-name-hero').textContent=state.name; save();
});
$('#set-diff').addEventListener('change',e=>{ state.diff=e.target.value; save(); renderHub(); speak('Уровень: '+state.diff); });
$('#set-sound').addEventListener('change',e=>{ state.sound=e.target.checked; save(); paintSoundBtn(); });
$('#set-limit').addEventListener('change',e=>{ state.limit=e.target.checked; save(); });
$('#set-restnag').addEventListener('change',e=>{
  state.restNag=e.target.checked; save();
  $('#set-limit').closest('.check').style.opacity = state.restNag? '1' : '.62';
  const info=$('#voice-info');
  if(info) info.textContent = state.restNag
    ? '🔉 Напоминание об отдыхе включено: после 4 игр подряд '+state.name+' увидит окно «глазкам нужен отдых» и услышит голосок.'
    : '🙂 Напоминание об отдыхе выключено: окно после 4 игр появляться не будет. Ограничение «не больше 4 игр» при этом можно оставить включённым — счётчик игр в дневнике продолжает работать.';
});
$('#set-foreign').addEventListener('change',e=>{ state.speakForeign=e.target.checked; save(); });
function rateWord(r){
  const x=Number(r)||0.93;
  if(x<=0.7) return 'совсем медленно';
  if(x<=0.85) return 'медленно';
  if(x<=1.0) return 'обычным темпом';
  return 'быстро';
}
function unlockSpeech(){ try{ window.speechSynthesis.resume(); }catch(e){} }
$('#btn-voice-test').addEventListener('click',()=>{
  ac(); unlockSpeech(); state.sound=true; save(); paintSoundBtn();
  const cb=$('#set-sound'); if(cb) cb.checked=true;
  speak(dative(state.name)+', пятёрка! Умница, '+state.name+'!', true);
  if(!pickVoice()){
    $('#voice-info').textContent='🔉 Русский голос не найден: прозвучал только субтитр «'+dative(state.name)+', пятёрка!». '+
      (HOWTO[speechPlatform()]||'')+' Либо включите галочку «Озвучивать даже без русского голоса».';
  }
});
(function wireVoiceControls(){
  const sel=$('#set-voice');
  if(sel){
    sel.addEventListener('change',e=>{
      state.voiceName=e.target.value||''; save(); unlockSpeech();
      $('#voice-info').textContent=voiceInfoText();
      ac(); state.sound=true; save(); paintSoundBtn();
      const cb=$('#set-sound'); if(cb) cb.checked=true;
      speak(dative(state.name)+', пятёрка! Тебе нравится, как я говорю?', true);
    });
  }
  const rl=$('#set-rate');
  if(rl){
    rl.addEventListener('input',e=>{ state.voiceRate=Number(e.target.value)||0.93; save();
      const rv=$('#rate-val'); if(rv) rv.textContent=rateWord(state.voiceRate); });
    rl.addEventListener('change',()=>{ ac(); unlockSpeech(); speak('Привет, '+state.name+'! '+dative(state.name)+', пятёрка!', true); });
  }
  const pv=$('#btn-voice-preview');
  if(pv) pv.addEventListener('click',()=>{
    ac(); unlockSpeech(); state.sound=true; save(); paintSoundBtn();
    const cb=$('#set-sound'); if(cb) cb.checked=true;
    speak(dative(state.name)+', пятёрка! Молодец, '+state.name+'! Солнышко светит, а мы учимся дальше.', true);
    $('#voice-info').textContent=voiceInfoText();
  });
  const rf=$('#btn-voice-refresh');
  if(rf) rf.addEventListener('click',()=>{
    voicePolls=0; watchVoices();
    setTimeout(()=>{ $('#voice-info').textContent=voiceInfoText(); }, 900);
  });
})();
const btnExp=$('#btn-export'), btnImp=$('#btn-import'), impFile=$('#import-file');
if(btnExp) btnExp.addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='kira-progress-'+todayKey()+'.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  toast('Резервная копия сохранена','💾','');
});
if(btnImp && impFile){
  btnImp.addEventListener('click',()=>impFile.click());
  impFile.addEventListener('change',e=>{
    const f=e.target.files && e.target.files[0]; if(!f) return;
    const fr=new FileReader();
    fr.onload=()=>{
      try{
        const parsed=JSON.parse(String(fr.result||''));
        if(!parsed || typeof parsed!=='object' || Array.isArray(parsed)) throw new Error('Неверный формат');
        const st=Object.assign({},DEF,parsed);
        st.ui=Object.assign({theme:'auto', fs:1}, parsed.ui||{});
        sanitizeState(st);
        migrate(st);
        state=st; save(); applyUI(); updateHeaderStats(); paintLevel(); renderAdults(); renderDiary(); renderHub();
        toast('Прогресс восстановлен!','📂','medal');
      }catch(err){ alert('Не удалось прочитать файл резервной копии: '+err.message); }
    };
    fr.readAsText(f);
    impFile.value='';
  });
}
$('#btn-reset').addEventListener('click',()=>{
  if(!parentLock()) return;
  if(!confirm('Сбросить весь прогресс: оценки, звёздочки, наклейки, сердечки, медали и галочки умений?')) return;
  const keep={ name:state.name, sound:state.sound, diff:state.diff, limit:state.limit,
               restNag:state.restNag, speakForeign:state.speakForeign, sparkles:state.sparkles,
               voiceName:state.voiceName, voiceRate:state.voiceRate,
               ui:Object.assign({}, DEF.ui, state.ui||{}) };
  state=Object.assign({},DEF,keep);
  state.stickers=[]; state.medals=[]; state.grades=[]; state.best={}; state.skills={};
  save(); applyUI(); updateHeaderStats(); paintLevel(); renderAdults(); renderDiary(); renderHub();
});

