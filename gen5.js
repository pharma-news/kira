/* ============================================================
   gen5.js — ГЕНЕРАТОРЫ трёх игр по методике Петерсон «Игралочка»
   (предлоги «на», «над», «под», «в»). Данные — в data5.js.

   Файл подключается после app.js и gen4.js (дописывает генераторы в GEN).

   Три игры идут по методике «от действия к слову»:
   1. «Прятки с игрушкой» (ig.hide): игрушка даёт команду, ребёнок
       выбирает картинку-сцену, где игрушка оказалась. Направление:
       слово → картинка (понимание команды).
   2. «Где живёт предмет?» (ig.living): показана сцена, ребёнок
       выбирает фразу, где лежит фишка. Направление: картинка → слово
       (называние предлога — мостик к тетрадям Петерсон).
   3. «Бывает — не бывает» (ig.yesno): словесная игра на закрепление;
       после верного ответа показывается и произносится исправление.
   ============================================================ */

/* ============================================================
   ТОЧНЫЕ СЦЕНЫ-РИСУНКИ ДЛЯ ПРЕДЛОГОВ
   ------------------------------------------------------------
   Раньше сцены собирались из двух наложенных эмодзи — у эмодзи
   «кровать»/«стул» много пустого места внутри символа, и «на»
   сливалось с «над». Теперь место рисуется простыми фигурами
   (viewBox 160×150, пол — линия y=134), а игрушка ставится в
   точных координатах, как в тетрадях Петерсон:
     на  — низ игрушки ТОЧНО НА поверхности места (касается);
     над — игрушка висит в воздухе с явным зазором 22–26 и чуть
           «плавается» (animation), так что зазор виден всегда;
     под — игрушка стоит на полу ПОД местом;
     в   — игрушка ВНУТРИ: у коробки низ скрыт передней стенкой
           (видно только верх из «рта»), у шкафа — виден в тёмном
           отсеке между створками.
   ============================================================ */

const IG_PREP_FLOOR='<line x1="14" y1="134" x2="146" y2="134" stroke="#d9c6b2" stroke-width="3" stroke-linecap="round"/>';

/* прямоугольник со скруглением и обводкой */
function igPR(x,y,w,h,fill,stroke,sw){
  return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+fill+'"'+
    (stroke?' stroke="'+stroke+'" stroke-width="'+(sw||3)+'"':'')+'/>';
}
/* игрушка-эмодзи: x — центр, bottom — где должен быть НИЗ игрушки.
   Замерено в браузере: при dominant-baseline=central и font-size 30
   низ глифа эмодзи лёг на ~5 единиц ниже y+15, поэтому компенсация:
   y = bottom - 20 => низ глифа точно на поверхности (или на полу). */
function igPItem(x,bottom,e,float){
  return '<text x="'+x+'" y="'+(bottom-20)+'" font-size="30" text-anchor="middle" '+
    'dominant-baseline="central"'+(float?' class="fl"':'')+'>'+e+'</text>';
}
/* тень контакта: для «на» рисуем под игрушкой тёмное пятнышко на поверхности —
   так «касается» видно даже на маленькой карточке и без анимации */
function igShadow(x,y,w){
  return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+(w||15)+'" ry="3.5" fill="#5b4632" opacity="0.28"/>';
}
/* пунктирная линия зазора: для «над» показываем пустоту между игрушкой и
   поверхностью — прямая подсказка «между ними воздух, игрушка не касается» */
function igGap(x,yItem,ySurf){
  return '<line x1="'+x+'" y1="'+(yItem+3)+'" x2="'+x+'" y2="'+(ySurf-3)+
    '" stroke="#8d97ad" stroke-width="2" stroke-dasharray="3 4" opacity="0.75"/>';
}

/* рисунки мест: координаты подобраны так, что «на» и «над»
   различаются даже на маленькой карточке (касание против зазора) */
const IG_PREP_PICS={
  /* открытая коробка: задняя стенка 70..96, тёмный «рот» 88..96,
     передняя стенка 96..134. «В» — игрушка ниже, её низ закрыт
     передней стенкой; «на» — сидит на верхней кромке (y=70). */
  'коробка':function(prep,e){
    const back =igPR(52,70,56,26,'#b97a3f');
    const mouth=igPR(52,88,56,8,'#4f3113');
    const front=igPR(50,96,60,38,'#e0a96d','#9c6b35');
    if(prep==='в')   return IG_PREP_FLOOR+back+mouth+igPItem(80,110,e)+front;
    if(prep==='на')  return IG_PREP_FLOOR+back+mouth+front+igShadow(80,71)+igPItem(80,70,e);
    if(prep==='над') return IG_PREP_FLOOR+back+mouth+front+igGap(80,36,70)+igPItem(80,36,e,true);
    /* под: коробка приподнята (низ на y=104), игрушка на полу под ней */
    return IG_PREP_FLOOR+igPItem(80,134,e)+
      igPR(52,40,56,26,'#b97a3f')+igPR(52,58,56,8,'#4f3113')+
      igPR(50,66,60,38,'#e0a96d','#9c6b35');
  },
  /* шкаф: корпус 50..134, тёмный отсек 54..96 (высотой под игрушку),
     полка y=98, две створки 102..132. «В» — игрушка целиком в отсеке;
     «на» — на верхней кромке (y=50); «над» — висит с зазором 22;
     «под» — шкаф на ножках, игрушка выглядывает из-под него. */
  'шкаф':function(prep,e){
    if(prep==='под'){
      return IG_PREP_FLOOR+igPItem(80,134,e)+
        igPR(58,112,7,22,'#8a5a2b')+igPR(95,112,7,22,'#8a5a2b')+
        igPR(56,44,48,68,'#b0793f','#7a4f22')+
        igPR(62,50,36,30,'#4f3113')+
        '<line x1="62" y1="82" x2="98" y2="82" stroke="#7a4f22" stroke-width="2"/>'+
        igPR(62,86,16,22,'#c98d4f','#7a4f22',2)+igPR(82,86,16,22,'#c98d4f','#7a4f22',2)+
        '<circle cx="76" cy="97" r="2" fill="#5d3a17"/><circle cx="84" cy="97" r="2" fill="#5d3a17"/>';
    }
    const body=igPR(56,50,48,84,'#b0793f','#7a4f22')+
      igPR(62,54,36,42,'#4f3113')+
      '<line x1="62" y1="98" x2="98" y2="98" stroke="#7a4f22" stroke-width="2"/>'+
      igPR(62,102,16,30,'#c98d4f','#7a4f22',2)+igPR(82,102,16,30,'#c98d4f','#7a4f22',2)+
      '<circle cx="76" cy="117" r="2" fill="#5d3a17"/><circle cx="84" cy="117" r="2" fill="#5d3a17"/>';
    if(prep==='в')   return IG_PREP_FLOOR+body+igPItem(80,95,e);
    if(prep==='на')  return IG_PREP_FLOOR+body+igShadow(80,51)+igPItem(80,50,e);
    /* над */        return IG_PREP_FLOOR+body+igGap(80,18,50)+igPItem(80,18,e,true);
  },
  /* стул (вид сбоку, спинка слева): спинка 52..104, сиденье 96..105,
     ножки 105..134. «На» — на сиденье; «над» — висит над сиденьем
     справа от спинки с зазором 26; «под» — на полу между ножками. */
  'стул':function(prep,e){
    const chair=igPR(50,52,9,52,'#c98d4f','#8a5a2b')+
      igPR(50,96,54,9,'#e0a96d','#8a5a2b')+
      igPR(52,105,7,29,'#c98d4f','#8a5a2b',2)+igPR(95,105,7,29,'#c98d4f','#8a5a2b',2);
    if(prep==='на')  return IG_PREP_FLOOR+chair+igShadow(82,97)+igPItem(82,96,e);
    if(prep==='под') return IG_PREP_FLOOR+chair+igPItem(77,134,e);
    /* над */        return IG_PREP_FLOOR+chair+igGap(82,60,96)+igPItem(82,60,e,true);
  },
  /* кровать (вид сбоку, изголовье слева): матрас 86..102, подушка
     78..88, ножки-стойки до пола. «На» — на матрасе справа от
     подушки; «над» — висит над матрасом с зазором 26; «под» — на
     полу под матрасом между стойками. */
  'кровать':function(prep,e){
    const bed=igPR(40,56,9,78,'#b0793f','#7a4f22')+
      igPR(113,78,8,56,'#b0793f','#7a4f22')+
      igPR(46,86,70,16,'#eef1f8','#8a93b8')+
      igPR(50,78,20,10,'#ffffff','#8a93b8',2);
    if(prep==='на')  return IG_PREP_FLOOR+bed+igShadow(88,87)+igPItem(88,86,e);
    if(prep==='под') return IG_PREP_FLOOR+bed+igPItem(80,134,e);
    /* над */        return IG_PREP_FLOOR+bed+igGap(84,50,86)+igPItem(84,50,e,true);
  },
  /* платок: ткань-домиком (вершина y=77). «На» — на вершине;
     «над» — висит над вершиной; «под» — игрушка под тканью и видна
     сквозь неё (полупрозрачная ткань поверх игрушки). */
  'платок':function(prep,e){
    const dome=function(op){
      return '<path d="M44,134 Q80,20 116,134 Z" fill="#e05c7a" fill-opacity="'+op+'" '+
        'stroke="#a33c55" stroke-width="3" stroke-linejoin="round"/>';
    };
    if(prep==='под') return IG_PREP_FLOOR+igPItem(80,134,e)+dome('0.5');
    if(prep==='на')  return IG_PREP_FLOOR+dome('1')+igShadow(80,79,11)+igPItem(80,77,e);
    /* над */        return IG_PREP_FLOOR+dome('1')+igGap(80,41,77)+igPItem(80,41,e,true);
  }
};

function igPrepScene(placeT, itemE, prep){
  const draw=IG_PREP_PICS[placeT];
  if(!draw) return '';
  /* viewBox с запасом сверху (-20): игрушка в сцене «над» может
     подниматься анимацией и не обрезаться краем картинки */
  return '<svg class="ig-scene2" viewBox="0 -20 160 170" aria-hidden="true">'+draw(prep,itemE)+'</svg>';
}

/* ---------- команда игрушки для «Прятки с игрушкой» ----------
   Падежи уже готовы в IG_PLACES: acc — направление («в коробку»,
   «на стул», «под кровать»), gen — «над коробкой». */
function igHideCmd(toy, place, prep){
  if(prep==='в')   return toy.t+' хочет спрятаться в '+place.acc;
  if(prep==='на')  return toy.t+' хочет запрыгнуть на '+place.acc;
  if(prep==='над') return toy.t+' хочет попрыгать над '+place.gen;
  return toy.t+' хочет спрятаться под '+place.acc; /* под */
}

/* ============================================================
   1. «Прятки с игрушкой»: команда → выбрать картинку-сцену.
   Обманки — другие предлоги ТОГО ЖЕ места: меняется только
   предлог, место и игрушка постоянны — ребёнок учится именно
   различать предлоги.
   ============================================================ */
GEN['ig.hide']=function(){
  const used={};
  return function(){
    let toy,place,prep,key,tries=0;
    do{
      toy=pick(IG_TOYS); place=pick(IG_PLACES);
      const keys=Object.keys(place.prep);
      prep=pick(keys);
      key=toy.t+place.t+prep; tries++;
    }while(used[key]&&tries<30);
    used[key]=1;
    const opts=shuffle(Object.keys(place.prep).slice());
    const cmd=igHideCmd(toy,place,prep);
    return {
      promptHtml:'<div class="ig-say-bubble"><span class="ig-say-toy">'+toy.e+'</span>'+
                 '<span class="ig-say-txt">'+cap(cmd)+'.</span></div>',
      prompt:'Где игрушка? Выбери картинку и проговори фразу вслух',
      speak:cap(cmd)+'. Выбери картинку, где игрушка оказалась.',
      options:opts.map(p=>({html:igPrepScene(place.t,toy.e,p), cls:'pic-opt'})),
      answer:opts.indexOf(prep),
      hint:'Игрушка оказалась '+place.prep[prep]+'. Найди картинку с таким положением.'
    };
  };
};

/* ============================================================
   2. «Где живёт предмет?»: сцена → выбрать фразу.
   Это обратное направление по сравнению с «Прятками»: ребёнок
   сам называет положение — как в тетрадях Петерсон, где нужно
   отметить и проговорить, где лежит фишка.
   ============================================================ */
GEN['ig.living']=function(){
  const used={};
  return function(){
    let item,place,prep,key,tries=0;
    do{
      item=pick(IG_LIVING_ITEMS); place=pick(IG_PLACES);
      const keys=Object.keys(place.prep);
      prep=pick(keys);
      key=item.t+place.t+prep; tries++;
    }while(used[key]&&tries<30);
    used[key]=1;
    const opts=shuffle(Object.keys(place.prep).slice());
    return {
      promptHtml:igPrepScene(place.t,item.e,prep),
      prompt:'Куда положили фишку? Выбери фразу',
      speak:'Посмотри на картинку. Выбери фразу, которая правильно рассказывает, где лежит фишка.',
      options:opts.map(p=>({t:cap(item.t)+' '+place.prep[p], cls:'long'})),
      answer:opts.indexOf(prep),
      hint:'Посмотри ещё раз: '+item.t+' '+place.prep[prep]+'. Выбери эту фразу.'
    };
  };
};

/* ============================================================
   3. «Бывает — не бывает»: словесная игра на закрепление.
   goodMsg произносится после верного ответа — так ребёнок слышит
   исправление неправильной фразы (принцип Петерсон: ошибка
   сразу исправляется правильной).
   ============================================================ */
GEN['ig.yesno']=function(){
  const used={};
  return function(){
    let it,tries=0;
    do{ it=pick(IG_YESNO); tries++; }while(used[it.ph]&&tries<30);
    used[it.ph]=1;
    const opts=shuffle(['Бывает','Не бывает']);
    return {
      promptHtml:'<div class="ig-yesno-phrase">«'+it.ph+'»</div>',
      prompt:'Бывает ли так? Ответь и, если нужно, исправь фразу',
      speak:'Послушай фразу: '+it.ph+'. Бывает так или не бывает?',
      options:opts.map(o=>({t:(o==='Бывает'?'👍 ':'🚫 ')+o, cls:'long'})),
      answer:opts.indexOf(it.ok?'Бывает':'Не бывает'),
      hint: it.ok
        ? 'Подумай: так действительно бывает в жизни. Ответь «Бывает».'
        : 'Не бывает. Правильно так: «'+it.fix+'».',
      goodMsg: it.ok
        ? 'Верно, так бывает!'
        : 'Верно, не бывает! Правильно так: '+it.fix+'.'
    };
  };
};