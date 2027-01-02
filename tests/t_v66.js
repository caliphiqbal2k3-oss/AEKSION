const {chromium}=require('playwright');const {who}=require('./split-help.js');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-03T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
const bal=()=>E("Math.round(totalBase(balances()).sum*100)/100");
const b0=await bal();
await p.evaluate(()=>{const d=window.__db;const uid=d.accounts[0].user_id;const R=(id,amt,m,card,ref)=>({id,user_id:uid,amount:amt,merchant:m,card:card,paid_at:'2026-12-03T09:30:00+04:00',source:'shortcut',ref,status:'new',created_at:'2026-12-03T09:31:00Z'});
 d.captured_payments.push(R('c1',51,'Cafe Nero','Main','r1'),R('c2',20,'Kiosk','Main','r2'),R('c3',51,'Burger Place','Main','r3'))});
await E("capLoad().then(function(){render()})");await p.waitForTimeout(300);
ok((await p.textContent('body')).includes('3 payments to review'),'home banner shows 3 payments to review');
// review list
await p.click('[data-act=cap-open]');await p.waitForSelector('[data-act=cap-accept]');
ok((await p.$$('[data-act=cap-accept]')).length===3,'review list shows 3 payments with Accept/Split/Decline');
// accept c1
await p.click('[data-act=cap-accept][data-id=c1]');await p.waitForSelector('#f-amount');
ok(await p.$eval('#f-amount',e=>e.value)==='51'&&await p.$eval('#f-desc',e=>e.value)==='Cafe Nero','accept opens the entry form with amount and shop filled');
const cat=await p.$('[data-act=pick-cat]');await cat.click();await p.click('#f-save');await p.waitForTimeout(500);
ok(await p.evaluate(()=>window.__db.captured_payments.find(x=>x.id==='c1').status)==='accepted','accepted payment is marked accepted');
ok(Math.abs((await bal())-(b0-51))<0.01,'balance fell by 51 after accepting');
// decline c2
await p.click('[data-act=cap-open]').catch(()=>{});await E("openCap()");await p.waitForSelector('[data-act=cap-decline]');
await p.click('[data-act=cap-decline][data-id=c2]');await p.waitForTimeout(400);
ok(await p.evaluate(()=>window.__db.captured_payments.find(x=>x.id==='c2').status)==='declined','declined payment is marked declined');
ok(Math.abs((await bal())-(b0-51))<0.01,'decline changes no balance');
// split c3: 20 spending, 25.5 loan to Sami, leave 5.5
await E("openCap()");await p.waitForSelector('[data-act=cap-split]');await p.click('[data-act=cap-split][data-id=c3]');await p.waitForSelector('#cs-cat');
const opts=await p.$$eval('#cs-cat option',o=>o.map(x=>x.value).filter(Boolean));await p.selectOption('#cs-cat',opts[0]);
await who(p,[['Sami',25.5]]);await p.waitForTimeout(100);ok((await p.textContent('#cs-r0')).includes('25.50'),'my part is what is left of 51');
await p.click('[data-act=cs-row][data-i="0"]');await p.click('[data-act=cs-kind][data-i="0"][data-v=exact]');await p.fill('#cs-v0','20');await p.click('#cs-save');await p.waitForTimeout(300);
ok(/5\.50 is left/.test(await p.textContent('#cs-err')),'v203: nothing is saved while 5.50 has no place');
ok(await p.evaluate(()=>window.__db.captured_payments.find(x=>x.id==='c3').status)==='new','nothing saved yet');
await p.click('[data-act=cs-kind][data-i="0"][data-v=eq]');await p.click('#cs-save');await p.waitForTimeout(700);
const st=await p.evaluate(()=>({cap:window.__db.captured_payments.find(x=>x.id==='c3').status,loans:window.__db.loans.map(l=>[l.person,l.amount,l.direction]),tx:window.__db.transactions.filter(t=>t.date==='2026-12-03').map(t=>[t.amount,!!t.loan_id,t.description])}));
ok(st.cap==='accepted'&&st.loans.length===1&&st.loans[0][0]==='Sami'&&st.loans[0][1]===25.5&&st.loans[0][2]==='lent','split made a 25.5 loan to Sami and marked the payment done '+JSON.stringify(st));
ok(Math.abs((await bal())-(b0-51-51))<0.01,'balance fell by the whole payment');
ok(await E("personGroups('lent').length")===1,'Sami appears under money lent');
// too much
await p.evaluate(()=>{const d=window.__db;d.captured_payments.push({id:'c4',user_id:d.accounts[0].user_id,amount:10,merchant:'X',card:'',paid_at:'2026-12-03T09:30:00Z',source:'shortcut',ref:'r4',status:'new',created_at:'2026-12-03T09:32:00Z'})});
await E("capLoad()");await E("capSplit('c4')");await p.waitForSelector('#cs-cat');ok(await p.inputValue('#cs-acct')==='','payment with no card info asks for the account');await p.selectOption('#cs-acct',{index:1});await who(p,[['Sami',11]]);await p.click('#cs-save');await p.waitForTimeout(200);
ok(/1\.00 too much/.test(await p.textContent('#cs-err')),'amounts above the payment are refused');
await E("closeSheet()");
// import parsing and dedupe
const pr=await E("(function(){var o=capParse('2026-12-03T09:00:00+04:00|12.50|Shop A|Visa\\nnonsense\\n2026-12-03T09:00:00+04:00|0|Zero|Visa');return {n:o.rows.length,bad:o.bad,amt:o.rows[0]&&o.rows[0].amount}})()");
ok(pr.n===3&&pr.bad===0&&pr.amt===12.5,'file lines are read, unreadable lines kept as Amount missing (v110) '+JSON.stringify(pr));
await E("sb.from('captured_payments').upsert(capParse('2026-12-03T09:00:00+04:00|12.50|Shop A|Visa').rows,{onConflict:'user_id,ref',ignoreDuplicates:true}).select().then(function(){return capLoad()})");
await E("sb.from('captured_payments').upsert(capParse('2026-12-03T09:00:00+04:00|12.50|Shop A|Visa').rows,{onConflict:'user_id,ref',ignoreDuplicates:true}).select()");
ok(await p.evaluate(()=>window.__db.captured_payments.filter(x=>x.merchant==='Shop A').length)===1,'the same line imported twice is only added once');
// setup sheet and code
await E("openCapSetup()");await p.waitForSelector('code');
const code=await p.textContent('code');ok(/^[0-9a-f]{48}$/.test(code)&&await p.evaluate(c=>window.__db.capture_codes[0].code===c,code),'secret code is made and saved');
await p.click('[data-act=cap-newcode]');await p.waitForTimeout(400);const code2=await p.textContent('code');ok(code2!==code,'New code makes a different code');
await E("closeSheet()");
// offline entries
await p.evaluate(()=>{window.__netdown=true});const n0=await p.evaluate(()=>window.__db.transactions.length);
await E("openTx()");await p.waitForSelector('#f-amount');await p.fill('#f-amount','7.5');const c1=await p.$('[data-act=pick-cat]');await c1.click();await p.click('#f-save');await p.waitForTimeout(700);
ok(await E("S.oqN")===1,'entry with no internet is kept on the phone (1 waiting)');
ok(await p.evaluate(n=>window.__db.transactions.length===n,n0),'nothing reached the database while offline');
ok((await p.evaluate(()=>document.body.innerText)).includes('waiting to upload'),'banner says an entry is waiting to upload');
await E("S.tx=S.tx.filter(function(t){return String(t.id).indexOf('tmp-q-')!==0})");await E("oqApply()");ok(await E("S.tx.filter(function(t){return String(t.id).indexOf('tmp-q-')===0}).length")===1,'after a restart the waiting entry comes back from the phone');
ok(await E("S.tx.some(function(t){return String(t.id).indexOf('tmp-q-')===0&&t.amount===7.5})"),'the entry already counts in the app');
await p.evaluate(()=>{window.__netdown=false});await E("oqFlush()");await p.waitForTimeout(800);
ok(await p.evaluate(n=>window.__db.transactions.length===n+1,n0),'it uploads when the internet is back');
const nq=await E("S.oqN");const bt=(await p.evaluate(()=>document.body.innerText)).includes('waiting to upload');ok(nq===0&&!bt,'nothing is waiting afterwards');
ok(await E("S.tx.filter(function(t){return t.amount===7.5}).length")===1,'it is not doubled');
ok(p.errs.length===0,'no page errors '+p.errs.join(';'));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
