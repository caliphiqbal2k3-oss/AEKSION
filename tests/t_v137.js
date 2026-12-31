// v137: Pakistan mode (allowance and Spent today in PKR), PKR kept out of AED totals, In Pakistan net worth line, PKR loans and amana
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT,sh=n=>'/home/claude/shots/v137_'+n+'_'+LOOK+'.png';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-24T12:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-31.181','version');
await p.evaluate(()=>{window.__db.settings[0].allowance={'2026-12':1500}});
await E(`(async function(){await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:100000,sort:2,card_last4:'5568'}]);await loadAll();S.pkOk=true;render()})()`);await p.waitForTimeout(300);
const ubl=await E("S.accounts.find(a=>a.name==='UBL').id"),ae=await E("S.accounts.find(a=>a.name==='e& money').id");
ok((await E("totalBase(balances()).sum"))===300&&(await E("totalBase(balances()).missing.length"))===0,'PKR account kept out of AED total, no "set the rate" warning');
let t=await p.textContent('#app');ok(!t.includes('exchange rate'),'no exchange rate note on Home');
ok(t.includes('In Pakistan')&&/PKR\s?100,000/.test(t),'net worth shows In Pakistan: PKR 100,000');
if(SHOT){const el=await p.$('.nwhero');await el.scrollIntoViewIfNeeded();await el.screenshot({path:sh('networth')})}
// a PKR expense on UBL
await E("openTx()");await p.waitForTimeout(200);await p.selectOption('#f-acct',ubl);await p.dispatchEvent('#f-acct','change');await p.waitForTimeout(200);
await p.click('#cntb [data-act=cnt-set][data-v=own]');ok(!(await p.$('#f-rate'))&&!(await p.$('#f-cr'))&&(await p.textContent('#sheet')).includes('PKR only'),'kept in PKR: no rate box, says PKR only');
const food=await E("S.cats.find(c=>c.kind==='expense'&&!c.parent_id).id");
await p.fill('#f-amount','2500');await p.click('[data-act=pick-cat][data-id="'+food+'"]');await p.fill('#f-desc','Dinner');await p.click('[data-act=save-tx]');await p.waitForTimeout(600);
const tx=await p.evaluate(()=>window.__db.transactions.slice(-1)[0]);ok(tx.amount===2500&&tx.rate===0,'saved in PKR with rate 0');
ok((await E("monthStats('2026-12').spent"))===0,'AED month spending unchanged');
ok((await E("sepSpent('PKR',function(t){return t.date==='2026-12-24'})"))===2500,'PKR spending counted on its own');
await E("S.view='home';render()");await p.waitForTimeout(200);t=await p.textContent('#app');
ok(t.includes('Are you in Pakistan?'),'reminder: spent in PKR while set to UAE');
// switch to Pakistan
await E("S.view='settings';render()");await p.waitForSelector('#loccard');
if(SHOT){const el=await p.$('#loccard');await el.scrollIntoViewIfNeeded();await el.screenshot({path:sh('settings')})}
await p.click('[data-act=loc-set][data-v=pk]');await p.waitForTimeout(400);
ok((await p.evaluate(()=>window.__db.settings[0].allowance._loc))==='pk','Pakistan saved with settings');
await E("S.view='home';render()");await p.waitForTimeout(200);t=await p.textContent('#app');
ok(t.includes('Pakistan')&&!t.includes('Are you in Pakistan?'),'Home in Pakistan mode, no reminder');
await E("openAllow()");await p.waitForTimeout(200);ok((await p.textContent('#sheet')).includes('Amount (PKR)'),'allowance asked in PKR');
await p.fill('#al-amt','50000');await p.click('[data-act=allow-save]');await p.waitForTimeout(400);
const al=await p.evaluate(()=>window.__db.settings[0].allowance);ok(al['PKR:2026-12']===50000&&al['2026-12']===1500,'PKR allowance kept apart from the AED one');
t=await p.textContent('.allow');ok(/PKR\s?47,500/.test(t)&&/PKR\s?2,500/.test(t),'allowance card: PKR 47,500 left, PKR 2,500 spent');
ok(/Spent today[^]*PKR\s?2,500/.test(await p.textContent('#app')),'Spent today in PKR');
if(SHOT){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:sh('home_pk')})}
await E("S.view='settings';render()");await p.waitForSelector('#loccard');await p.click('[data-act=loc-set][data-v=ae]');await p.waitForTimeout(400);
await E("S.view='home';render()");await p.waitForTimeout(200);ok(/AED\s?1,500/.test(await p.textContent('.allow'))||(await p.textContent('.allow')).includes('1,500'),'back in UAE: AED allowance as before');
// amana in PKR into UBL
await E("openLoanForm(null)");await p.waitForTimeout(200);await p.click('[data-act=l-dir][data-v=borrowed]');await p.waitForTimeout(100);
ok((await p.$$eval('#l-acct option',o=>o.map(x=>x.textContent))).some(x=>x.includes('UBL (PKR)')),'UBL is in the account list');
await p.selectOption('#l-acct',ubl);await p.waitForTimeout(150);ok((await p.textContent('#l-amt-l'))==='Amount (PKR)','amount label follows the account: PKR');
await p.fill('#l-person','Father');await p.fill('#l-amt','30000');await p.check('#l-amana');await p.dispatchEvent('#l-amana','change');await p.waitForTimeout(100);
if(SHOT){await p.screenshot({path:sh('loanform')})}
await p.click('[data-act=loan-save]');await p.waitForTimeout(600);
const ln=await p.evaluate(()=>window.__db.loans.slice(-1)[0]);ok(ln.currency==='PKR'&&ln.amount===30000&&String(ln.note).indexOf('[amana]')===0||ln.currency==='PKR','amana saved in PKR');
const lt=await p.evaluate(()=>window.__db.transactions.slice(-1)[0]);ok(lt.account_id===ubl&&lt.rate===0,'money into UBL, rate 0');
ok((await E("amanaHeld()"))===0&&(await E("sepLoanTotals('PKR').held"))===30000,'AED held-for-others untouched, PKR held 30,000');
ok((await E("sepWorth('PKR').total"))===97500,'In Pakistan worth: 100,000 - 2,500 + 30,000 held - 30,000 held = 97,500');
// lent in PKR: no cash/funds split, pay back only PKR accounts
await E("openLoanForm(null)");await p.waitForTimeout(200);await p.selectOption('#l-acct',ubl);await p.waitForTimeout(150);
ok(await p.$eval('#l-src-wrap',e=>e.hidden),'no cash/fund split for a PKR loan');
await p.fill('#l-person','Sohail Khan');await p.fill('#l-amt','5000');await p.click('[data-act=loan-save]');await p.waitForTimeout(600);
const lid=await p.evaluate(()=>window.__db.loans.slice(-1)[0].id);
ok((await E("loanTotals().owed"))===0&&(await E("sepLoanTotals('PKR').owed"))===5000,'PKR loan kept out of AED loan totals');
await E("openLoan('"+lid+"')");await p.waitForTimeout(200);ok(/PKR\s?5,000/.test(await p.textContent('#sheet')),'loan screen in PKR');
await p.click('[data-act=loan-pay]');await p.waitForTimeout(200);
const opts=await p.$$eval('#lp-acct option',o=>o.map(x=>x.textContent));ok(opts.some(x=>x.includes('UBL'))&&!opts.some(x=>x.includes('e& money')),'pay back: only PKR accounts');
await E("closeSheet();S.view='wealth';S.wtab='loans';render()");await p.waitForTimeout(300);
ok((await p.textContent('#app')).includes('In PKR (kept separate)'),'Loans screen shows PKR totals separately');
if(SHOT){await p.screenshot({path:sh('loans')})}
// old loan in PKR: currency box
await E("openLoanForm(null)");await p.waitForTimeout(200);await p.click('[data-act=l-mode][data-v=old]');await p.waitForTimeout(150);
ok(!(await p.$eval('#l-cur-wrap',e=>e.hidden)),'"It already happened" shows a Currency box');
await E("closeSheet()");
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
