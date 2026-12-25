// v145: double tap on the account Save makes one account
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;window.__cardsOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-25.152','version');
const n0=await p.evaluate(()=>window.__db.accounts.length);
await E("openAccount(null)");await p.waitForSelector('#a-name');await p.fill('#a-name','Cash PKR');await p.selectOption('#a-cur','PKR');await p.selectOption('#a-kind','cash');
await E("(function(){var o=insertRows;insertRows=function(){var a=arguments;return new Promise(function(r){setTimeout(function(){r(o.apply(null,a))},400)})}})()");
const locked=await p.evaluate(()=>new Promise(r=>{var b=document.querySelector('[data-act=save-acc]');var orig=window.__testHooks.ev;b.click();setTimeout(function(){r(b.disabled&&/Saving/.test(b.textContent));b.click()},5)}));await p.waitForTimeout(1200);
ok(locked,'Save turns into Saving… and locks right after the first tap');
ok((await p.evaluate(()=>window.__db.accounts.filter(a=>a.name==='Cash PKR').length))===1,'two quick taps: one account');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
