/* ============================================================
   islands.js — «Архипелаг Киры»: игра-путешествие
   ------------------------------------------------------------
   75 учебных заданий разложены на 15 островков ровно по 5 заданий.
   В каждом островке задания из разных тем, чтобы за одно плавание
   Кира и буквы почитала, и посчитала, и порисовала.

   Порядок важен: островок №2 открывается, когда пройден островок №1
   (все 5 заданий островка имеют оценку в дневнике).
   Задания «Зарядка» и «Гимнастика для глаз» в маршрут не входят —
   это привал, он доступен всегда.

   Поле tasks — это id игр из data.js / data2.js / data3.js / data4.js.
   Проверить, что ни одно задание не потерялось и не повторилось,
   можно так: node tools/check_islands.js
   ============================================================ */

/* общий приз за открытый островок: звёздочки, сердечки, опыт и наклейка */
const JOURNEY_PRIZE = { stars: 6, hearts: 2, xp: 12 };

/* координаты островков на карте плавания: море — 1000 × 800 условных клеток.
   Островки стоят тремя ровными рядами по пять: 1–5 слева направо,
   6–10 справа налево, 11–15 снова слева направо — так маршрут читается
   как настоящая дорожка парусника и ничего не накладывается друг на друга. */
const MAP_COLS = [110, 300, 490, 680, 870];
const MAP_ROWS = [150, 400, 650];

/* дорожка заданий внутри островка: пять «камешков» идут зигзагом по пляжу.
   Координаты — в процентах ширины/высоты самой островковой карты. */
const TRAIL_SHAPES = [
  [[12,68],[30,38],[50,60],[70,32],[88,56]],
  [[14,52],[32,70],[50,36],[68,62],[86,30]],
  [[16,64],[34,32],[52,56],[70,28],[88,52]]
];
function trailShape(i){ return TRAIL_SHAPES[(i||0) % TRAIL_SHAPES.length]; }
const JOURNEY_STICKERS = ['⛵','🏝️','🗺️','🧭','🐚','🦜','🐬','🌊','🏰','🔭','⚓','🦀'];

/* art — какая картинка острова рисуется на карте: у каждого островка своя,
   чтобы архипелаг был разным и его хотелось исследовать.
   Рисунки собирает функция isleArtSVG() в app.js. */
const ISLANDS = [
  {
    id:'isle1', emoji:'🏝️', name:'Остров Первых Шагов', color:'#4b8ef1', art:'palm',
    story:'Здесь парусник только отчаливает. Пять первых заданий — и на острове заиграет флаг!',
    tasks:['countIt','findLetter','alive','oddOut','tracePath']
  },
  {
    id:'isle2', emoji:'⛵', name:'Бухта Букварика', color:'#0aa3a3', art:'bay',
    story:'В бухте тихо: буквы смотрят на тебя с волн, а картинки прячутся за парусом.',
    tasks:['compareIt','wordPicture','shapes','pattern','homes']
  },
  {
    id:'isle3', emoji:'🐚', name:'Ракушечный мыс', color:'#ff6f91', art:'shells',
    story:'На мысу полно ракушек: в каждой спрятан звук, цифра и целая дорожка.',
    tasks:['mathOps','firstSound','seasons','sizeIt','traceLetter']
  },
  {
    id:'isle4', emoji:'🌴', name:'Пальмовый остров «Вспомни и найди»', color:'#2fa84f', art:'palms',
    story:'Вербочки, пальмы и ряды картинок: здесь тренируют память и внимательность.',
    tasks:['sequence','picWord','angles','memory','sylCount']
  },
  {
    id:'isle5', emoji:'🧭', name:'Остров Компаса', color:'#e0930a', art:'compass',
    story:'Компас показывает четыре стороны, а костяшки домино — четыре числа вокруг.',
    tasks:['petNeighbors','petSigns','bInside','times','igDomino']
  },
  {
    id:'isle6', emoji:'🦜', name:'Попугачий остров', color:'#7a54d6', art:'parrots',
    story:'Попугаи кричат гласными и путают корзинки: разложи — и не перепутай!',
    tasks:['petBonds','petGroup','vowelSort','materials','igMissing']
  },
  {
    id:'isle7', emoji:'🛤️', name:'Остров Кривых Дорожек', color:'#2fa84f', art:'roads',
    story:'Тропинки тут прямые, кривые и лучом — и каждая ведёт к своей цифре.',
    tasks:['petDiff','petSpace','bLine','safety','igPicMath']
  },
  {
    id:'isle8', emoji:'🍰', name:'Остров Половинок', color:'#f0783c', art:'pie',
    story:'Пирог делим поровну, а за столом сидят слова из букв — угадай, кто где.',
    tasks:['petParts','petTable','petTime','letterPos','igFence']
  },
  {
    id:'isle9', emoji:'🗝️', name:'Остров Спрятанных Кладов', color:'#e0930a', art:'treasure',
    story:'Кладоискателю нужны мерка, слово и глаз: что изменилось на карте?',
    tasks:['petMeasure','bChanged','lastSound','bAngle','igJars']
  },
  {
    id:'isle10', emoji:'🚌', name:'Мыс Семи Маршрутов', color:'#0aa3a3', art:'bus',
    story:'Автобусы, заплатки и правила сразу для двух мешков — выбирай маршрут.',
    tasks:['petOrdinal','countShapes','transport','bPatch','igTwoRules']
  },
  {
    id:'isle11', emoji:'🚢', name:'Остров Старого Корабля', color:'#4b8ef1', art:'ship',
    story:'На палубе — клетки для диктанта, похожие буквы и кованый сундук с монетами.',
    tasks:['bStairs','memseq','lookalike','petDict','igShop']
  },
  {
    id:'isle12', emoji:'🏰', name:'Замок Фигур и Признаков', color:'#7a54d6', art:'castle',
    story:'В замке у каждой фигуры свой дом, а во дворе считают всё на пляже сразу.',
    tasks:['bSign','bAttr','igHouses','igScene','igTrain']
  },
  {
    id:'isle13', emoji:'🌋', name:'Вулкан Пропущенных Чисел', color:'#e0245e', art:'volcano',
    story:'Из кратера вылетают цифры, а некоторые пропали. Собери ряд и прочитай слово.',
    tasks:['bGaps','bSeq','bFourth','buildSyl','igDays']
  },
  {
    id:'isle14', emoji:'❄️', name:'Ледяная Гавань', color:'#3f87e0', art:'ice',
    story:'Тут тихо и холодно: узоры по клеточкам, замкнутые льдины и пары носков.',
    tasks:['bPairs','bCells','bClosed','igReadNum','jobs']
  },
  {
    id:'isle15', emoji:'🗼', name:'Маяк Отличниц', color:'#e9a72a', art:'lighthouse',
    story:'Финальный остров! Свет маяка видно всему архипелагу: пять последних заданий.',
    reward:{ stars:12, hearts:4, xp:30, sticker:'legend' },
    tasks:['bMeasure','igArrows','igFigures','buildWord','letterWrite']
  }
];

/* карта плавания: три ровных ряда по пять островков (змейкой) */
const MAP_POS = ISLANDS.map((_, i) => {
  const row = Math.floor(i / 5);
  const col = row % 2 === 0 ? i % 5 : 4 - (i % 5);   /* второй ряд — справа налево */
  return {x: MAP_COLS[col], y: MAP_ROWS[row]};
});

/* каждый третий островок даёт блестящую наклейку, последний — сказочную */
function islandPrize(idx, isl){
  const base = isl.reward ? Object.assign({}, JOURNEY_PRIZE, isl.reward) : Object.assign({}, JOURNEY_PRIZE);
  if(!base.sticker){
    if(idx === ISLANDS.length-1) base.sticker = 'legend';
    else if((idx+1) % 3 === 0)   base.sticker = 'rare';
  }
  return base;
}

/* текст-подсказка для взрослых: как устроен маршрут */
const JOURNEY_NOTE = 'Маршрут построен так, чтобы в каждом островке встретились разные темы: ' +
  'чтение, счёт, фигуры, логика и рука. Островок открывается, когда все пять заданий получили оценку в дневнике. ' +
  'Зарядка 👟 и гимнастика для глаз 👀 в маршрут не входят — это привал, играй их в любое время.';
