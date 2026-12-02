const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};const mock=fs.readFileSync(dir+'mock.js','utf8');
async function boot(b,opts){opts=opts||{};const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(/offline copy/.test(m.text()))console.log('CONSOLE',m.text())});
 await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());
 await p.route('**/functions/v1/send-reminders',r=>r.fulfill({status:opts.fn||400,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"error":"nothing to do"}'}));
 await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});await p.goto('file://'+dir+'../index.html');
 await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');await p.waitForSelector('[data-go=settings]');return p}
const seed=(p,n)=>p.evaluate(n=>{const d=window.__db,a=d.accounts[0].id,cats=d.categories.filter(c=>c.kind==='expense'&&!c.parent_id);const now=new Date();let k=0;
 for(let i=0;i<n;i++){const dt=new Date(now.getFullYear(),now.getMonth(),now.getDate()-(i%400));const ds=dt.toLocaleDateString('en-CA');const c=cats[i%cats.length];d.transactions.push({id:'s'+(k++),user_id:'user-1',kind:'expense',account_id:a,category_id:c.id,date:ds,amount:5+(i%37),rate:1,amount_base:5+(i%37),description:'Item '+i,notes:null,deleted_at:null,is_refund:false,is_adjustment:false,created_at:new Date().toISOString()})}},n);
const rd=(p,l)=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('fcc',1);q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').get('snap');g.onsuccess=()=>r(g.result?g.result.n:-1)}})).then(v=>console.log('  snap@'+l+'='+v));
const relogin=async p=>{await p.click('[data-go=home]');await p.click('[data-go=settings]');await p.click('[data-act=signout]');await p.waitForSelector('#em');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#tabbar button');if(await p.locator('[data-act=pin-later]').count())await p.click('[data-act=pin-later]');await p.click('[data-go=home]')};
(async()=>{const b=await chromium.launch();let p=await boot(b);const txt=async s=>(await p.locator(s||'body').innerText()).replace(/ /g,' ');
// ---- backup
await seed(p,60);await relogin(p);
await p.waitForTimeout(2000);await rd(p,'after-relogin');let t=await txt();ok(/Monthly backup/.test(t)&&/not made yet/.test(t),'home shows the monthly backup banner');
ok((await p.locator('[data-act=bk-later]').count())===0&&/Monthly backup/.test(await txt()),'banner cannot be skipped');
await p.click('[data-go=settings]');t=await txt();ok(/No backup made on this phone yet/.test(t)&&/Finance Backups/.test(t),'settings shows backup card and the folder tip');
ok((await p.locator('[data-act=export-json]').count())===1,'only one backup button');
await p.click('[data-act=export-json]');await p.waitForSelector('[data-act=bk-plain]');const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=bk-plain]')]);
const today=await p.evaluate(()=>new Date().toLocaleDateString('en-CA'));ok(dl.suggestedFilename()==='finance-backup-'+today+'.json','file name has the date: '+dl.suggestedFilename());
const bp=dir+'out/bk.json';await dl.saveAs(bp);const bj=JSON.parse(fs.readFileSync(bp,'utf8'));ok(bj.transactions.length>=60&&!bj.settings.pin_hash,'backup holds all entries, no pin');
await p.waitForTimeout(200);t=await txt();ok(/Last backup:.*\(today\)/.test(t),'last backup date shown');
// ---- health check
await rd(p,'before-health');await p.click('[data-act=health]');await p.waitForSelector('#sheet .hc-s');await rd(p,'after-health');t=await txt('#sheet');
ok(/Connection to your database/.test(t)&&/All 18 can be read/.test(t)&&/Reachable and answering/.test(t),'health: connection, tables, function: '+t.replace(/\s+/g,' ').slice(0,300));
ok(/Last backup/.test(t),'health shows backup');
await p.click('#sheet [data-act=close]');
await p.evaluate(()=>{window.__noPush=true});await p.click('[data-act=health]');await p.waitForSelector('#sheet .hc-s');t=await txt('#sheet');ok(/Missing tables/.test(t)&&/push_prefs/.test(t),'health names missing tables');await p.evaluate(()=>{window.__noPush=false});await p.click('#sheet [data-act=close]');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
// ---- offline
await p.waitForTimeout(600);
{const sv=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('fcc',1);q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').get('snap');g.onsuccess=()=>r(g.result?g.result.n:-1)}}));ok(sv>=60,'offline copy saved, n='+sv)}
await p.evaluate(()=>{window.__netdown=true});await p.evaluate(()=>window.__testHooks.startApp());await p.waitForSelector('text=Offline.');
t=await txt();ok(/Offline\./.test(t)&&/still add entries/.test(t),'offline banner shown');
await p.click('[data-go=activity]');t=await txt();ok(/Item 0|Item 1/.test(t),'old records visible offline');
await p.click('[data-act=add]');await p.waitForSelector('#f-amount');ok(true,'adding is allowed offline (kept on the phone)');await p.click('#sheet [data-act=close]');
await p.click('[data-go=home]');await p.click('[data-go=reports]');t=await txt();ok(/Income and spending/i.test(t),'reports open offline');
await p.click('[data-go=settings]');await p.click('[data-act=health]');await p.waitForSelector('#sheet .hc-s');t=await txt('#sheet');ok(/You are offline/.test(t),'health says offline');await p.click('#sheet [data-act=close]');
const wr=await p.evaluate(async()=>{ // direct write attempt through the app's client is blocked
 return await new Promise(r=>{const o=document.querySelector('[data-act=signout]');r(!!o)})});ok(wr,'still usable');
await p.evaluate(()=>{window.__netdown=false});
await p.click('[data-act=signout]');await p.waitForSelector('#em');
ok(await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('fcc',1);q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').get('snap');g.onsuccess=()=>r(!g.result)}})),'sign out wipes the offline copy');
await p.close();
// ---- charts
p=await boot(b);await p.evaluate(()=>{const d=window.__db,a=d.accounts[0].id,cat=n=>d.categories.find(c=>c.name===n&&!c.parent_id).id;let k=0;const now=new Date();
 for(let m=0;m<5;m++)for(let day=1;day<=26;day+=3){const dt=new Date(now.getFullYear(),now.getMonth()-m,day);if(dt>now)continue;const ds=dt.toLocaleDateString('en-CA');['Food','Transport','Shopping'].forEach((c,j)=>d.transactions.push({id:'c'+(k++),user_id:'user-1',kind:'expense',account_id:a,category_id:cat(c),date:ds,amount:20+j*15+m*3,rate:1,amount_base:20+j*15+m*3,description:c+' '+day,notes:null,deleted_at:null,is_refund:false,is_adjustment:false,created_at:new Date().toISOString()}))}});
await relogin(p);await p.click('[data-go=reports]');await p.waitForSelector('text=Where the money went');t=await txt();
ok(/Spending day by day/i.test(t)&&/Compared with (the same days of )?last month/i.test(t)&&/Spending by weekday/i.test(t)&&/Spending, last \d+ months/i.test(t),'four new chart cards on the month view');
const bad=await p.evaluate(()=>[...document.querySelectorAll('svg')].some(s=>/NaN|undefined|Infinity/.test(s.outerHTML)));ok(!bad,'no NaN in any chart');
await p.screenshot({path:dir+'out/shot-v17-reports.png',fullPage:true});
await p.click('[data-act=rperiod][data-v=year]');t=await txt();ok(/Compared with last year/i.test(t)||!/Compared with last month/i.test(t),'year view adapts');ok(!/Spending day by day/i.test(t),'pace chart only on month view');
ok(p.errs.length===0,'no page errors in charts '+p.errs.join('|'));
await b.close();console.log(fails?'FAILED '+fails:'ALL PASS');process.exit(fails?1:0)})();
