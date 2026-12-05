/* мини-сервер для проверки сайта kira: node tools/serve.js [порт] */
const http=require('http'); const fs=require('fs'); const path=require('path');
const root=path.join(__dirname,'..');
const port=Number(process.argv[2])||8123;
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.mp3':'audio/mpeg','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8'};
http.createServer((req,res)=>{
  let p;
  /* кривое percent-кодирование в URL бросает URIError — не роняем из-за этого сервер */
  try{ p=decodeURIComponent((req.url||'/').split('?')[0].split('#')[0]); }
  catch(e){ res.writeHead(400); res.end('bad request'); return; }
  if(p==='/') p='/index.html';
  const file=path.normalize(path.join(root,p));
  /* startsWith(root) пропускал соседние папки с именем вроде «kira-backup»:
     сравниваем через relative, чтобы файл лежал именно внутри root */
  const rel=path.relative(root,file);
  if(!rel || rel==='..' || rel.startsWith('..'+path.sep) || path.isAbsolute(rel)){ res.writeHead(403); res.end('forbidden'); return; }
  fs.readFile(file,(e,buf)=>{
    if(e){ res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream'});
    res.end(buf);
  });
}).listen(port,'127.0.0.1',()=>console.log('serving '+root+' on http://127.0.0.1:'+port+'/'));