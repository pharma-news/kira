/* Проверка: совпадают ли prepSpeechText/audioKey в app.js и generate_audio.py.
   Запуск:  node tools/parity_audio_keys.js   (файл tools/_parity_phrases.txt создаёт python) */
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..');

/* функции prepSpeechText/audioKey живут в app-audio.js (движок разложен по файлам) */
const app = fs.readFileSync(path.join(dir, 'app-audio.js'), 'utf8');

function sliceFn(marker) {
  const i = app.indexOf(marker);
  if (i < 0) throw new Error('нет куска: ' + marker);
  /* ищем закрывающую фигурную скобку того же блока */
  let depth = 0, started = false;
  for (let j = app.indexOf('{', i); j < app.length; j++) {
    const c = app[j];
    if (c === '{') { depth++; started = true; }
    else if (c === '}') { depth--; if (started && depth === 0) return app.slice(i, j + 1); }
  }
  throw new Error('не нашли конец блока: ' + marker);
}

const code = [
  sliceFn('const NUM_WORDS='),
  sliceFn('function numToRu('),
  sliceFn('function numbersToWords('),
  sliceFn('function prepSpeechText('),
  sliceFn('function audioKey('),
  'return { prep: prepSpeechText, key: audioKey };'
].join('\n');

const api = new Function(code)();

const lines = fs.readFileSync(path.join(dir, 'tools', '_parity_phrases.txt'), 'utf8')
  .split('\n').map(s => s.replace(/\r$/, '')).filter(s => s.length);

const out = lines.map(p => [api.key(p), api.prep(p)].join('\t'));
fs.writeFileSync(path.join(dir, 'tools', '_parity_js.txt'), out.join('\n'), 'utf8');
console.log('проверили фраз: ' + lines.length + ' → tools/_parity_js.txt');
