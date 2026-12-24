const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
async function boot(b,flags){const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:1,hasTouch:true,isMobile:true}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(String(e)));
  await p.clock.install({time:new Date('2026-12-08T10:00:00')});
  await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'+flags});await p.addInitScript({content:mock});
  await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
  await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
  p.E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);return p}
const seed=`(function(){var d=window.__db,a=d.accounts[0].id,c=d.categories.find(function(x){return x.kind==='expense'&&!x.parent_id}).id;
 var add=function(kind,amt,date,desc){d.transactions.push({id:crypto.randomUUID(),user_id:'user-1',kind:kind,account_id:a,amount:amt,rate:1,amount_base:amt,date:date,description:desc,category_id:kind==='expense'?c:null,deleted_at:null,is_refund:false,is_adjustment:false,created_at:'2026-10-01T00:00:00Z'})};
 add('income',4000,'2026-11-02','Salary Nov');add('expense',3000,'2026-11-10','Rent Nov');add('income',5000,'2026-12-02','Salary Dec');add('expense',3500,'2026-12-05','Rent Dec');
 d.accounts[0].created_at='2026-10-01T00:00:00Z';return a})()`;
(async()=>{const b=await chromium.launch();
/* ---- A: before the setup script ---- */
let p=await boot(b,'');await p.evaluate(seed);await p.evaluate(()=>window.__testHooks.startApp());await p.waitForSelector('.hero');
ok(await p.isVisible('#svcard'),'Home has the Savings rate card');
let t=await p.textContent('#svcard');ok(t.includes('30%')&&t.includes('Last month25%')||(t.includes('30%')&&t.includes('25%')),'this month 30% (5000-3500), last month 25%: '+t.replace(/\s+/g,' ').slice(0,160));
await p.E("go('settings')");await p.waitForSelector('#bmcard');
ok((await p.textContent('#bmcard')).includes('Set up'),'bank match asks for the one setup step when the table is missing');
ok(!(await p.$('[data-act=import]')),'Import from budget app is gone');
await p.click('[data-act=hist-all]');await p.waitForSelector('[data-act=v99-copy]');ok(true,'Change history opens the setup step when not set up');
ok(await p.evaluate(()=>/entry_history/.test(window.__testHooks.ev('V99_SQL'))&&/bank_matches/.test(window.__testHooks.ev('V99_SQL'))),'setup script holds both tables');
await p.click('[data-act=close]');
/* find a feature */
await p.fill('#ff-q','balance');await p.waitForSelector('.ff-row');t=await p.textContent('#ff-res');ok(t.includes('Check balance')&&t.includes('Monthly bank match'),'Find a feature: "balance" finds Check balance and bank match');
await p.fill('#ff-q','zzzz');ok((await p.textContent('#ff-res')).includes('Nothing found'),'Find a feature: nothing found message');
await p.fill('#ff-q','check balance');await p.click('.ff-row');await p.waitForTimeout(200);ok(await p.evaluate(()=>window.__testHooks.ev("S.view+'/'+S.wtab"))==='wealth/accounts','tapping Check balance opens Wealth → Accounts');
/* health line */
await p.waitForTimeout(1500);await p.E("S.capOk=true;S.capPaused=false;S.capLast={created_at:new Date(Date.now()-5*864e5).toISOString(),merchant:'Carrefour',amount:12};go('home')");await p.waitForSelector('#capquiet');
ok((await p.textContent('#capquiet')).includes('5 days'),'Home warns after 5 quiet days');
await p.click('[data-act=cap-nopay]');await p.waitForTimeout(200);ok(!(await p.$('#capquiet')),'I haven\'t paid hides the warning');await p.E("render()");ok(!(await p.$('#capquiet')),'stays hidden after refresh');
await p.E("localStorage.setItem('aek-capquiet',JSON.stringify({last:S.capLast.created_at,at:Date.now()-4*864e5}));render()");ok(!!(await p.$('#capquiet')),'comes back after another 3 days');await p.E("localStorage.removeItem('aek-capquiet')");
await p.E("S.capLast={created_at:new Date(Date.now()-3600e3).toISOString(),merchant:'Carrefour'};render()");ok(!(await p.$('#capquiet')),'no warning when a payment came an hour ago');
await p.E("S.capLast.created_at=new Date(Date.now()-5*864e5).toISOString();S.capPaused=true;render()");ok(!(await p.$('#capquiet')),'no warning while capture is paused');
await p.E("go('settings')");await p.waitForTimeout(600);await p.E("S.capOk=true;S.capPaused=false;S.capLast={created_at:new Date(Date.now()-3600e3).toISOString(),merchant:'Carrefour'};render()");await p.waitForSelector('#caplast');ok(/Last payment received: today/.test(await p.textContent('#caplast'))&&(await p.textContent('#caplast')).includes('Carrefour'),'Settings shows Last payment received: today (Carrefour)');
ok(p.errs.length===0,'no page errors (A) '+p.errs.join(';'));
/* ---- B: after the setup script ---- */
p=await boot(b,'window.__v99On=true;');const aid=await p.evaluate(seed);await p.evaluate(()=>window.__testHooks.startApp());await p.waitForSelector('.hero');await p.waitForFunction(()=>window.__testHooks.ev('!!S.matchOk&&!!S.histOk'),null,{timeout:20000});
await p.E("go('settings')");await p.waitForSelector('#bmcard');t=await p.textContent('#bmcard');ok(t.includes('November')&&t.includes('Not matched yet'),'card: November not matched yet: '+t.replace(/\s+/g,' ').slice(0,90));
await p.click('#bmcard [data-act=mt-open]');await p.waitForSelector('[data-mt]');t=await p.textContent('#sheet');
ok(t.includes('30 Nov')||t.includes('Nov 30')||t.includes('30 November'),'asks for the balance on 30 November');
ok(t.includes('6,000.00'),'app balance on 30 Nov is 6,000 (5000+4000-3000): '+t.replace(/\s+/g,' ').slice(0,300));
await p.fill('[data-mt]','5980');t=await p.textContent('#sheet');ok(t.includes('Difference')&&t.includes('20.00'),'typing 5,980 shows a 20.00 difference');
await p.click('[data-act=mt-save]');await p.waitForTimeout(200);t=await p.textContent('#mt-st');ok(t.includes('Difference to check'),'saved with difference: '+t);
await p.click('[data-act=mt-fix]');await p.waitForTimeout(300);t=await p.textContent('#mt-st');ok(t.includes('Matched'),'Record difference makes November Matched: '+t);
ok(await p.evaluate(()=>window.__db.transactions.some(x=>x.is_adjustment&&x.date==='2026-11-30'&&x.amount===20&&x.kind==='expense')),'adjustment of 20 dated 30 Nov');
await p.click('[data-act=close]');await p.E("render()");ok((await p.textContent('#bmcard')).includes('Matched ✓'),'Settings card says Matched ✓');
/* editing a November entry warns first, then history shows it */
const nid=await p.evaluate(()=>window.__db.transactions.find(x=>x.description==='Rent Nov').id);
await p.E("openTx('"+nid+"')");await p.waitForSelector('#f-amount');ok(!!(await p.$('[data-act=tx-hist]')),'edit sheet has a History button');
await p.fill('#f-amount','3100');await p.click('#f-save');await p.waitForTimeout(200);t=await p.textContent('#f-err');ok(t.includes('already matched')&&t.includes('November'),'first Save warns about the matched month: '+t);
ok(await p.evaluate(id=>window.__db.transactions.find(x=>x.id===id).amount,nid)===3000,'nothing saved yet');
await p.click('#f-save');await p.waitForTimeout(300);ok(await p.evaluate(id=>window.__db.transactions.find(x=>x.id===id).amount,nid)===3100,'second Save goes ahead');
await p.E("render()");ok((await p.textContent('#bmcard')).includes('Changed after matching'),'month now shows Changed after matching');
await p.E("openTx('"+nid+"')");await p.waitForSelector('[data-act=tx-hist]');await p.click('[data-act=tx-hist]');await p.waitForSelector('.hx-row');t=await p.textContent('#sheet');
ok(t.includes('Amount')&&t.includes('3,000.00')&&t.includes('3,100.00'),'History shows Amount 3,000.00 → 3,100.00: '+t.replace(/\s+/g,' ').slice(0,200));
ok(t.includes('Created'),'History shows when it was created');
await p.click('[data-act=close]');
/* a December entry does not warn */
const did=await p.evaluate(()=>window.__db.transactions.find(x=>x.description==='Rent Dec').id);await p.E("openTx('"+did+"')");await p.waitForSelector('#f-amount');await p.fill('#f-amount','3600');await p.click('#f-save');await p.waitForTimeout(300);
ok(await p.evaluate(id=>window.__db.transactions.find(x=>x.id===id).amount,did)===3600,'December entry saves at once (not in a matched month)');
/* delete in matched month: special arm text */
await p.E("openTx('"+nid+"')");await p.waitForSelector('[data-act=del-tx]');await p.click('[data-act=del-tx]');ok((await p.textContent('[data-act=del-tx]')).includes('Bank-matched month'),'delete button warns about the matched month');
await p.click('[data-act=del-tx]');await p.waitForTimeout(300);
await p.E("go('settings')");await p.click('[data-act=hist-all]');await p.waitForSelector('.hx-row');t=await p.textContent('#sheet');
ok(t.includes('Deleted')&&t.includes('Rent Nov')&&t.includes('Rent Dec'),'Change history lists the delete and both edits');
ok(await p.E("APP_VERSION")==='2026-12-24.137','version 99');
ok(p.errs.length===0,'no page errors (B) '+p.errs.join(';'));
await b.close();process.exit(fails?1:0)})();
