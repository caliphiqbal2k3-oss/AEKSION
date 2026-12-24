// v140: Pakistan mode follows through: Activity boxes, How this month is going, tags, category detail, month statement
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT,sh=n=>'/home/claude/shots/v140_'+n+'_'+LOOK+'.png';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-24T12:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-24.148','version');
await p.evaluate(()=>{window.__db.settings[0].allowance={'2026-12':1500,'PKR:2026-12':40000}});
await E(`(async function(){await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:100000,sort:2}]);await loadAll();S.pkOk=true;render()})()`);await p.waitForTimeout(300);
const ubl=await E("S.accounts.find(a=>a.name==='UBL').id"),ae=await E("S.accounts.find(a=>a.name==='e& money').id");
const food=await E("S.cats.find(c=>c.kind==='expense'&&!c.parent_id).id"),inc=await E("(S.cats.find(c=>c.kind==='income')||{}).id||null");
await E(`(async function(){await insertRows('transactions',[
 {kind:'expense',account_id:'${ubl}',amount:1000,rate:0,amount_base:0,category_id:'${food}',date:'2026-12-20',description:'PKR food',tag:'Trip'},
 {kind:'expense',account_id:'${ubl}',amount:300,rate:0,amount_base:0,date:'2026-12-21',description:'Paid back X',is_adjustment:true},
 {kind:'income',account_id:'${ubl}',amount:5000,rate:0,amount_base:0,date:'2026-12-22',description:'Gift PKR'},
 {kind:'expense',account_id:'${ae}',amount:12,rate:1,amount_base:12,category_id:'${food}',date:'2026-12-23',description:'AED tea',tag:'Trip'},
 {kind:'income',account_id:'${ae}',amount:1500,rate:1,amount_base:1500,date:'2026-12-01',description:'Salary'}]);await loadAll();render()})()`);await p.waitForTimeout(300);
await E("S.view='activity';S.month='2026-12';render()");await p.waitForTimeout(300);
let k=await p.textContent('.three');ok(/Income · AED\s*1,500/.test(k)&&/Spent · AED\s*12/.test(k),'UAE: Activity boxes in AED and say AED '+k);
await E("S.view='settings';render()");await p.waitForSelector('#loccard');await p.click('[data-act=loc-set][data-v=pk]');await p.waitForTimeout(400);
await E("S.view='activity';render()");await p.waitForTimeout(300);
k=await p.textContent('.three');ok(/Income · PKR\s*5,000/.test(k)&&/Spent · PKR\s*1,000/.test(k)&&/Saved · PKR\s*4,000/.test(k),'Pakistan: Activity boxes in PKR, loan payback not counted '+k);
if(SHOT){await p.evaluate(()=>{var t=document.getElementById('toast');if(t)t.hidden=true;window.scrollTo(0,0)});await p.screenshot({path:sh('activity')})}
const g=await E("JSON.stringify(goingNums('2026-12',24))");ok(/"spent":1000/.test(g),'How this month is going: PKR in Pakistan '+g);
const gc=await E("goingCard()");ok(!/AED/.test(gc),'going card has no AED in Pakistan mode');
await E("openTag('trip')");await p.waitForTimeout(200);let t=await p.textContent('#sheet');ok(/Total · AED\s*12/.test(t)&&/Also spent in PKR accounts: PKR\s?1,000/.test(t),'tag shows the same in both modes: AED total plus PKR part (v143) '+t.slice(0,200));await E("closeSheet()");
ok((await E("catItems('"+food+"','2026-12-01','2026-12-31').length"))===1,'category detail: only the currency of where you are');
const sd=await E("JSON.stringify((function(){var d=stData('2026-12');return {pk:d.pk.length,sp:d.spent,inc:d.income}})())");ok(/"pk":2,"sp":1000,"inc":5000/.test(sd),'month statement in Pakistan mode: PKR totals, AED entries in their own card (v142) '+sd);
await E("S.view='settings';render()");await p.waitForSelector('#loccard');await p.click('[data-act=loc-set][data-v=ae]');await p.waitForTimeout(400);
ok(/"spent":12/.test(await E("JSON.stringify(goingNums('2026-12',24))")),'back in UAE: going card AED');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
