const {chromium}=require('playwright');const fs=require('fs');const http=require('http');const path=require('path');
const root=path.join(__dirname,'..');const mock=fs.readFileSync(__dirname+'/mock2.js','utf8');
/* like the real library, it stops when its script tag has no address */
const lib='if(!(document.currentScript&&document.currentScript.src))throw new Error("no address");'+mock+'\n/*'+'x'.repeat(30000)+'*/';
const SUM=require('crypto').createHash('sha256').update(lib).digest('base64');/* the pretend library has its own fingerprint */
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const srv=http.createServer((q,s)=>{let f=q.url.split('?')[0];if(f==='/')f='/index.html';const fp=path.join(root,f);if(!fp.startsWith(root)||!fs.existsSync(fp)){s.writeHead(404);return s.end()}
 const t=f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.png')?'image/png':'application/octet-stream';s.writeHead(200,{'content-type':t});let body=fs.readFileSync(fp);if(f==='/index.html')body=body.toString().replace(/SUM='[^']+'/,"SUM='"+SUM+"'");s.end(body)});
(async()=>{await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const b=await chromium.launch();
const mk=async(cdn)=>{const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await ctx.newPage();
 await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
 await p.route(/cdn\.jsdelivr\.net/,r=>cdn==='ok'?r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:lib}):cdn==='hang'?0:r.abort());return [ctx,p]};
// 1 online first load keeps a copy
let [c1,p]=await mk('ok');await p.goto(url);await p.waitForSelector('#em',{timeout:15000}).catch(()=>{});
ok(!!(await p.$('#em')),'online: login screen appears');
await p.waitForTimeout(1500);
let has=await p.evaluate(()=>{try{return (localStorage.getItem('fcc-lib-2.45.4')||'').length>20000}catch(e){return false}});
ok(has,'online: library copy saved on the phone');
const ls=await p.evaluate(()=>localStorage.getItem('fcc-lib-2.45.4'));
// 2 no internet at all, copy exists
await p.unroute(/cdn\.jsdelivr\.net/);await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.reload();
await p.waitForSelector('#em',{timeout:8000}).catch(()=>{});ok(!!(await p.$('#em')),'no internet + saved copy: app opens');
// 3 weak internet: library request hangs forever, copy exists
await p.unroute(/cdn\.jsdelivr\.net/);await p.route(/cdn\.jsdelivr\.net/,()=>{});const t0=Date.now();await p.reload();
await p.waitForSelector('#em',{timeout:8000}).catch(()=>{});ok(!!(await p.$('#em'))&&Date.now()-t0<6000,'hanging connection + saved copy: opens fast ('+(Date.now()-t0)+' ms)');
await c1.close();
// 4 brand new phone, no internet: friendly message, never blank
let [c2,q]=await mk('abort');await q.goto(url);await q.waitForSelector('#libretry',{timeout:15000}).catch(()=>{});
const txt=await q.evaluate(()=>document.getElementById('app').innerText);
ok(/Cannot open yet/.test(txt),'new phone + no internet: clear message shown ('+txt.slice(0,40).replace(/\n/g,' ')+')');
// 5 internet comes back: retry works
await q.unroute(/cdn\.jsdelivr\.net/);await q.route(/cdn\.jsdelivr\.net/,r=>r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:lib}));
await q.click('#libretry');await q.waitForSelector('#em',{timeout:15000}).catch(()=>{});ok(!!(await q.$('#em')),'retry after internet returns: app opens');
await c2.close();await b.close();srv.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
