const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const rawSnap=p=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('fcc',1);q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').get('snap');g.onsuccess=()=>r(g.result?JSON.stringify(g.result):null)}}));
(async()=>{const b=await chromium.launch();const base='file://'+dir+'../index.html';
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});await p.goto(base);
await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');
await p.click('[data-act=add]');await p.waitForSelector('#f-amount');await p.fill('#f-amount','42');await p.fill('#f-desc','SECRETNOTE-xyz');await p.click('[data-act=pick-cat] >> nth=0');await p.click('[data-act=save-tx]');await p.waitForTimeout(500);
await p.evaluate(()=>window.__testHooks.snap());let raw=await rawSnap(p);ok(raw&&raw.includes('SECRETNOTE-xyz'),'without a PIN the offline copy is readable (as before)');
await p.click('[data-go=settings]');await p.click('[data-act=pin-set]');await p.fill('#n-pin','1234');await p.fill('#n-pin2','1234');await p.click('[data-act=pin-save]');await p.waitForTimeout(4000);
raw=await rawSnap(p);const o=raw&&JSON.parse(raw);ok(o&&o.enc&&!o.d,'with a PIN the offline copy is stored locked');ok(raw&&!raw.includes('SECRETNOTE-xyz')&&!raw.includes('Main account'),'no entry text or account names visible in the stored copy');ok(o&&o.n>=1,'entry count still readable for the health check');
// cold start with no internet
await p.evaluate(()=>{localStorage.setItem('sb-test-auth-token','x')});
await p.goto(base);await p.waitForTimeout(1500);
ok(await p.evaluate(()=>!document.querySelector('#lock').hidden),'offline start asks for the PIN first');ok(await p.locator('.hero').count()===0,'no records shown before the PIN');await p.screenshot({path:dir+'out/b2-lock.png'});
for(const k of '9999')await p.click('[data-pin="'+k+'"]');await p.click('[data-pin=go]');await p.waitForTimeout(2000);
ok(/Wrong PIN/.test(await p.innerText('#lock')),'wrong PIN refused');ok(await p.locator('.hero').count()===0,'records stay hidden after wrong PIN');
for(const k of '1234')await p.click('[data-pin="'+k+'"]');await p.click('[data-pin=go]');await p.waitForTimeout(2500);
ok(await p.evaluate(()=>document.querySelector('#lock').hidden),'right PIN opens the offline copy');
ok(/Offline/.test(await p.innerText('#app')),'offline banner shown');
await p.click('[data-go=activity]');await p.waitForTimeout(400);ok(/SECRETNOTE-xyz/.test(await p.innerText('#app')),'the saved entry is there');
// 5 wrong tries sign out and wipe
await p.goto(base);await p.waitForTimeout(1500);
for(let i=0;i<5;i++){for(const k of '0000')await p.click('[data-pin="'+k+'"]');await p.click('[data-pin=go]');await p.waitForTimeout(1800)}
await p.waitForTimeout(800);ok(await p.locator('#loginform').count()===1,'5 wrong PINs sign out');ok((await rawSnap(p))===null,'and the stored copy is wiped');
console.log(errs.length?errs:'no page errors');ok(errs.length===0,'no page errors');
await b.close();console.log(fails?'FAILURES '+fails:'ALL PASS')})();
