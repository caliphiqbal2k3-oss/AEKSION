const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
async function boot(sch){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:sch||'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
 await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
 const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
 await p.evaluate(()=>{const d=window.__db;d.funds.push({id:'f1',user_id:'user-1',name:'Savings',kind:'savings',target_amount:5000,target_date:null,archived:false,sort:0,created_at:'2026-11-01T00:00:00Z'},{id:'f2',user_id:'user-1',name:'Travel',kind:'savings',target_amount:2000,target_date:null,archived:false,sort:1,created_at:'2026-11-01T00:00:00Z'});
  d.fund_moves.push({id:'m1',user_id:'user-1',fund_id:'f1',kind:'in',amount:1000,date:'2026-11-01',note:null,transfer_group:null,created_at:'2026-11-01T00:00:00Z'},{id:'m2',user_id:'user-1',fund_id:'f2',kind:'in',amount:300,date:'2026-11-01',note:null,transfer_group:null,created_at:'2026-11-01T00:00:00Z'})});
 await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);return p}
const p=await boot('dark');const txt=()=>p.evaluate(()=>document.body.innerText);
const fsum=(id)=>p.evaluate(id=>window.__db.fund_moves.filter(x=>x.fund_id===id).reduce((s,x)=>s+(x.kind==='in'?x.amount:-x.amount),0),id);
async function lend(name,amt){await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=loans]');await p.click('[data-act=loan-add]');await p.waitForSelector('#l-src');await p.fill('#l-person',name);await p.fill('#l-amt',String(amt));await p.click('[data-act=loan-save]');await p.waitForTimeout(500)}
await lend('Salman',500);
ok(await fsum('f1')===800&&await fsum('f2')===300,'lent 500: 300 cash + 200 from Savings (largest fund)');
await p.click('.hlist .prow2[data-act=loan]');await p.waitForTimeout(300);
await p.click('[data-act=loan-pay]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.querySelector('#lp-dest-wrap').hidden),'full payment: no question asked');
await p.fill('#lp-amt','250');await p.waitForTimeout(200);
ok(await p.evaluate(()=>!document.querySelector('#lp-dest-wrap').hidden),'half payment: question shown');
const opts=await p.evaluate(()=>[...document.querySelectorAll('#lp-dest option')].map(o=>o.textContent));ok(opts.join('|')==='Back the same way it left|Cash in hand|Savings|Travel','choices: '+opts.join(' / '));
await p.screenshot({path:dir+'out/v35-pay.png'});
await p.selectOption('#lp-dest','cash');await p.click('[data-act=pay-save]');await p.waitForTimeout(600);
ok(await p.evaluate(()=>window.__db.fund_moves.filter(x=>x.kind==='in'&&x.transfer_group).length)===0,'chose Cash in hand: funds untouched');
await p.click('[data-act=loan-pay]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.querySelector('#lp-dest-wrap').hidden),'last payment (full rest): no question');
await p.click('[data-act=pay-save]');await p.waitForTimeout(600);
ok(await fsum('f1')===1000&&await fsum('f2')===300,'final payment returns funds to where they came from');
// second loan, choose another fund
await p.click('[data-act=close]').catch(()=>{});await p.waitForTimeout(200);
await lend('Uwais',500);
await p.click('.hlist .prow2[data-act=loan]').catch(()=>{});await p.waitForTimeout(300);
ok(await fsum('f1')===800&&await fsum('f2')===300,'second loan lent');
await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-act=loan]')].find(x=>x.innerText.includes('Uwais'));if(b)b.click()});await p.waitForTimeout(300);
await p.click('[data-act=loan-pay]');await p.fill('#lp-amt','100');await p.waitForTimeout(200);await p.selectOption('#lp-dest','f:f2');await p.click('[data-act=pay-save]');await p.waitForTimeout(600);
ok(await fsum('f2')===400&&await fsum('f1')===800,'chose Travel: Travel +100, Savings unchanged');
// pay rest 'same' -> funds restore only up to what is open
await p.click('[data-act=loan-pay]');await p.waitForTimeout(200);await p.click('[data-act=pay-save]');await p.waitForTimeout(600);
ok(await fsum('f1')===1000&&await fsum('f2')===400,'rest of payment restores Savings, Travel not over-filled ('+await fsum('f1')+'/'+await fsum('f2')+')');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));console.log(fails?'FAILS '+fails:'ALL OK');await b.close()})();
