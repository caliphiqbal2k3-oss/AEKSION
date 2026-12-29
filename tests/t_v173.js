// v173: the outside library is only used when its fingerprint is right. A pretend library, real service worker.
const {chromium}=require('playwright');const fs=require('fs'),http=require('http'),path=require('path'),crypto=require('crypto');
const root=path.join(__dirname,'..'),lib='if(!(document.currentScript&&document.currentScript.src))throw new Error("no address");'+fs.readFileSync(__dirname+'/mock2.js','utf8')+'\n/*'+'x'.repeat(30000)+'*/',evil='window.__evil=1;'+lib,SUM=crypto.createHash('sha256').update(lib).digest('base64'),K='fcc-lib-2.45.4',SHOT=process.env.SHOT||'';
let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL ')+m);if(!c)bad++};
const srv=http.createServer((q,s)=>{let f=q.url.split('?')[0];if(f==='/')f='/index.html';const fp=path.join(root,f);if(!fp.startsWith(root)||!fs.existsSync(fp)){s.writeHead(404);return s.end()}
 let b=fs.readFileSync(fp);if(f==='/index.html')b=b.toString().replace(/SUM='[^']+'/,"SUM='"+SUM+"'");s.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'application/octet-stream'});s.end(b)});
(async()=>{await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/',b=await chromium.launch();
const mk=async(state,opt={})=>{const c=await b.newContext({viewport:{width:428,height:926},deviceScaleFactor:2,serviceWorkers:opt.sw?'allow':'block'});
 await c.route(/cdn\.jsdelivr\.net/,r=>state.v==='off'?r.abort():r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:state.v==='evil'?evil:lib}));
 if(opt.look)await c.addInitScript(l=>{try{localStorage.setItem('aek-look',l)}catch(e){}},opt.look);const p=await c.newPage();return [c,p]};
const opens=p=>p.waitForSelector('#em',{timeout:9000}).then(()=>true,()=>false),ev=p=>p.evaluate(()=>!!window.__evil);
for(const look of ['navy','white']){const st={v:'evil'},[c,p]=await mk(st,{look});await p.goto(url);await p.waitForSelector('#libretry',{timeout:15000});const t=await p.evaluate(()=>document.getElementById('app').innerText);
 ok(/Stopped to keep you safe/.test(t)&&!(await ev(p))&&!(await p.evaluate(k=>localStorage.getItem(k),K)),look+': a changed file is refused, never run, never saved');
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),look+': fits');if(SHOT)await p.screenshot({path:SHOT+'/lib-'+look+'.png'});
 await p.click('#libretry');await p.waitForTimeout(600);ok(!!(await p.$('#libretry'))&&!(await ev(p)),look+': still refused on Try again');
 st.v='good';await p.click('#libretry');ok(await opens(p)&&!(await ev(p)),look+': opens once the right file is back');await c.close()}
{const st={v:'good'},[c,p]=await mk(st);await p.goto(url);ok(await opens(p),'right file: opens');await p.waitForTimeout(300);ok((await p.evaluate(k=>localStorage.getItem(k),K)||'')===lib,'and is saved');
 st.v='off';await p.reload();ok(await opens(p),'then opens with no internet');
 await p.evaluate(([k,e])=>localStorage.setItem(k,e),[K,evil]);await p.reload();ok(await opens(p)&&!(await ev(p)),'a changed saved copy is not run (the second copy is used)');
 await p.evaluate(async([k,e])=>{localStorage.setItem(k,e);await caches.delete('fcc-lib')},[K,evil]);await p.reload();await p.waitForSelector('#libretry',{timeout:15000});ok(!(await ev(p))&&/Cannot open yet/.test(await p.evaluate(()=>document.getElementById('app').innerText)),'no good copy and no internet: the usual message');
 st.v='good';await p.click('#libretry');ok(await opens(p)&&(await p.evaluate(k=>localStorage.getItem(k),K))===lib,'internet back: opens and saves the right copy');await c.close()}
{const [c,p]=await mk({v:'good'});await p.addInitScript(()=>{Object.defineProperty(window,'TextEncoder',{value:undefined})});await p.goto(url);ok(await opens(p),'an old browser: the browser checks the file itself');await c.close();
 const [c2,p2]=await mk({v:'evil'});await p2.addInitScript(()=>{Object.defineProperty(window,'TextEncoder',{value:undefined})});await p2.goto(url);await p2.waitForSelector('#libretry',{timeout:15000});ok(!(await ev(p2)),'and refuses a changed one');await c2.close()}
{const [c,p]=await mk({v:'good'});await p.addInitScript(()=>{const d=Object.defineProperty;Object.defineProperty=function(o,k,x){if(k==='src')throw new Error('no');return d(o,k,x)}});await p.goto(url);ok(await opens(p),'a browser that cannot start the saved copy: loads it the usual way');await c.close()}
{const st={v:'good'},[c,p]=await mk(st,{sw:true});await p.goto(url);await opens(p);await p.evaluate(async()=>{const r=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready});await p.waitForTimeout(2500);
 const kind=await p.evaluate(async()=>{const h=await (await caches.open('fcc-files-v4')).match('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js');return h&&h.type+' '+(await h.text()).length});ok(kind==='cors '+lib.length,'the offline helper keeps a readable copy: '+kind);
 st.v='off';await p.evaluate(async k=>{localStorage.removeItem(k);await caches.delete('fcc-lib')},K);await p.reload();ok(await opens(p),'opens from that copy with no internet');await c.close()}
await b.close();srv.close();console.log(bad?bad+' failed':'all ok');process.exit(bad?1:0)})();
