const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const base='file://'+dir+'../index.html';
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});await p.goto(base);
await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');
// comma amounts via add sheet
await p.click('[data-act=add]');await p.waitForSelector('#f-amount');
for(const [inp,exp] of [['12,5','12.50'],['1,000','1,000.00'],['1,50','1.50'],['2.5','2.50']]){await p.fill('#f-amount',inp);await p.fill('#f-desc','t');await p.click('[data-act=pick-cat]:has-text("Food")');await p.click('[data-act=save-tx]');await p.waitForTimeout(400);
 const tx=await p.evaluate(()=>window.__db.transactions.slice(-1)[0].amount);ok(Math.abs(tx-parseFloat(exp.replace(/,/g,'')))<1e-9,'amount "'+inp+'" saved as '+tx);
 await p.click('[data-act=add]');await p.waitForSelector('#f-amount');}
// transfer has one note box
await p.click('[data-act=form-kind][data-v=transfer]').catch(()=>{});await p.waitForTimeout(300);
ok(await p.locator('#f-notes').count()===0,'transfer screen has no second Note box');
await p.click('[data-act=form-kind][data-v=expense]');await p.waitForTimeout(300);ok(await p.locator('#f-notes').count()+await p.locator('[data-act=show-note]').count()===1,'expense screen still offers a Note');
await p.click('[data-act=close]');
// PIN set -> v2 hash
await p.click('[data-go=settings]');await p.click('[data-act=pin-set]');await p.fill('#n-pin','1234');await p.fill('#n-pin2','1234');await p.click('[data-act=pin-save]');await p.waitForTimeout(2500);
let h=await p.evaluate(()=>window.__db.settings[0].pin_hash);ok(/^v2:300000:/.test(h),'new PIN saved with the stronger scramble');
// legacy upgrade
await p.evaluate(async()=>{const s=window.__db.settings[0];const enc=new TextEncoder();const salt=s.pin_salt;const key=await crypto.subtle.importKey('raw',enc.encode('1234'),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:150000,hash:'SHA-256'},key,256);let t='';new Uint8Array(bits).forEach(x=>t+=String.fromCharCode(x));s.pin_hash=btoa(t)});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
for(const k of '1234')await p.click('[data-pin="'+k+'"]');await p.click('[data-pin=go]');await p.waitForTimeout(3500);
ok(await p.evaluate(()=>document.querySelector('#lock').hidden),'old-style PIN still unlocks');
h=await p.evaluate(()=>window.__db.settings[0].pin_hash);ok(/^v2:300000:/.test(h),'old PIN quietly upgraded to the stronger scramble');
// secret word needs account password and current word
await p.click('[data-act=sw-open]');await p.fill('#sw-1','Blue Falcon Rising');await p.fill('#sw-2','Blue Falcon Rising');await p.click('[data-act=sw-save]');await p.waitForTimeout(500);
ok(/account password/i.test(await p.innerText('#sw-err')),'secret word refused without account password');
await p.fill('#sw-pw','wrong');await p.click('[data-act=sw-save]');await p.waitForTimeout(600);ok(/not right/.test(await p.innerText('#sw-err')),'secret word refused with wrong account password');
await p.fill('#sw-pw','good');await p.click('[data-act=sw-save]');await p.waitForTimeout(2500);ok(/A secret word is set/.test(await p.innerText('#app')),'secret word saved with account password');
await p.click('[data-act=sw-open]');ok(await p.locator('#sw-0').count()===1,'changing it asks for the current word');
await p.fill('#sw-0','nope nope');await p.fill('#sw-pw','good');await p.fill('#sw-1','Another Longer Word');await p.fill('#sw-2','Another Longer Word');await p.click('[data-act=sw-save]');await p.waitForTimeout(800);ok(/current secret word is not right/.test(await p.innerText('#sw-err')),'wrong current word refused');
await p.fill('#sw-0','Blue Falcon Rising');await p.click('[data-act=sw-save]');await p.waitForTimeout(2500);ok(await p.locator('#sw-err').count()===0,'changed with the right current word');
await p.screenshot({path:dir+'out/b1-settings.png'});
// soft refresh: another device adds an entry, we return after 30s away
await p.evaluate(()=>{const d=window.__db;d.transactions.push({id:'zz1',user_id:'user-1',kind:'expense',account_id:d.accounts[0].id,category_id:d.categories.find(c=>c.kind==='expense'&&!c.parent_id).id,date:new Date().toLocaleDateString('en-CA'),amount:77,rate:1,amount_base:77,description:'from other device',notes:null,deleted_at:null,is_refund:false,is_adjustment:false,created_at:new Date().toISOString()})});
await p.click('[data-go=activity]');await p.waitForTimeout(300);ok(!/from other device/.test(await p.innerText('#app')),'before return: other-device entry not visible');
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(100);
await p.evaluate(()=>{window.__realNow=Date.now;const t0=Date.now();Date.now=function(){return t0+60000+(window.__realNow()-t0)}});
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(1500);
if(await p.evaluate(()=>!document.getElementById('lock').hidden)){ok(!/from other device/.test(await p.evaluate(()=>document.getElementById('app').textContent)),'nothing is redrawn behind the PIN page');await p.evaluate(()=>window.__testHooks.ev('openLock()'));await p.waitForTimeout(1200)}
ok(/from other device/.test(await p.innerText('#app')),'after being away 60s the screen refreshes and shows the other device entry');
console.log(errs.length?errs:'no page errors');ok(errs.length===0,'no page errors');
await b.close();console.log(fails?'FAILURES '+fails:'ALL PASS')})();
