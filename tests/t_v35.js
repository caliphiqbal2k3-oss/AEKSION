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
const bal=p=>p.evaluate(()=>({cash:freeMoney(),f1:fundBal('f1'),f2:fundBal('f2'),all:totalBase(balances()).sum}));
const p=await boot('dark');
// does the page expose helpers? they're in IIFE so use UI + text
const txt=()=>p.evaluate(()=>document.body.innerText);
await p.evaluate(()=>{window.__fb=()=>0});
await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=loans]');await p.click('[data-act=loan-add]');await p.waitForSelector('#l-src');
ok(await p.evaluate(()=>!document.querySelector('#l-src-wrap').hidden),'source block shown for a new loan I lent');
ok(await p.evaluate(()=>document.querySelectorAll('.ls-in').length===3),'cash + 2 funds listed');
await p.fill('#l-person','Salman');await p.fill('#l-amt','500');
let v=await p.evaluate(()=>[...document.querySelectorAll('.ls-in')].map(i=>i.value));ok(v[0]==='300'&&v[1]==='200'&&v[2]==='','auto split: cash 300, Savings 200 -> '+v.join('/'));
ok((await txt()).includes('Matches the loan'),'sum says it matches');
await p.screenshot({path:dir+'out/v35-form.png'});
// manual edit mismatch
await p.fill('#ls-cash','100');ok((await txt()).includes('still to choose'),'mismatch shows still to choose');
await p.click('[data-act=loan-save]');await p.waitForTimeout(200);ok((await p.evaluate(()=>document.querySelector('#l-err').textContent)).includes('add up'),'cannot save when parts do not match');
await p.fill('#ls-cash','300');await p.fill('#ls-f-f1','100');await p.fill('#ls-f-f2','100');
await p.click('[data-act=loan-save]');await p.waitForTimeout(500);
let m=await p.evaluate(()=>window.__db.fund_moves.filter(x=>x.transfer_group));ok(m.length===2&&m.every(x=>x.kind==='out'&&x.amount===100),'two fund moves out saved, linked to loan');
ok(await p.evaluate(()=>window.__db.transactions.some(t=>t.loan_id&&t.amount===500)),'account lowered by 500');
// pay back 250 (half)
await p.click('.hlist .prow2[data-act=loan]').catch(()=>{});await p.waitForTimeout(300);
ok((await txt()).includes('Taken from'),'loan sheet shows where money came from');
await p.click('[data-act=loan-pay]');await p.fill('#lp-amt','250');await p.click('[data-act=pay-save]');await p.waitForTimeout(600);
m=await p.evaluate(()=>window.__db.fund_moves.filter(x=>x.kind==='in'&&x.transfer_group));ok(m.length===2&&m.every(x=>x.amount===50),'half repaid -> half back to each fund (50 + 50)');
// repay the rest
await p.click('[data-act=loan-pay]');await p.waitForTimeout(200);await p.click('[data-act=pay-save]');await p.waitForTimeout(600);
m=await p.evaluate(()=>window.__db.fund_moves.filter(x=>x.kind==='in'&&x.transfer_group));ok(m.length===4&&m.filter(x=>x.fund_id==='f1').reduce((s,x)=>s+x.amount,0)===100&&m.filter(x=>x.fund_id==='f2').reduce((s,x)=>s+x.amount,0)===100,'fully repaid -> funds back to original (100 each)');
const fin=await p.evaluate(()=>{const f=id=>window.__db.fund_moves.filter(x=>x.fund_id===id).reduce((s,x)=>s+(x.kind==='in'?x.amount:-x.amount),0);return [f('f1'),f('f2')]});ok(fin[0]===1000&&fin[1]===300,'fund balances back to 1000 and 300');
// delete a payment returns fund moves
await p.click('[data-act=pay-del]');await p.click('[data-act=pay-del]');await p.waitForTimeout(500);
ok(await p.evaluate(()=>window.__db.fund_moves.filter(x=>x.kind==='in'&&x.transfer_group).length)===2,'deleting a payment removes its fund returns');
// delete loan removes all fund moves linked
await p.click('[data-act=loan-del]');await p.click('[data-act=loan-del]');await p.waitForTimeout(600);
ok(await p.evaluate(()=>window.__db.fund_moves.filter(x=>x.transfer_group).length)===0,'deleting the loan removes its fund moves');
// small loan: all from cash
await p.click('[data-act=loan-add]');await p.waitForSelector('#l-src');await p.fill('#l-person','Uwais');await p.fill('#l-amt','200');
v=await p.evaluate(()=>[...document.querySelectorAll('.ls-in')].map(i=>i.value));ok(v[0]==='200'&&v[1]===''&&v[2]==='','small loan: all from cash in hand');
await p.click('[data-act=l-dir][data-v=borrowed]');ok(await p.evaluate(()=>document.querySelector('#l-src-wrap').hidden),'hidden when I borrowed');
await p.click('[data-act=l-dir][data-v=lent]');await p.click('[data-act=l-mode][data-v=old]');ok(await p.evaluate(()=>document.querySelector('#l-src-wrap').hidden),'hidden when it already happened');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));console.log(fails?'FAILS '+fails:'ALL OK');await b.close()})();
