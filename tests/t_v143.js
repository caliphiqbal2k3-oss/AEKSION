// v143: tags show every currency in both modes; bills of the other country are shown, never hidden
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT,sh=n=>'/home/claude/shots/v143_'+n+'_'+LOOK+'.png';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:false})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
/* fixed day: the made-up data is from December 2026 */await p.clock.setFixedTime(new Date('2026-12-15T09:00:00+04:00'));await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2027-01-02.203','version');
ok(await E('APP_VERSION')==='2027-01-02.203','version');
await p.evaluate(()=>{window.__db.settings[0].allowance={'2026-12':1500,'PKR:2026-12':40000}});
await E(`(async function(){await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:100000,sort:2}]);await loadAll();S.pkOk=true;render()})()`);await p.waitForTimeout(300);
const ubl=await E("S.accounts.find(a=>a.name==='UBL').id"),ae=await E("S.accounts.find(a=>a.name==='e& money').id");
const food=await E("S.cats.find(c=>c.kind==='expense'&&!c.parent_id).id");
await E(`(async function(){await insertRows('transactions',[
 {kind:'expense',account_id:'${ae}',amount:500,rate:1,amount_base:500,category_id:'${food}',date:'2026-12-10',description:'Licence fee',tag:'Driving licence'},
 {kind:'expense',account_id:'${ubl}',amount:1000,rate:0,amount_base:0,category_id:'${food}',date:'2026-12-20',description:'Bus',tag:'Trip'},
 {kind:'expense',account_id:'${ubl}',amount:3000,rate:0,amount_base:0,category_id:'${food}',date:'2026-12-21',description:'Hotel',tag:'Trip'},
 {kind:'expense',account_id:'${ae}',amount:12,rate:1,amount_base:12,category_id:'${food}',date:'2026-12-19',description:'Airport tea',tag:'Trip'}]);
 await insertRows('recurring',[{kind:'expense',account_id:'${ubl}',amount:2000,description:'PK internet',frequency:'monthly',next_date:'2026-12-28',active:true},{kind:'expense',account_id:'${ae}',amount:50,description:'UAE phone',frequency:'monthly',next_date:'2026-12-29',active:true}]);
 await loadAll();render()})()`);await p.waitForTimeout(300);
const tagsIn=async()=>{await E("openTags()");await p.waitForTimeout(250);const t=await p.textContent('#sheet');await E("closeSheet()");return t};
let t1=await tagsIn();ok(/Driving licence[^]*AED\s*500/i.test(t1)&&/Trip[^]*PKR\s*4,000(\.00)?\s*\+\s*AED\s?12/i.test(t1),'UAE: tags show each currency '+t1.replace(/\s+/g,' ').slice(0,200));
let hc=await p.textContent('#app');ok(/Bills still due in Pakistan[^]*PKR\s?2,000/.test(hc)&&/Bills still due this month[^]*AED\s?50/.test(hc),'UAE: cash card shows AED bills and the Pakistan bill');
let fc=await E("fcCard()");ok(/Also due in Pakistan/.test(fc)&&/PK internet/.test(fc),'UAE: forecast lists the Pakistan bill');
await E("closeSheet();S.view='settings';render()");await p.waitForSelector('#loccard');await p.click('[data-act=loc-set][data-v=pk]');await p.waitForTimeout(400);
let t2=await tagsIn();ok(t2.replace(/\s+/g,' ')===t1.replace(/\s+/g,' '),'Pakistan: tags list exactly the same as in UAE');
await E("openTag('trip')");await p.waitForTimeout(200);let td=await p.textContent('#sheet');ok(/Total · PKR\s*4,000/.test(td)&&/Also spent in AED: AED\s?12/.test(td),'Trip tag: PKR main (more entries), AED part '+td.replace(/\s+/g,' ').slice(0,180));
if(SHOT){await p.evaluate(()=>{var t=document.getElementById('toast');if(t)t.hidden=true});await p.screenshot({path:sh('tag')})}
await E("closeSheet();S.view='home';render()");await p.waitForTimeout(300);hc=await p.textContent('#app');
ok(/Bills still due in the UAE[^]*AED\s?50/.test(hc)&&/Bills still due this month[^]*PKR\s?2,000/.test(hc),'Pakistan: cash card shows PKR bills and the UAE bill');
if(SHOT){await p.evaluate(()=>{var t=document.getElementById('toast');if(t)t.hidden=true;var w=document.querySelector('.wl');window.scrollTo(0,w.getBoundingClientRect().top+window.scrollY-110)});await p.waitForTimeout(200);await p.screenshot({path:sh('home_pk')})}
fc=await E("fcCard()");ok(/Also due in the UAE/.test(fc)&&/UAE phone/.test(fc),'Pakistan: forecast lists the UAE bill');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
