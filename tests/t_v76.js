const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true},colorScheme:'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-02T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db;d.loans=d.loans||[];d.loan_payments=d.loan_payments||[];
 const L=(id,person,dir,amount,date)=>({id,user_id:'user-1',person,direction:dir,amount,date,due_date:null,note:null,created_at:date+'T10:00:00Z'});
 d.loans.push(L('l1','Awais Ahmad','lent',1000,'2026-11-01'),L('l2','Awais Ahmad','lent',472,'2026-11-10'),L('l3','Sami','lent',15,'2026-11-20'));});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
const E=(c)=>p.evaluate(s=>window.__testHooks.ev(s),c);
const snap='({cash:totalBase(balances()).sum,free:freeMoney(),spent:S.tx.filter(t=>t.kind==="expense"&&!t.is_adjustment&&!t.deleted_at&&t.date.startsWith("2026-12")).reduce((s,t)=>s+(+t.amount),0),owed:loanTotals().owed,owe:loanTotals().owe})';
const b0=await E(snap);ok(b0.owed===1487&&b0.owe===0,'start: owed 1,487 ('+b0.owed+')');
const food=await E('S.cats.find(c=>c.kind==="expense"&&!c.archived).id');
const fill=async(name,amt,note)=>{await E('openPfm('+JSON.stringify(name)+')');await p.waitForTimeout(200);if(!name)await p.fill('#pf-person','Zed');await p.fill('#pf-amt',String(amt));await p.selectOption('#pf-cat',food);await p.fill('#pf-note',note);await p.waitForTimeout(100)};
// A: less than owed
await fill('Awais Ahmad',20,'lunch');
ok(/takes AED 20|takes .*20.* off/.test(await p.evaluate(()=>document.getElementById('pf-prev').textContent)),'preview A explains');
await p.click('[data-act=pfm-save]');await p.waitForTimeout(700);
let a=await E(snap);
ok(a.cash===b0.cash,'A: cash unchanged ('+a.cash+')');ok(a.spent===b0.spent+20,'A: spending up by 20');ok(a.owed===1467,'A: owed to you 1,467 ('+a.owed+')');
const pay=await E('S.lpay.filter(x=>x.loan_id==="l1")');ok(pay.length===1&&+pay[0].amount===20,'A: payment of 20 on oldest loan');
ok(await E('payNote(S.lpay[0])')==='Paid on my behalf: lunch','A: payment note kept');
const sd=await E('(function(){var d=stmtData(personKey("Awais Ahmad"),"lent","all","");return {n:d.ded.length,a:d.ded[0]&&d.ded[0].amount,note:d.ded[0]&&d.ded[0].note,left:d.left,r0:d.rows[0].left,r0p:d.rows[0].paid,rows:d.rows.length,recv:d.recv}})()');
ok(sd.n===1&&sd.a===20&&sd.note==='Paid on my behalf: lunch','statement: one separate deduction line');ok(sd.left===1452&&sd.r0===1000&&sd.r0p===0&&sd.recv===1472,'statement: loans untouched, total 1,452 ('+sd.left+')');
const so=await E('(function(){var d=stmtData(personKey("Awais Ahmad"),"lent","owed","");return {n:d.ded.length,left:d.left,rows:d.rows.length}})()');ok(so.n===1&&so.left===1452&&so.rows===2,'statement "still owed" mode also totals 1,452');
const sdd=await E('(function(){var d=stmtData(personKey("Awais Ahmad"),"lent","date","2026-11-15");return {n:d.ded.length,left:d.left}})()');ok(sdd.left===980,'statement "from a date" mode loans from that date, total 980 ('+sdd.left+')');
// B: more than owed
await fill('Sami',20,'coffee');await p.click('[data-act=pfm-save]');await p.waitForTimeout(700);
let bb=await E(snap);ok(bb.cash===a.cash,'B: cash unchanged');ok(bb.spent===a.spent+20,'B: spending up by 20');ok(bb.owed===1452,'B: owed to you 1,452 ('+bb.owed+')');ok(bb.owe===5,'B: you owe Sami 5 ('+bb.owe+')');
ok(await E('S.loans.some(l=>l.person==="Sami"&&l.direction==="borrowed"&&+l.amount===5&&/Paid on my behalf: coffee/.test(l.note))'),'B: new borrowed loan with note');
// C: nobody owes
await fill('',30,'taxi');await p.click('[data-act=pfm-save]');await p.waitForTimeout(700);
let c=await E(snap);ok(c.cash===bb.cash,'C: cash unchanged');ok(c.spent===bb.spent+30,'C: spending up by 30');ok(c.owe===35,'C: you owe 35 ('+c.owe+')');
// loan form shortcut
await E('openLoanForm(null)');await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.getElementById('l-pfm').hidden),'shortcut hidden for "I lent"');
await p.click('[data-act=l-dir][data-v=borrowed]');await p.waitForTimeout(150);
ok(!(await p.evaluate(()=>document.getElementById('l-pfm').hidden)),'shortcut shows for "I borrowed"');
// repay later: cash goes out, not spending
await E('closeSheet()');
const pr=await E('(function(){var l=S.loans.find(x=>x.person==="Zed");return l.id})()');
await E('(function(){S.form={loanId:"'+pr+'"};openLoanPay()})()');await p.waitForTimeout(200);await p.click('[data-act=pay-save]');await p.waitForTimeout(700);
let d=await E(snap);ok(d.cash===c.cash-30,'repay: cash down by 30 ('+d.cash+')');ok(d.spent===c.spent,'repay: not counted as spending again');
// statement shows note
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
console.log(fails?'FAILED':'ALL PASS');await b.close();process.exit(fails?1:0)})();
