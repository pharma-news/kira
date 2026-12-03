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
const JOURNEY_STICKERS = ['⛵','🏝️','🗺️','🧭','🐚','🦜','🐬','🌊','🏰','🔭','⚓','🦀'];

const ISLANDS = [
  {
    id:'isle1', emoji:'🏝️', name:'Остров Первых Шагов', color:'#4b8ef1',
    story:'Здесь парусник только отчаливает. Пять первых заданий — и на острове заиграет флаг!',
    tasks:['countIt','findLetter','alive','oddOut','tracePath']
  },
  {
    id:'isle2', emoji:'⛵', name:'Бухта Букварика', color:'#0aa3a3',
    story:'В бухте тихо: буквы смотрят на тебя с волн, а картинки прячутся за парусом.',
    tasks:['compareIt','wordPicture','shapes','pattern','homes']
  },
  {
    id:'isle3', emoji:'🐚', name:'Ракушечный мыс', color:'#ff6f91',
    story:'На мысу полно ракушек: в каждой спрятан звук, цифра и целая дорожка.',
    tasks:['mathOps','firstSound','seasons','sizeIt','traceLetter']
  },
  {
    id:'isle4', emoji:'🌴', name:'Пальмовый остров «Вспомни и найди»', color:'#2fa84f',
    story:'Вербочки, пальмы и ряды картинок: здесь тренируют память и внимательность.',
    tasks:['sequence','picWord','angles','memory','sylCount']
  },
  {
    id:'isle5', emoji:'🧭', name:'Остров Компаса', color:'#e0930a',
    story:'Компас показывает четыре стороны, а костяшки домино — четыре числа вокруг.',
    tasks:['petNeighbors','petSigns','bInside','times','igDomino']
  },
  {
    id:'isle6', emoji:'🦜', name:'Попугачий остров', color:'#7a54d6',
    story:'Попугаи кричат гласными и путают корзинки: разложи — и не перепутай!',
    tasks:['petBonds','petGroup','vowelSort','materials','igMissing']
  },
  {
    id:'isle7', emoji:'🛤️', name:'Остров Кривых Дорожек', color:'#2fa84f',
    story:'Тропинки тут прямые, кривые и лучом — и каждая ведёт к своей цифре.',
    tasks:['petDiff','petSpace','bLine','safety','igPicMath']
  },
  {
    id:'isle8', emoji:'🍰', name:'Остров Половинок', color:'#f0783c',
    story:'Пирог делим поровну, а за столом сидят слова из букв — угадай, кто где.',
    tasks:['petParts','petTable','petTime','letterPos','igFence']
  },
  {
    id:'isle9', emoji:'🗝️', name:'Остров Спрятанных Кладов', color:'#e0930a',
    story:'Кладоискателю нужны мерка, слово и глаз: что изменилось на карте?',
    tasks:['petMeasure','bChanged','lastSound','bAngle','igJars']
  },
  {
    id:'isle10', emoji:'🚌', name:'Мыс Семи Маршрутов', color:'#0aa3a3',
    story:'Автобусы, заплатки и правила сразу для двух мешков — выбирай маршрут.',
    tasks:['petOrdinal','countShapes','transport','bPatch','igTwoRules']
  },
  {
    id:'isle11', emoji:'🚢', name:'Остров Старого Корабля', color:'#4b8ef1',
    story:'На палубе — клетки для диктанта, похожие буквы и кованый сундук с монетами.',
    tasks:['bStairs','memseq','lookalike','petDict','igShop']
  },
  {
    id:'isle12', emoji:'🏰', name:'Замок Фигур и Признаков', color:'#7a54d6',
    story:'В замке у каждой фигуры свой дом, а во дворе считают всё на пляже сразу.',
    tasks:['bSign','bAttr','igHouses','igScene','igTrain']
  },
  {
    id:'isle13', emoji:'🌋', name:'Вулкан Пропущенных Чисел', color:'#e0245e',
    story:'Из кратера вылетают цифры, а некоторые пропали. Собери ряд и прочитай слово.',
    tasks:['bGaps','bSeq','bFourth','buildSyl','igDays']
  },
  {
    id:'isle14', emoji:'❄️', name:'Ледяная Гавань', color:'#3f87e0',
    story:'Тут тихо и холодно: узоры по клеточкам, замкнутые льдины и пары носков.',
    tasks:['bPairs','bCells','bClosed','igReadNum','jobs']
  },
  {
    id:'isle15', emoji:'🗼', name:'Маяк Отличниц', color:'#e9a72a',
    story:'Финальный остров! Свет маяка видно всему архипелагу: пять последних заданий.',
    reward:{ stars:12, hearts:4, xp:30, sticker:'legend' },
    tasks:['bMeasure','igArrows','igFigures','buildWord','letterWrite']
  }
];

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
