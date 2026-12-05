/* проверка: все ли задания разложены по островкам ровно один раз */
const fs=require('fs'); const path=require('path'); const vm=require('vm');
const dir=path.join(__dirname,'..');
const files=['data.js','data2.js','data3.js','data4.js','data5.js'];
let src=files.map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n')
        + '\n' + fs.readFileSync(path.join(dir,'islands.js'),'utf8')
        + '\n;globalThis.__S=SUBJECTS; globalThis.__I=ISLANDS;';
const ctx={globalThis:{}, console, Math, JSON, Object, Array, String, Number, RegExp, Date};
vm.createContext(ctx); vm.runInContext(src, ctx, {filename:'all.js'});
const S=ctx.globalThis.__S, I=ctx.globalThis.__I;
const subjOf={}; S.forEach(s=>s.games.forEach(g=>subjOf[g.id]=s.id));
const all=Object.keys(subjOf);
const seen={}; let bad=0;
I.forEach((isl,k)=>{
  if(isl.tasks.length!==5){ console.log('!! островок '+(k+1)+' '+isl.name+': заданий '+isl.tasks.length); bad++; }
  const subs={};
  isl.tasks.forEach(id=>{
    if(!subjOf[id]){ console.log('!! '+isl.name+': нет такой игры: '+id); bad++; return; }
    if(seen[id]){ console.log('!! игра повторена: '+id+' (островки '+seen[id]+' и '+(k+1)+')'); bad++; }
    seen[id]=k+1;
    if(subs[subjOf[id]]) console.log('   (в «'+isl.name+'» две игры из темы '+subjOf[id]+')');
    subs[subjOf[id]]=1;
  });
});
const unused=all.filter(id=>!seen[id]);
const inIslandsNotReal=Object.keys(seen).filter(id=>!subjOf[id]);
console.log('\nостровков: '+I.length+' · заданий в островках: '+Object.keys(seen).length+' · всего игр: '+all.length);
console.log('не попали в островки ('+unused.length+'): '+unused.join(', '));
console.log('несуществующие id: '+(inIslandsNotReal.join(', ')||'нет'));
console.log(bad?('ОШИБОК: '+bad):'OK: все островки по 5, дублей нет');
