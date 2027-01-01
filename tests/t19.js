const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};const mock=fs.readFileSync(dir+'mock.js','utf8');
async function boot(b,opts){opts=opts||{};const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(/offline copy/.test(m.text()))console.log('CONSOLE',m.text())});
 await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());
 await p.route('**/functions/v1/send-reminders',r=>r.fulfill({status:opts.fn||400,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"error":"nothing to do"}'}));
 await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});/* fixed day: the made-up data is from December 2026 */await p.clock.setFixedTime(new Date('2026-12-15T09:00:00+04:00'));await p.goto('file://'+dir+'../index.html');
 await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');await p.waitForSelector('[data-go=settings]');return p}
const seed=(p,n)=>p.evaluate(n=>{const d=window.__db,a=d.accounts[0].id,cats=d.categories.filter(c=>c.kind==='expense'&&!c.parent_id);const now=new Date();let k=0;
 for(let i=0;i<n;i++){const dt=new Date(now.getFullYear(),now.getMonth(),now.getDate()-(i%400));const ds=dt.toLocaleDateString('en-CA');const c=cats[i%cats.length];d.transactions.push({id:'s'+(k++),user_id:'user-1',kind:'expense',account_id:a,category_id:c.id,date:ds,amount:5+(i%37),rate:1,amount_base:5+(i%37),description:'Item '+i,notes:null,deleted_at:null,is_refund:false,is_adjustment:false,created_at:new Date().toISOString()})}},n);
const rd=(p,l)=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('fcc',1);q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').get('snap');g.onsuccess=()=>r(g.result?g.result.n:-1)}})).then(v=>console.log('  snap@'+l+'='+v));
const relogin=async p=>{await p.click('[data-go=home]');await p.click('[data-go=settings]');await p.click('[data-act=signout]');await p.waitForSelector('#em');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#tabbar button');if(await p.locator('[data-act=pin-later]').count())await p.click('[data-act=pin-later]');await p.click('[data-go=home]')};
(async()=>{const b=await chromium.launch();let p=await boot(b);const txt=async s=>(await p.locator(s||'body').innerText()).replace(/\s+/g,' ');
await seed(p,40);await relogin(p);await p.waitForTimeout(1200);
let t=await txt('.hero');console.log('HERO:',t.slice(0,120));ok(/cash in hand/i.test(t)&&!/safe to spend/i.test(t),'hero says Cash in hand');ok(!/Spent this month/.test(t)&&(await p.locator('.three').count())===0,'spent is not repeated on the hero and the old three boxes are gone');
t=await txt();ok(/monthly allowance/i.test(t)&&/Set my allowance/.test(t),'allowance card asks to set it');
// before the SQL step
await p.click('[data-act=allow-open]');await p.waitForSelector('[data-act=allow-retry]');t=await txt('#sheet');ok(/One small step/.test(t)&&/Copy setup script/.test(t),'asks for the small setup step when the column is missing');
await p.click('[data-act=allow-retry]');await p.waitForTimeout(300);t=await txt('#sheet');ok(/Not found yet/.test(t),'I did it before running the script says not found');
await p.click('#sheet [data-act=close]');
// after the SQL step
await p.evaluate(()=>{window.__db.settings[0].allowance={}});await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(500);
await p.click('[data-act=allow-open]');await p.waitForSelector('#al-amt');await p.fill('#al-amt','0');await p.click('[data-act=allow-save]');t=await txt('#sheet');ok(/above zero/.test(t),'zero refused');
await p.fill('#al-amt','3000');await p.click('[data-act=allow-save]');await p.waitForTimeout(400);t=await txt('.allow');
const spent=await p.evaluate(()=>0);
ok(/left/.test(t)&&/3,000/.test(t),'allowance card shows left, allowance, spent: '+t);
const m=await p.evaluate(()=>new Date().toLocaleDateString('en-CA').slice(0,7));
ok(await p.evaluate(m=>window.__db.settings[0].allowance[m],m)===3000,'saved in the database under this month');
t=await txt('.hero');const exp=await p.evaluate(()=>{const d=new Date().toLocaleDateString('en-CA');return Math.round(window.__db.transactions.filter(x=>x.date===d&&x.kind==='expense'&&!x.is_adjustment&&!x.deleted_at).reduce((s,x)=>s+(+x.amount_base||+x.amount*(+x.rate||1)),0)).toLocaleString('en-US')});
ok(new RegExp('Spent today AED '+exp.replace(',','[,]')+'\\b').test(t)&&/In all accounts AED/.test(t),'hero shows Today and In all accounts: '+t+' expected today '+exp);
const mn=await p.evaluate(()=>new Date().toLocaleDateString('en-GB',{month:'long'}));t=await txt('.allow');ok(/monthly allowance\s+/i.test(t)&&t.toLowerCase().includes(mn.toLowerCase()),'allowance card names the month: '+t.slice(0,60));
// over allowance
await p.evaluate(m=>{const sp=window.__db.transactions.filter(x=>String(x.date).slice(0,7)===m&&x.kind==='expense'&&!x.is_adjustment&&!x.deleted_at).reduce((s,x)=>s+(+x.amount_base||+x.amount*(+x.rate||1)),0);window.__db.settings[0].allowance[m]=Math.max(1,Math.floor(sp/2))},m);await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(500);t=await txt('.allow');ok(/\bover\b/.test(t)&&/exceeded your monthly allowance/.test(t),'over allowance shows over: '+t);
ok((await p.locator('#cv-amt').count())===0,'no prompt for overspending the allowance');
// new month: only an older month saved
await p.evaluate(()=>{window.__db.settings[0].allowance={'2026-10':2500}});await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(500);t=await txt();ok(/New month/.test(t)&&/Use AED 2,500(\.00)? again/.test(t),'new month offers last allowance: ');
await p.click('[data-act=allow-same]');await p.waitForTimeout(400);t=await txt('.allow');ok(/2,500/.test(t),'one tap reuses last allowance');
ok(await p.evaluate(m=>window.__db.settings[0].allowance['2026-10'],m)===2500,'old month kept');
// a different month on the clock
await p.clock.setFixedTime(new Date('2027-01-02T09:00:00+04:00'));await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(500);t=await txt();ok(/New month/.test(t)&&/Use AED 2,500(\.00)? again/.test(t),'a new calendar month starts fresh and asks again');
// cash in hand below zero note and the hero
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await p.screenshot({path:dir+'out/shot-v19-home.png'});
await b.close();console.log(fails?'FAILED '+fails:'ALL PASS');process.exit(fails?1:0)})();
