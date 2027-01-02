// v149: speed: card shine moves without layout work; PIN keys update only the dots, react on touch, unlock opens at once
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};const SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});await p.goto('file://'+dir+'../index.html');
await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');
ok(await p.evaluate(()=>window.__testHooks.ev('APP_VERSION'))==='2027-01-02.204','version');
// no layout work while idle
const cdp=await ctx.newCDPSession(p);await cdp.send('Performance.enable');const g=(m,n)=>m.find(x=>x.name===n).value;await p.waitForTimeout(500);
const m0=(await cdp.send('Performance.getMetrics')).metrics;await p.waitForTimeout(3000);const m1=(await cdp.send('Performance.getMetrics')).metrics;
const lay=g(m1,'LayoutCount')-g(m0,'LayoutCount');ok(lay<10,'Home idle for 3 s: almost no layout work ('+lay+', was about 114)');
ok(await p.evaluate(()=>{var n=['.card.allow','.hero.cash','.nwhero','.wl-fx'].map(s=>document.querySelector(s)).filter(Boolean).map(e=>getComputedStyle(e,'::after').animationName);return n.some(x=>/Sweep/.test(x))}),'card shine still runs');
// PIN
await p.click('[data-go=settings]');await p.click('[data-act=pin-set],[data-act=pin]');await p.fill('#n-pin','1234');await p.fill('#n-pin2','1234');await p.click('[data-act=pin-save]');await p.waitForTimeout(1500);
await p.evaluate(()=>window.__testHooks.lockNow());await p.waitForTimeout(300);
const k1=await p.$('#lock [data-pin="1"]');await p.evaluate(()=>{window.__k1=document.querySelector('#lock [data-pin="1"]')});
await p.tap('#lock [data-pin="1"]');await p.tap('#lock [data-pin="2"]');
ok(await p.evaluate(()=>document.querySelectorAll('#lock .dots i.on').length)===2,'two taps: two dots');
ok(await p.evaluate(()=>window.__k1===document.querySelector('#lock [data-pin="1"]')),'keys are not rebuilt on each tap');
// touch down reacts before lifting
await p.evaluate(()=>{const el=document.querySelector('#lock [data-pin="3"]');el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch',isPrimary:true}))});
ok(await p.evaluate(()=>document.querySelectorAll('#lock .dots i.on').length)===3&&await p.evaluate(()=>document.querySelector('#lock [data-pin="3"]').classList.contains('down')),'touching a key adds the digit at once, with the press effect');
if(SHOT){await p.screenshot({path:'/home/claude/shots/v149_pin.png'})}
await p.evaluate(()=>{const el=document.querySelector('#lock [data-pin="3"]');el.dispatchEvent(new MouseEvent('click',{bubbles:true}))});
ok(await p.evaluate(()=>document.querySelectorAll('#lock .dots i.on').length)===3,'the click after a touch does not add the digit twice');
await p.tap('#lock [data-pin=back]');await p.tap('#lock [data-pin="3"]');await p.tap('#lock [data-pin="4"]');await p.waitForTimeout(200);
await p.tap('#lock [data-pin=go]');await p.waitForFunction(()=>document.querySelector('#lock').hidden,null,{timeout:8000}).catch(()=>{});ok(await p.evaluate(()=>document.querySelector('#lock').hidden),'right PIN opens the app');
await p.waitForTimeout(800);ok(await p.evaluate(()=>!!window.__testHooks.ev('S.offKey')),'offline copy key made in the background');
await p.evaluate(()=>window.__testHooks.lockNow());await p.waitForTimeout(300);for(const k of ['9','9','9','9'])await p.tap('#lock [data-pin="'+k+'"]');await p.tap('#lock [data-pin=go]');await p.waitForTimeout(600);
await p.waitForFunction(()=>/Wrong PIN/.test(document.querySelector('#lock').innerText),null,{timeout:8000}).catch(()=>{});ok(/Wrong PIN/.test(await p.innerText('#lock'))&&!(await p.evaluate(()=>document.querySelector('#lock').hidden)),'wrong PIN still refused');
ok(!errs.length,'no page errors '+errs.join('|'));await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
