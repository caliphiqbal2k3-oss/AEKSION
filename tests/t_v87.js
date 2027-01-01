const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true},colorScheme:'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-07T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=(c)=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2027-01-01.195','version');
// before setup: form shows setup link
await E("openTx()");await p.waitForTimeout(200);await p.click('[data-act=form-kind][data-v=income]');await p.waitForTimeout(150);
ok(!(await p.$('[data-act=fm-setup]')),'no setup link on an empty account (v103)');
await E("closeSheet()");
// add columns to mock rows (simulates SQL step)
await p.evaluate(()=>{const d=window.__db,a=d.accounts[0].id,sal=d.categories.find(c=>c.kind==='income'&&!c.parent_id).id;
 d.transactions.forEach(t=>{t.for_month=null;t.budget_only=false});
 const mk=(id,date,amt,fm,bo,desc)=>d.transactions.push({id,user_id:'user-1',kind:'income',account_id:a,amount:amt,amount_base:amt,rate:1,date,description:desc,category_id:sal,is_refund:false,is_adjustment:false,for_month:fm,budget_only:bo,deleted_at:null,created_at:date+'T08:00:00Z'});
 mk('s1','2026-10-02',3000,null,true,'October salary');mk('s2','2026-10-31',1500,'2026-11',true,'November salary');mk('s3','2026-11-30',1500,'2026-12',false,'December salary');
 d.transactions.push({id:'e1',user_id:'user-1',kind:'expense',account_id:a,amount:100,amount_base:100,rate:1,date:'2026-11-10',description:'Food',category_id:d.categories.find(c=>c.kind==='expense'&&!c.parent_id).id,is_refund:false,is_adjustment:false,for_month:null,budget_only:false,deleted_at:null,created_at:'2026-11-10T08:00:00Z'})});
await E("loadAll().then(render)");await p.waitForTimeout(600);
ok(await E('fmReady()'),'ready after setup');
const bal=await E("totalBase(balances()).sum");ok(Math.abs(bal-(5000+1500-100))<0.01,'balance counts only the real Nov 30 salary: '+bal);
ok(await E("monthStats('2026-10').income")===3000,'October plan income 3000 (budget only)');
ok(await E("monthStats('2026-11').income")===1500,'November plan income 1500 (from 31 Oct)');
ok(await E("monthStats('2026-12').income")===1500,'December plan income 1500 (from 30 Nov)');
ok((await E("stData('2026-12').incItems.map(t=>t.id).join()"))==='s3','December statement lists the 30 Nov salary');
ok((await E("txRow(S.tx.find(t=>t.id==='s3'))")).includes('For December'),'history row says For December');
ok((await E("txRow(S.tx.find(t=>t.id==='s2'))")).includes('Record only'),'history row says Record only');
// form: late-month date suggests next month
await E("openTx()");await p.waitForTimeout(200);await p.click('[data-act=form-kind][data-v=income]');await p.waitForTimeout(150);
await p.fill('#f-date','2026-12-29');await p.dispatchEvent('#f-date','change');await p.waitForTimeout(200);
ok(await p.$eval('[data-act=fm-pick][data-v=true]',e=>e.getAttribute('aria-pressed'))==='true','29th pre-selects Next month');
ok(/January/.test(await p.textContent('[data-act=fm-pick][data-v=true]')),'Next month label says January');
await p.click('[data-act=fm-pick][data-v=false]');await p.waitForTimeout(150);
ok(await p.$eval('[data-act=fm-pick][data-v=false]',e=>e.getAttribute('aria-pressed'))==='true','his tap wins: This month');
await p.fill('#f-date','2026-12-30');await p.dispatchEvent('#f-date','change');await p.waitForTimeout(200);
ok(await p.$eval('[data-act=fm-pick][data-v=false]',e=>e.getAttribute('aria-pressed'))==='true','choice kept after changing the date');
await p.click('[data-act=fm-pick][data-v=true]');await p.fill('#f-amount','1500');
const cat=await p.$('[data-act=pick-cat]');if(cat)await cat.click();
await p.click('[data-act=save-tx]');await p.waitForTimeout(700);
const last=await p.evaluate(()=>window.__db.transactions.slice(-1)[0]);ok(last.for_month==='2027-01'&&last.budget_only===false,'saved for_month 2027-01: '+JSON.stringify([last.for_month,last.budget_only]));
// early-month date: this month by default; budget only toggle
await E("openTx()");await p.waitForTimeout(200);await p.click('[data-act=form-kind][data-v=income]');await p.waitForTimeout(150);
await p.fill('#f-date','2026-12-02');await p.dispatchEvent('#f-date','change');await p.waitForTimeout(200);
ok(await p.$eval('[data-act=fm-pick][data-v=false]',e=>e.getAttribute('aria-pressed'))==='true','2nd defaults to This month');
await p.click('[data-act=fm-budget]');await p.waitForTimeout(150);ok(await p.$eval('[data-act=fm-budget]',e=>e.getAttribute('aria-pressed'))==='true','budget only on');
if(process.env.SHOT){await p.evaluate(()=>{const s=document.getElementById('sheet');const el=document.querySelector('[data-act=fm-pick]');if(el)el.scrollIntoView({block:'center'})});await p.waitForTimeout(300);await p.screenshot({path:'/home/claude/v87_form.png'})}
await E("closeSheet()");
// editing keeps the choice
await E("openTx('s3')");await p.waitForTimeout(200);ok(await p.$eval('[data-act=fm-pick][data-v=true]',e=>e.getAttribute('aria-pressed'))==='true','editing the 30 Nov salary shows Next month');
await E("closeSheet()");
// v128: expense form has the month choice too, starting on This month
await E("openTx()");await p.waitForTimeout(200);ok(await p.$eval('[data-act=fm-pick][data-v=false]',e=>e.getAttribute('aria-pressed'))==='true','expenses start on This month (v128)');await E("closeSheet()");
// sheet data
const d=await E('gsData()');const y=d.files.find(f=>f.key==='exp-2026');
const nov=y.tabs.find(t=>t.name==='Nov'),dec=y.tabs.find(t=>t.name==='Dec'),oct=y.tabs.find(t=>t.name==='Oct');
ok(dec.rows.some(r=>/December salary \(arrived 30 Nov, for December\)/.test(r[3])&&r[6]===1500),'Dec tab has the 30 Nov salary with a note');
ok(nov.rows.some(r=>r[1]==='Income (record only)'&&r[6]===1500),'Nov tab has the budget-only 31 Oct salary');
ok(oct.rows.some(r=>r[1]==='Income (record only)'&&r[6]===3000),'Oct tab has budget-only 3000');
ok(!nov.rows.some(r=>/December salary/.test(r[3])),'30 Nov salary not in Nov tab');
if(process.env.SHOT){await E("S.view='activity';S.month='2026-11';render()");await p.waitForTimeout(300);await p.screenshot({path:'/home/claude/v87_history.png'})}

// expense record only
await E("openTx()");await p.waitForTimeout(200);
ok(!!(await p.$('[data-act=fm-budget]')),'expense form has Record only');ok(!!(await p.$('[data-act=fm-pick]')),'expense form has the month choice (v128)');
const b0=await E("totalBase(balances()).sum");
await p.fill('#f-amount','883');await p.click('[data-act=pick-cat]');await p.fill('#f-desc','File opening SDI');await p.fill('#f-date','2026-06-15');await p.click('[data-act=fm-budget]');await p.waitForTimeout(150);
await p.click('[data-act=save-tx]');await p.waitForTimeout(700);
const ex=await p.evaluate(()=>window.__db.transactions.slice(-1)[0]);ok(ex.kind==='expense'&&ex.budget_only===true&&ex.for_month===null,'expense saved as record only');
ok(Math.abs((await E("totalBase(balances()).sum"))-b0)<0.01,'record-only expense leaves balance unchanged');
ok((await E("monthStats('2026-06').spent"))===883,'June spending includes it');
// dividend record only
const inv=await p.evaluate(()=>{const d=window.__db;d.investments=d.investments||[];d.investments.push({id:'iv1',user_id:'user-1',name:'Apple',type:'stock',quantity:1.04,buy_price:900,fees:0,buy_date:'2025-06-01',current_price:1266,status:'open',currency:'AED',platform:'Sarwa',created_at:'2025-06-01T00:00:00Z'});return 1});
await E("loadAll().then(render)");await p.waitForTimeout(500);
const b1=await E("totalBase(balances()).sum");
await E("openDividend('iv1')");await p.click('#sheet [data-act=pr-c][data-v=AED]');await p.waitForTimeout(200);ok(!!(await p.$('[data-act=div-where][data-v=broker][aria-pressed=true]')),'dividend sheet defaults to Kept at broker');const w0=await E('worth().inv');const n0=await E("monthStats('2026-11').income");
await p.fill('#d-amt','0.73');await p.fill('#d-date','2026-11-16');await p.click('[data-act=div-save]');await p.waitForTimeout(600);
ok(Math.abs((await E("totalBase(balances()).sum"))-b1)<0.01,'kept dividend leaves bank balance unchanged');ok(Math.abs((await E('worth().inv'))-w0-0.73)<0.001,'kept dividend adds to investments');ok((await E("monthStats('2026-11').income"))===n0,'kept dividend not in monthly income');ok(!(await E('JSON.stringify(gsData())')).includes('Dividend from Apple","Main'),'kept dividend not in the expenses and income sheet');
ok((await E("invCalc(S.invs.find(v=>v.id==='iv1')).divs"))===0.73,'dividend counted on the holding');
const b2=await E("totalBase(balances()).sum");await E("openDividend('iv1')");await p.click('#sheet [data-act=pr-c][data-v=AED]');await p.waitForTimeout(200);await p.click('[data-act=div-where][data-v=bank]');ok(await p.$eval('#d-acct-f',e=>!e.hidden),'bank choice shows the account');await p.fill('#d-amt','5');await p.fill('#d-date','2026-12-01');await p.click('[data-act=div-save]');await p.waitForTimeout(600);ok(Math.abs((await E("totalBase(balances()).sum"))-b2-5)<0.01,'paid-to-bank dividend raises the balance');
await E("openInv('iv1')").catch(()=>{});await p.waitForTimeout(300);ok(/Dividends recorded up to\s*1 Dec 2026/.test(await p.evaluate(()=>document.getElementById('sheet').innerText)),'holding shows Dividends recorded up to 1 Dec 2026');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();process.exit(fails?1:0)})();
