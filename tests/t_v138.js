// v138: PKR fixes: sheet, forecast, no PKR rate box, zakat in PKR, wallet PKR line, Pakistan cash card, PKR spending on Budgets
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT,sh=n=>'/home/claude/shots/v138_'+n+'_'+LOOK+'.png';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-24T12:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-24.139','version');
await p.evaluate(()=>{window.__db.settings[0].allowance={'2026-12':1500}});
await E(`(async function(){await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:100000,sort:2,card_last4:'0768'}]);await loadAll();S.pkOk=true;render()})()`);await p.waitForTimeout(300);
const ubl=await E("S.accounts.find(a=>a.name==='UBL').id");
const food=await E("S.cats.find(c=>c.kind==='expense'&&!c.parent_id).id");
await E(`(async function(){await insertRows('transactions',[{kind:'expense',account_id:'${ubl}',amount:2500,rate:0,amount_base:0,category_id:'${food}',date:'2026-12-24',description:'Dinner'},{kind:'expense',account_id:'${ubl}',amount:9000,rate:0,amount_base:0,category_id:'${food}',date:'2026-12-30',description:'Future PKR'}]);await loadAll();render()})()`);await p.waitForTimeout(300);
// amana in PKR into UBL (same steps as v137)
await E("openLoanForm(null)");await p.waitForTimeout(200);await p.click('[data-act=l-dir][data-v=borrowed]');await p.waitForTimeout(100);
await p.selectOption('#l-acct',ubl);await p.waitForTimeout(150);await p.fill('#l-person','Father');await p.fill('#l-amt','30000');await p.check('#l-amana');await p.dispatchEvent('#l-amana','change');await p.waitForTimeout(100);
await p.click('[data-act=loan-save]');await p.waitForTimeout(600);
ok((await E("sepLoanTotals('PKR').held"))===30000,'father amana held in PKR');
// 3) rate
ok((await E("rateFor('PKR')"))===null,'no PKR rate is ever used');
await E("S.settings.rates=Object.assign({},S.settings.rates,{PKR:0.013});S.view='settings';render()");await p.waitForTimeout(200);
ok(!(await p.textContent('#app')).includes('1 PKR equals'),'no PKR box in Exchange rates');
ok((await E("rateFor('PKR')"))===null&&(await E("totalBase(balances()).sum"))===300,'even with an old saved PKR rate, PKR is not converted');
// 2) forecast
ok(!(await E("fcEvents().ev.some(function(e){return e.name==='Future PKR'})")),'forecast leaves out a future PKR entry');
// 4) zakat
const z=await E("JSON.stringify(zakatData().rows.map(function(r){return [r.g,r.n,r.v,r.cur||'']}))");
ok(/"UBL",127500,"PKR"/.test(z)&&/Father[^"]*",-30000,"PKR"/.test(z),'zakat: UBL Rs 127,500 and father amana -Rs 30,000 in their own PKR section '+z);
ok(!/Money in accounts","UBL/.test(z),'zakat: UBL not in the AED money');
// 1) sheet
const gs=await E("JSON.stringify((function(){var f=gsYearFiles()[0];return {tabs:f.tabs.map(function(t){return t.name}),sum:f.tabs[0].rows.slice(-1)[0],pk:(f.tabs.find(function(t){return t.name==='Pakistan PKR'})||{rows:[]}).rows.slice(-1)[0]}})())");
ok(/Pakistan PKR/.test(gs),'sheet: own Pakistan PKR tab '+gs);
ok(/"pk":\["Total","","","","",2500/.test(gs),'sheet: PKR tab total Rs 2,500 (future entry not yet)');
ok(!/"sum":\["Total",\d+,2500/.test(gs),'sheet: AED year summary does not count 2,500');
// 7) Home cash card in Pakistan
await E("S.view='settings';render()");await p.waitForSelector('#loccard');await p.click('[data-act=loc-set][data-v=pk]');await p.waitForTimeout(400);
await E("S.view='home';render()");await p.waitForTimeout(300);
let h=await p.textContent('.hero.cash');ok(/PKR\s?97,500/.test(h),'Pakistan: Cash in hand PKR 97,500 (127,500 minus 30,000 amana) '+h);
const ha=await p.textContent('#app');ok(/In PKR accounts[^]*PKR\s?127,500/.test(h)&&/UAE cash in hand[^]*AED\s?300/.test(ha)&&/Includes PKR\s?30,000 held/.test(ha),'Pakistan: In PKR accounts and UAE cash line');
if(SHOT){await p.evaluate(()=>{var t=document.getElementById('toast');if(t)t.hidden=true});await p.evaluate(()=>{var w=document.querySelector('.wl');window.scrollTo(0,w.getBoundingClientRect().top+window.scrollY-110)});await p.waitForTimeout(200);await p.screenshot({path:sh('home_pk')})}
// 6) wallet
await E("wlOpen()");await p.waitForTimeout(500);let w=await p.textContent('#sheet');ok(/Pakistan, kept separate[^]*PKR\s?97,500/.test(w)&&/AED\s?300/.test(w),'wallet: PKR line, AED totals unchanged');
if(SHOT){await p.evaluate(()=>{var t=document.getElementById('toast');if(t)t.hidden=true});const el=await p.$('.wl-sum');await el.scrollIntoViewIfNeeded();await el.screenshot({path:sh('wallet')})}
await E("closeSheet()");
// back to UAE: card as before
await E("S.view='settings';render()");await p.waitForSelector('#loccard');await p.click('[data-act=loc-set][data-v=ae]');await p.waitForTimeout(400);
await E("S.view='home';render()");await p.waitForTimeout(300);h=await p.textContent('.hero.cash');ok(/AED\s?300/.test(h)&&!h.includes('UAE cash in hand')&&h.includes('In all accounts'),'UAE: card in AED as before');
// option A: budgets
await E("S.view='plan';S.ptab='budgets';S.month='2026-12';render()");await p.waitForTimeout(300);
const bc=await p.$('.pk-spend');ok(!!bc&&/PKR\s?2,500/.test(await bc.textContent()),'Budgets: Spent in PKR card with Rs 2,500');
if(SHOT){await p.evaluate(()=>{var t=document.getElementById('toast');if(t)t.hidden=true});await bc.scrollIntoViewIfNeeded();await bc.screenshot({path:sh('budgets')})}
await E("openZakat()");await p.waitForTimeout(300);
if(SHOT){await p.evaluate(()=>{var t=document.getElementById('toast');if(t)t.hidden=true});const cs=await p.$$('#sheet .card');const el=cs.find?null:null;await p.evaluate(()=>{var c=[...document.querySelectorAll('#sheet .card h2')].find(x=>x.textContent.includes('Pakistan'));c&&c.scrollIntoView()});await p.waitForTimeout(200);await p.screenshot({path:sh('zakat')})}
ok((await p.textContent('#sheet')).includes('In Pakistan (PKR, not converted)'),'zakat screen shows the PKR section');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
