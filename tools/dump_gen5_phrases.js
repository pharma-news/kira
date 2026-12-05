/* ============================================================
   dump_gen5_phrases.js — собирает ВСЕ фразы трёх игр про предлоги
   («Прятки с игрушкой», «Где живёт предмет?», «Бывает — не бывает»)
   и дописывает их в tools/task_phrases.txt, чтобы generate_audio.py
   озвучил их нейро-голосом (Silero).

   Зачем: команды игрушек и исправления фраз собираются на лету
   (конкатенация), регулярное выражение generate_audio.py их не видит.
   Здесь фразы перечисляются явным перебором — по всем комбинациям
   игрушка × место × предлог и по всем фразам IG_YESNO.

   ВАЖНО: текстовые шаблоны ниже синхронизированы с gen5.js.
   Скрипт содержит самопроверку: гоняет настоящие генераторы и
   требует, чтобы каждая произнесённая ими фраза была в списке.
   При изменении формулировок в gen5.js самопроверка упадёт —
   править и этот файл.

   Запуск из любой папки:  node tools/dump_gen5_phrases.js
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dir = path.join(__dirname, '..');
const outPath = path.join(dir, 'tools', 'task_phrases.txt');

/* ---- настоящие реализация pick/shuffle/cap, как в app.js ---- */
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = r[i]; r[i] = r[j]; r[j] = t; } return r; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---- загружаем data5.js и gen5.js в изолированный контекст ---- */
const ctx = {
  globalThis: {}, console, Math, JSON, Object, Array, String, Number, RegExp, Date,
  pick, shuffle, cap, state: { diff: 'средний' },
  rnd: n => Math.floor(Math.random() * n),
  addTo: () => {}, BOOKS: [], PETX: g => g, GEN: {}
};
vm.createContext(ctx);
/* data5.js: const-ы не попадают в контекст — выписываем их явно */
vm.runInContext(
  fs.readFileSync(path.join(dir, 'data5.js'), 'utf8') +
  '\n;globalThis.__IG={toys:IG_TOYS,places:IG_PLACES,items:IG_LIVING_ITEMS,yesno:IG_YESNO};',
  ctx, { filename: 'data5.js' });
vm.runInContext(fs.readFileSync(path.join(dir, 'gen5.js'), 'utf8'), ctx, { filename: 'gen5.js' });

const { toys, places, items, yesno } = ctx.globalThis.__IG;
const igHideCmd = ctx.igHideCmd;   /* настоящая функция из gen5.js */
if (typeof igHideCmd !== 'function') { console.error('igHideCmd не найден в gen5.js'); process.exit(1); }

/* ============================================================
   Шаблоны — ТОЧНЫЕ копии из gen5.js (см. шапку файла)
   ============================================================ */
const phrases = new Set();

/* 1. «Прятки с игрушкой»: команда + хинт */
for (const toy of toys) {
  for (const place of places) {
    for (const prep of Object.keys(place.prep)) {
      const cmd = igHideCmd(toy, place, prep);
      phrases.add(cap(cmd) + '. Выбери картинку, где игрушка оказалась.');          /* speak */
      phrases.add('Игрушка оказалась ' + place.prep[prep] + '. Найди картинку с таким положением.'); /* hint */
    }
  }
}

/* 2. «Где живёт предмет?»: speak фиксированный, hint — динамический */
phrases.add('Посмотри на картинку. Выбери фразу, которая правильно рассказывает, где лежит фишка.');
for (const item of items) {
  for (const place of places) {
    for (const prep of Object.keys(place.prep)) {
      phrases.add('Посмотри ещё раз: ' + item.t + ' ' + place.prep[prep] + '. Выбери эту фразу.');
    }
  }
}

/* 3. «Бывает — не бывает»: вопрос, хинт и исправление */
phrases.add('Подумай: так действительно бывает в жизни. Ответь «Бывает».');
phrases.add('Верно, так бывает!');
for (const it of yesno) {
  phrases.add('Послушай фразу: ' + it.ph + '. Бывает так или не бывает?');
  if (it.ok) {
    phrases.add('Подумай: так действительно бывает в жизни. Ответь «Бывает».');
  } else {
    phrases.add('Не бывает. Правильно так: «' + it.fix + '».');
    phrases.add('Верно, не бывает! Правильно так: ' + it.fix + '.');
  }
}

/* ============================================================
   Самопроверка: гоняем настоящие генераторы и сравниваем
   все произнесённые фразы с нашим списком.
   ============================================================ */
function collectFromGen(key, runs) {
  const factory = ctx.GEN[key];
  if (!factory) { console.error('Нет генератора ' + key); process.exit(1); }
  const f = factory();
  const seen = new Set();
  for (let i = 0; i < runs; i++) {
    const q = f();
    [q.speak, q.hint, q.goodMsg].forEach(s => { if (s) seen.add(s); });
  }
  return seen;
}
let syncBad = 0;
for (const [key, runs] of [['ig.hide', 400], ['ig.living', 400], ['ig.yesno', 200]]) {
  const produced = collectFromGen(key, runs);
  for (const p of produced) {
    if (!phrases.has(p)) {
      console.error('САМОПРОВЕРКА: генератор ' + key + ' произнёс фразу, которой нет в списке:\n  «' + p + '»');
      syncBad++;
    }
  }
  console.log(key + ': генератор произнёс ' + produced.size + ' разных фраз — сверено');
}
if (syncBad) { console.error('Список фраз устарел — обновите шаблоны в dump_gen5_phrases.js по gen5.js'); process.exit(1); }

/* ============================================================
   Дописываем в task_phrases.txt (без дублей)
   ============================================================ */
let raw = '';
if (fs.existsSync(outPath)) raw = fs.readFileSync(outPath, 'utf8');
const existing = new Set(raw.split('\n').map(s => s.trim()).filter(Boolean));
const add = [...phrases].filter(p => !existing.has(p));
if (!add.length) {
  console.log('Все ' + phrases.size + ' фраз уже в task_phrases.txt — добавлять нечего');
} else {
  if (raw && !raw.endsWith('\n')) raw += '\n';
  fs.writeFileSync(outPath, raw + add.join('\n') + '\n');
  console.log('Добавлено фраз: ' + add.length + ' (всего в списке игр: ' + phrases.size + ') → tools/task_phrases.txt');
}