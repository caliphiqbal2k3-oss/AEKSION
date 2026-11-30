const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock.js','utf8');
(async()=>{const b=await chromium.launch();
for(const [w,h,n] of [[390,844,'a'],[375,667,'se'],[430,932,'max']]){
const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});await p.goto('file://'+dir+'../index.html');
await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');await p.waitForSelector('[data-go=settings]');
await p.click('[data-go=settings]');
await p.evaluate(async()=>{});
await p.evaluate(()=>{});
// set a pin via sheet
const btn=await p.$('[data-act=pin-set],[data-act=pin]');console.log('pin btn',!!btn);
if(btn){await btn.click();await p.fill('#n-pin','1234');await p.fill('#n-pin2','1234');await p.click('[data-act=pin-save]');await p.waitForTimeout(1500);}
await p.evaluate(()=>{});
const lk=await p.evaluate(()=>{try{return typeof window.__testHooks.lockNow}catch(e){return 'x'}});console.log('hook',lk);
await p.evaluate(()=>{const l=document.querySelector('#lock');});
await p.evaluate(()=>{(window.__testHooks.lockNow||function(){})()});
await p.waitForTimeout(600);
const vis=await p.evaluate(()=>!document.querySelector('#lock').hidden);console.log(n,'lock visible',vis);
if(vis){const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
 const dots=()=>p.evaluate(()=>document.querySelectorAll('#lock .dots i.on').length);
 for(const k of ['1','2','3','4'])await p.click('[data-pin="'+k+'"]');ok(await dots()===4,'4 dots filled');
 await p.click('[data-pin=back]');ok(await dots()===3,'backspace removes a dot');
 await p.click('[data-pin="9"]');await p.click('[data-pin=go]');await p.waitForTimeout(900);
 ok(/Wrong PIN/.test(await p.innerText('#lock')),'wrong PIN message');ok(await p.evaluate(()=>!!document.querySelector('#lock .dots.shake')),'shake on wrong PIN');ok(await dots()===0,'dots reset after wrong');
 for(const k of ['1','2','3','4'])await p.click('[data-pin="'+k+'"]');await p.click('[data-pin=go]');await p.waitForTimeout(900);
 ok(await p.evaluate(()=>document.querySelector('#lock').hidden),'right PIN unlocks');
 await p.evaluate(()=>window.__testHooks.lockNow());await p.waitForTimeout(300);ok(await p.evaluate(()=>!document.querySelector('#lock').hidden),'locks again');
 ok(await p.evaluate(()=>!!document.querySelector('[data-act=pin-signout]')),'sign out link present');}
console.log('errs',errs.length?errs:'none');await ctx.close()}
await b.close()})();
