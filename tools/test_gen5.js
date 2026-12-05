/* smoke-тест: data5.js + gen5.js — все ли три игры генерируют корректные задания */
const fs=require('fs'); const path=require('path'); const vm=require('vm');
const dir=path.join(__dirname,'..');
const files=['data.js','data2.js','data3.js','data4.js','data5.js'];
let src=files.map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n')
        + '\n;globalThis.__S=SUBJECTS; globalThis.__B=BOOKS;';
const ctx={globalThis:{}, console, Math, JSON, Object, Array, String, Number, RegExp, Date};
vm.createContext(ctx); vm.runInContext(src, ctx, {filename:'data.js'});
const S=ctx.globalThis.__S;

/* игры должны быть в разделе logic */
const logic=S.filter(s=>s.id==='logic')[0];
const ids=logic.games.map(g=>g.id);
['igHide','igLiving','igYesNo'].forEach(id=>{
  if(ids.indexOf(id)<0){ console.log('!! нет игры '+id+' в разделе logic'); process.exit(1); }
});
console.log('игры в «Логика и память»: '+ids.filter(i=>i.indexOf('ig')===0).join(', '));

/* дублей id быть не должно */
const allIds=[]; S.forEach(s=>s.games.forEach(g=>allIds.push(g.id)));
const dup=allIds.filter((x,i)=>allIds.indexOf(x)!==i);
if(dup.length){ console.log('!! дубли id: '+dup.join(', ')); process.exit(1); }

/* подключаем генераторы как в браузере: GEN из app.js + gen4.js + gen5.js */
ctx.GEN={};
ctx.pick=a=>a[Math.floor(Math.random()*a.length)];
ctx.shuffle=a=>{const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=r[i];r[i]=r[j];r[j]=t;}return r;};
ctx.cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
ctx.state={diff:'средний'};
ctx.rnd=n=>Math.floor(Math.random()*n);
vm.runInContext(fs.readFileSync(path.join(dir,'gen5.js'),'utf8'), ctx, {filename:'gen5.js'});

/* прогоняем каждый генератор 30 раз и проверяем структуру задания */
const checks={'ig.hide':0,'ig.living':1,'ig.yesno':2};
Object.keys(checks).forEach(k=>{
  const gen=ctx.GEN[k];
  if(typeof gen!=='function'){ console.log('!! нет генератора '+k); process.exit(1); }
  const f=gen();
  for(let i=0;i<30;i++){
    const q=f();
    if(!q.options||q.options.length<2){ console.log('!! '+k+': мало вариантов'); process.exit(1); }
    if(!(q.answer>=0 && q.answer<q.options.length)){ console.log('!! '+k+': неверный индекс ответа'); process.exit(1); }
    if(!q.speak||!q.prompt||!q.hint){ console.log('!! '+k+': нет speak/prompt/hint'); process.exit(1); }
    /* у вариантов либо t, либо html */
    q.options.forEach(o=>{ if(o.t===undefined && o.html===undefined){ console.log('!! '+k+': вариант без t/html'); process.exit(1);} });
    /* вариант-ответ не должен повторяться */
    const txts=q.options.map(o=>o.t||o.html);
    if(new Set(txts).size!==txts.length){ console.log('!! '+k+': повторяющиеся варианты'); process.exit(1); }
  }
  console.log(k+': 30 заданий — ок');
});

/* проверка: у ig.hide обманки — только предлоги того же места */
const f5=ctx.GEN['ig.hide']();
for(let i=0;i<200;i++){
  const q=f5();
  const scenes=q.options.map(o=>o.html);
  /* все сцены должны содержать одну и ту же пару эмодзи (игрушка+место) */
  const emo=s=>(s.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F900}-\u{1F9FF}]/gu)||[]).sort().join('');
  const base=emo(scenes[0]);
  scenes.forEach(s=>{ if(emo(s)!==base){ console.log('!! ig.hide: в вариантах разные предметы'); process.exit(1);} });
}
console.log('ig.hide: обманки только по предлогу — ок');

console.log('BOOKS записей: '+ctx.globalThis.__B.length);
console.log('OK: все три игры работают');