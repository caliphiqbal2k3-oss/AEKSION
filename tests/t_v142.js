// v142: Pakistan mode is its own PKR view: reports, budgets (own PKR limits), forecast, bills, charts
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT,sh=n=>'/home/claude/shots/v142_'+n+'_'+LOOK+'.png';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:false})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
/* fixed day: the made-up data is from December 2026 */await p.clock.setFixedTime(new Date('2026-12-27T09:00:00+04:00'));await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2027-01-02.202','version');
await p.evaluate(()=>{window.__db.settings[0].allowance={'2026-12':1500,'PKR:2026-12':40000}});
await E(`(async function(){await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:100000,sort:2}]);await loadAll();S.pkOk=true;render()})()`);await p.waitForTimeout(300);
const ubl=await E("S.accounts.find(a=>a.name==='UBL').id"),ae=await E("S.accounts.find(a=>a.name==='e& money').id");
const food=await E("S.cats.find(c=>c.kind==='expense'&&!c.parent_id).id");
await E(`(async function(){await insertRows('transactions',[
 {kind:'expense',account_id:'${ubl}',amount:1000,rate:0,amount_base:0,category_id:'${food}',date:'2026-12-20',description:'PKR food'},
 {kind:'income',account_id:'${ubl}',amount:5000,rate:0,amount_base:0,date:'2026-12-22',description:'Gift PKR'},
 {kind:'expense',account_id:'${ae}',amount:12,rate:1,amount_base:12,category_id:'${food}',date:'2026-12-23',description:'AED tea'},
 {kind:'income',account_id:'${ae}',amount:1500,rate:1,amount_base:1500,date:'2026-12-01',description:'Salary'}]);
 await insertRows('budgets',[{category_id:'${food}',monthly_limit:100}]);
 await insertRows('recurring',[{kind:'expense',account_id:'${ubl}',amount:2000,description:'PK internet',frequency:'monthly',next_date:'2026-12-28',active:true},{kind:'expense',account_id:'${ae}',amount:50,description:'UAE phone',frequency:'monthly',next_date:'2026-12-29',active:true}]);
 await loadAll();render()})()`);await p.waitForTimeout(300);
// UAE
ok((await E("monthStats('2026-12').spent"))===12,'UAE: month spent AED 12');
ok((await E("upcomingBills()"))===50,'UAE: bills due only the AED bill (PKR bill no longer added as AED)');
ok((await E("budgetRows('2026-12')[0].sp"))===12,'UAE: AED budget sees AED 12');
// switch
await E("closeSheet()");await p.waitForTimeout(300);await E("S.view='settings';render()");await p.waitForSelector('#loccard');await p.click('[data-act=loc-set][data-v=pk]');await p.waitForTimeout(400);
ok((await E("monthStats('2026-12').spent"))===1000&&(await E("monthStats('2026-12').income"))===5000,'Pakistan: month stats in PKR');
ok((await E("upcomingBills()"))===2000,'Pakistan: bills due only the PKR bill');
ok((await E("budgetRows('2026-12').length"))===0,'Pakistan: PKR budgets start empty');
await E("S.view='plan';S.ptab='budgets';S.month='2026-12';render()");await p.waitForTimeout(300);
ok(!(await p.$('.pk-spend')),'Pakistan: no separate "Spent in PKR" card (the budgets are PKR now)');
await E("openBudget(null)");await p.waitForTimeout(200);ok((await p.textContent('#sheet')).includes('Monthly limit (PKR)'),'budget form asks in PKR');
await p.selectOption('#b-cat',food);await p.fill('#b-lim','15000');await p.click('[data-act=bud-save]');await p.waitForTimeout(500);
ok((await p.evaluate(()=>window.__db.settings[0].allowance._pkb))&&(await p.evaluate(f=>window.__db.settings[0].allowance._pkb[f],food))===15000,'PKR budget saved with settings, AED budget table untouched');
ok((await p.evaluate(()=>window.__db.budgets.length))===1&&(await p.evaluate(()=>window.__db.budgets[0].monthly_limit))===100,'AED budget unchanged');
let bt=await p.textContent('#app');ok(/PKR\s?1,000\s*\/\s*PKR\s?15,000/.test(bt),'Budgets screen: PKR 1,000 / PKR 15,000');
if(SHOT){await p.evaluate(()=>{var t=document.getElementById('toast');if(t)t.hidden=true;window.scrollTo(0,0)});await p.screenshot({path:sh('budgets')})}
// edit + remove PKR budget
const bid=await E("budList()[0].id");await E("openBudget('"+bid+"')");await p.waitForTimeout(200);await p.fill('#b-lim','12000');await p.click('[data-act=bud-save]');await p.waitForTimeout(400);
ok((await p.evaluate(f=>window.__db.settings[0].allowance._pkb[f],food))===12000,'PKR budget edited');
// reports
await E("S.view='reports';S.rp='month';S.ra='2026-12';render()");await p.waitForTimeout(400);let rt=await p.textContent('.three');
ok(/Income · PKR\s*5,000/.test(rt)&&/Spent · PKR\s*1,000/.test(rt),'Reports in PKR '+rt);
if(SHOT){await p.evaluate(()=>{var t=document.getElementById('toast');if(t)t.hidden=true;window.scrollTo(0,0)});await p.screenshot({path:sh('reports')})}
ok((await E("catItems('"+food+"','2026-12-01','2026-12-31').map(t=>t.description).join()"))==='PKR food','category detail: PKR entries only');
// forecast
const fm=await E("JSON.stringify((function(){var m=fcModel();return {s:m.start,ev:m.ev.map(e=>e.name)}})())");ok(/"s":104000/.test(fm)&&/PK internet/.test(fm)&&!/UAE phone/.test(fm),'forecast in PKR: starts at PKR 104,000, PKR bill only '+fm);
// back to UAE
await E("S.view='settings';render()");await p.waitForSelector('#loccard');await p.click('[data-act=loc-set][data-v=ae]');await p.waitForTimeout(400);
ok((await E("budgetRows('2026-12')[0].lim"))===100&&(await E("monthStats('2026-12').spent"))===12,'back in UAE: AED budget and AED stats again');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
