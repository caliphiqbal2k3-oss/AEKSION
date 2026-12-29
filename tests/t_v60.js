const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
for(const scheme of ['light','dark']){
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true},colorScheme:scheme});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-02T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','50000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
await p.waitForTimeout(500);
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
const E=(c)=>p.evaluate(s=>window.__testHooks.ev(s),c);
const T=async()=>await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));
// make loans via form: amana, borrowed, lent
async function mk(dir,person,amt,am){await E('openLoanForm(null)');await p.waitForTimeout(250);await p.click('[data-act=l-dir][data-v='+dir+']');await p.waitForTimeout(100);await p.fill('#l-person',person);await p.fill('#l-amt',String(amt));if(am)await p.check('#l-amana');await p.click('[data-act=loan-save]');await p.waitForTimeout(500)}
await E('openLoanForm(null)');await p.waitForTimeout(250);await p.click('[data-act=l-dir][data-v=borrowed]');await p.check('#l-amana');await p.waitForTimeout(150);
ok(await p.evaluate(()=>document.getElementById('l-due-wrap').hidden),scheme+': pay-back-by hidden for amana');
ok((await p.evaluate(()=>document.querySelector('#l-amana-wrap').textContent.trim()))==='This is an amana',scheme+': label is just "This is an amana"');
await p.uncheck('#l-amana');await p.waitForTimeout(100);ok(await p.evaluate(()=>document.querySelector('#l-amn-txt').hidden),scheme+': explanation hidden when it is off');/* v171: the text shows when This is an amana is on */
await p.check('#l-amana');await p.waitForTimeout(100);
ok(!(await p.evaluate(()=>document.querySelector('#l-amn-txt').hidden)),scheme+': turning it on shows the explanation');await p.uncheck('#l-amana');
await p.screenshot({path:'tests/out/v60-form-'+scheme+'.png'});
await p.click('[data-act=close]');await p.waitForTimeout(200);
await mk('borrowed','Harun',1000,true);await mk('lent','Sara',3000,false);await mk('borrowed','Omar',2500,false);
await p.click('[data-go=home]');await p.waitForTimeout(400);
const order=await p.evaluate(()=>{const hs=[...document.querySelectorAll('section.hero, .card, button.nwhero, [data-act=afford]')].map(e=>(e.innerText||'').slice(0,40).replace(/\s+/g,' '));return hs});
console.log(order.join(' | '));
const ix=r=>order.findIndex(x=>r.test(x));
ok(ix(/net worth/i)>=0&&ix(/held for others/i)>ix(/net worth/i),scheme+': Held for others sits after Net worth');
ok(ix(/afford/i)<ix(/net worth/i),scheme+': Net worth right after Can I afford');
await p.screenshot({path:'tests/out/v60-home-'+scheme+'.png'});
await p.evaluate(()=>{const c=document.querySelector('.amana-card');if(c)c.scrollIntoView({block:'center'})});await p.waitForTimeout(200);await p.screenshot({path:'tests/out/v60-homecard-'+scheme+'.png'});
await p.click('[data-go=wealth]');await p.waitForTimeout(300);await p.click('[data-act=wtab][data-v=loans]');await p.waitForTimeout(400);
await p.screenshot({path:'tests/out/v60-loans-'+scheme+'.png'});
const ov=await p.evaluate(()=>[...document.querySelectorAll('.lk .kpi')].map(k=>{const b=k.querySelector('b');return b.scrollWidth<=k.clientWidth})); 
ok(ov.every(Boolean),scheme+': Loans KPI numbers fit their boxes');
await p.evaluate(()=>window.scrollTo(0,9999));await p.waitForTimeout(200);await p.screenshot({path:'tests/out/v60-loans2-'+scheme+'.png'});
// single-loan sheets have add button
for(const [sel,txt] of [['.amana-card','Add more'],['x','']]){}
await E("openPerson('amana',personKey('Harun'))").catch(()=>{});await p.waitForTimeout(300);
let t=await T();ok(/Add more/.test(t),scheme+': Harun (amana) has Add more');
await p.click('[data-act=person-add]');await p.waitForTimeout(300);
ok((await p.evaluate(()=>document.getElementById('l-person').value))==='Harun','Add more pre-fills the name');
ok(await p.evaluate(()=>document.getElementById('l-amana').checked),'Add more keeps amana ticked');
await p.click('[data-act=close]');await p.waitForTimeout(200);
for(const [d,n] of [['lent','Sara'],['borrowed','Omar']]){await E("openPerson('"+d+"',personKey('"+n+"'))");await p.waitForTimeout(300);ok(/Add another loan/.test(await T()),scheme+': '+n+' has Add another loan');await p.click('[data-act=close]');await p.waitForTimeout(200)}
ok(p.errs.length===0,scheme+': no page errors '+p.errs.join(';'));
await ctx.close()}
await b.close();console.log(fails?'FAILED '+fails:'ALL PASS');process.exit(fails?1:0)})();
