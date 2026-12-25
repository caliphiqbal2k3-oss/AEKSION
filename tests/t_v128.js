// v128: "Which month is it for?" on expenses. Money leaves the account on the real date; the entry counts in next month's allowance and budgets.
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true},colorScheme:'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-22T19:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=(c)=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-25.151','version');
await p.evaluate(()=>{const d=window.__db,a=d.accounts[0].id,food=d.categories.find(c=>c.kind==='expense'&&!c.parent_id).id;
 d.transactions.forEach(t=>{t.for_month=null;t.budget_only=false});
 d.transactions.push({id:'e1',user_id:'user-1',kind:'expense',account_id:a,amount:300,amount_base:300,rate:1,date:'2026-12-05',description:'Groceries',category_id:food,is_refund:false,is_adjustment:false,for_month:null,budget_only:false,deleted_at:null,created_at:'2026-12-05T08:00:00Z'});
 d.budgets=d.budgets||[];d.budgets.push({id:'b1',user_id:'user-1',category_id:food,monthly_limit:1000});});
await E("loadAll().then(render)");await p.waitForTimeout(600);
ok(await E('fmReady()'),'month column ready');
const food=await E("S.cats.find(c=>c.kind==='expense'&&!c.parent_id).id");
const bal0=await E("totalBase(balances()).sum"),dec0=await E("monthStats('2026-12').spent"),jan0=await E("monthStats('2027-01').spent");
ok(dec0===300,'December spending before: '+dec0);
// form
await E("openTx()");await p.waitForTimeout(250);
ok(await p.$eval('[data-act=fm-pick][data-v=false]',e=>e.getAttribute('aria-pressed'))==='true','new expense starts on This month');
ok(/December/.test(await p.textContent('[data-act=fm-pick][data-v=false]'))&&/January/.test(await p.textContent('[data-act=fm-pick][data-v=true]')),'labels say December and January');
await p.fill('#f-date','2026-12-29');await p.dispatchEvent('#f-date','change');await p.waitForTimeout(200);
ok(await p.$eval('[data-act=fm-pick][data-v=false]',e=>e.getAttribute('aria-pressed'))==='true','late in the month an expense still starts on This month (no guess)');
await p.fill('#f-date','2026-12-22');await p.dispatchEvent('#f-date','change');await p.waitForTimeout(150);
await p.fill('#f-amount','200');await p.click('[data-act=pick-cat][data-id="'+food+'"]');await p.fill('#f-desc','Shoes');
await p.click('[data-act=fm-pick][data-v=true]');await p.waitForTimeout(150);
const sh=await p.evaluate(()=>document.getElementById('sheet').innerText);
ok(/Comes off your account on its real date\. Counts in January/.test(sh),'hint explains it');
if(SHOT){await p.evaluate(()=>{const el=document.querySelector('[data-act=fm-pick]');if(el)el.scrollIntoView({block:'center'})});await p.waitForTimeout(300);await p.screenshot({path:'/home/claude/shots/v128_form_'+LOOK+'.png'})}
await p.click('[data-act=save-tx]');await p.waitForTimeout(700);
const last=await p.evaluate(()=>window.__db.transactions.slice(-1)[0]);
ok(last.kind==='expense'&&last.for_month==='2027-01'&&last.budget_only===false&&last.date==='2026-12-22','saved for January, dated 22 Dec: '+JSON.stringify([last.for_month,last.date]));
ok(Math.abs((await E("totalBase(balances()).sum"))-(bal0-200))<0.01,'balance goes down today');
ok((await E("monthStats('2026-12').spent"))===300,'December allowance and spending unchanged');
ok((await E("monthStats('2027-01').spent"))===jan0+200,'January spending includes it');
ok((await E("spentIn('"+food+"','2027-01')"))===200&&(await E("spentIn('"+food+"','2026-12')"))===300,'category budget counts it in January');
ok((await E("txRow(S.tx.find(t=>t.id==='"+last.id+"'))")).includes('For January'),'row says For January');
await E("S.view='activity';S.month='2026-12';render()");await p.waitForTimeout(200);
ok(!(await E("filteredTx().some(t=>t.id==='"+last.id+"')")),'not listed under December');
ok(await p.$eval('[data-act=mnext]',e=>!e.disabled),'v129: next-month arrow works in December');
await p.click('[data-act=mnext]');await p.waitForTimeout(200);ok((await E('S.month'))==='2027-01','v129: arrow opens January');
ok(await p.$eval('[data-act=mnext]',e=>e.disabled),'v129: no arrow past January');
ok(await E("filteredTx().some(t=>t.id==='"+last.id+"')"),'listed under January');
if(SHOT){await p.screenshot({path:'/home/claude/shots/v128_activity_'+LOOK+'.png'})}
// month pace: December pace leaves it out
ok((await E("goingNums('2026-12',31).spent"))===300,'December pace leaves it out');
ok((await E("goingNums('2027-01',1).spent"))===200,'January pace counts it from day 1');
// editing keeps the choice; switching back to This month
await E("openTx('"+last.id+"')");await p.waitForTimeout(250);
ok(await p.$eval('[data-act=fm-pick][data-v=true]',e=>e.getAttribute('aria-pressed'))==='true','editing shows Next month');
await p.click('[data-act=fm-pick][data-v=false]');await p.click('[data-act=save-tx]');await p.waitForTimeout(700);
ok((await p.evaluate(id=>window.__db.transactions.find(t=>t.id===id).for_month,last.id))===null,'switched back to December');
ok((await E("monthStats('2026-12').spent"))===500,'now counts in December');
// sheet copy
await E("openTx('"+last.id+"')");await p.waitForTimeout(200);await p.click('[data-act=fm-pick][data-v=true]');await p.click('[data-act=save-tx]');await p.waitForTimeout(700);
const d=await E('gsData()');const y7=d.files.find(f=>f.key==='exp-2027');
ok(!!y7&&y7.tabs.find(t=>t.name==='Jan').rows.some(r=>/Shoes \(arrived 22 Dec, for January\)/.test(r[3])),'Google Sheet: January tab with a note');
// v129: with nothing moved, Activity stops at this month again
await E("openTx('"+last.id+"')");await p.waitForTimeout(200);await p.click('[data-act=fm-pick][data-v=false]');await p.click('[data-act=save-tx]');await p.waitForTimeout(700);
await E("S.view='activity';S.month='2026-12';render()");await p.waitForTimeout(200);ok(await p.$eval('[data-act=mnext]',e=>e.disabled),'v129: arrow off when nothing is for next month');
// income still suggests next month late in the month
await E("openTx()");await p.waitForTimeout(200);await p.click('[data-act=form-kind][data-v=income]');await p.waitForTimeout(150);await p.fill('#f-date','2026-12-29');await p.dispatchEvent('#f-date','change');await p.waitForTimeout(200);
ok(await p.$eval('[data-act=fm-pick][data-v=true]',e=>e.getAttribute('aria-pressed'))==='true','income on the 29th still suggests Next month');
await E("closeSheet()");
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();process.exit(fails?1:0)})();
