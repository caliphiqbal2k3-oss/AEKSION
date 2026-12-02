const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();
for(const scheme of ['light','dark']){
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true},colorScheme:scheme});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-02T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','29317.8');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db;d.assets=d.assets||[];d.assets.push({id:'a1',user_id:'user-1',name:'Apartment deposit',value:12000,created_at:'2026-11-01T00:00:00Z'},{id:'a2',user_id:'user-1',name:'Toyota Corolla 2019',value:38500,created_at:'2026-11-01T00:00:00Z'});d.liabilities=d.liabilities||[];d.liabilities.push({id:'d1',user_id:'user-1',name:'Car loan - Mashreq',balance:24000,min_payment:1350,created_at:'2026-11-01T00:00:00Z'},{id:'d2',user_id:'user-1',name:'Credit card',balance:3150.75,min_payment:300,created_at:'2026-11-01T00:00:00Z'})});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
const E=(c)=>p.evaluate(s=>window.__testHooks.ev(s),c);
async function mk(dir,person,amt,am){await E('openLoanForm(null)');await p.waitForTimeout(250);await p.click('[data-act=l-dir][data-v='+dir+']');await p.waitForTimeout(100);await p.fill('#l-person',person);await p.fill('#l-amt',String(amt));if(am)await p.check('#l-amana');await p.click('[data-act=loan-save]');await p.waitForTimeout(500)}
await mk('borrowed','Salman',2000,true);await mk('lent','Omar',3725,false);await mk('borrowed','Fatima',4600,false);
await p.click('[data-go=wealth]');await p.waitForTimeout(400);
await p.screenshot({path:'tests/out/v60b-w1-'+scheme+'.png'});
await p.evaluate(()=>window.scrollTo(0,700));await p.waitForTimeout(200);await p.screenshot({path:'tests/out/v60b-w2-'+scheme+'.png'});
await p.evaluate(()=>window.scrollTo(0,1500));await p.waitForTimeout(200);await p.screenshot({path:'tests/out/v60b-w3-'+scheme+'.png'});
await p.click('[data-go=home]');await p.waitForTimeout(400);await p.evaluate(()=>{const c=document.querySelector('.amana-card');if(c)c.scrollIntoView({block:'center'})});await p.waitForTimeout(200);await p.screenshot({path:'tests/out/v60b-home-'+scheme+'.png'});
await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=loans]');await p.waitForTimeout(300);await p.evaluate(()=>{const c=[...document.querySelectorAll('.card')].find(x=>/Held for others/.test(x.innerText));if(c)c.scrollIntoView({block:'center'})});await p.waitForTimeout(200);await p.screenshot({path:'tests/out/v60b-loans-'+scheme+'.png'});
console.log(scheme,'errors:',p.errs.join(';')||'none');await ctx.close()}
await b.close()})();
