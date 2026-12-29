// v117: money in, moves between own accounts, other bank texts in To review
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;window.__cardsOn=true;'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','SIB');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
await E(`(async function(){await insertRows('accounts',[{name:'ADIB',kind:'bank',currency:'AED',opening_balance:500,sort:1,card_last4:'789'},{name:'e& money',kind:'wallet',currency:'AED',opening_balance:50,sort:2,card_last4:'4321'}]);
  var s=S.accounts[0];await updateRow('accounts',s.id,{card_last4:'1234, 5678'});await loadAll();render()})()`);await p.waitForTimeout(300);
ok(await E("capMatch({card:'SIB 5678'})===S.accounts[0].id&&capMatch({card:'SIB 1234'})===S.accounts[0].id"),'an account with two endings matches both');
const now=Date.now(),iso=m=>new Date(now-m*6e4).toISOString();
await p.evaluate(([a,b2,c,d,e,f])=>{const D=window.__db,u=D.accounts[0].user_id,mk=(id,o)=>Object.assign({id:id,user_id:u,status:'new',source:'sms',created_at:new Date().toISOString(),ref:id},o);
  D.captured_payments.push(mk('sal',{amount:1500,merchant:'Salary',card:'SIB 5678',paid_at:a,direction:'in',hint:'salary'}),
    mk('rem',{amount:1495,merchant:'Outward remit',card:'SIB 5678',paid_at:b2,direction:'out',hint:'remit'}),
    mk('cre',{amount:1495,merchant:'Money in',card:'ADIB 789',paid_at:c,direction:'in',hint:'credit'}),
    mk('fee',{amount:26.25,merchant:'Minimum balance fee',card:'ADIB',paid_at:d,direction:'out',hint:'fee'}),
    mk('crd',{amount:4,merchant:'SAMPLE OLIVE CAFE',card:'e& money 4321',paid_at:e,direction:'out',hint:'card'}),
    mk('dep',{amount:110,merchant:'Deposit into e& money',card:'e& money',paid_at:f,direction:'in',hint:'deposit'}))},[iso(600),iso(500),iso(30),iso(20),iso(10),iso(5)]);
await E("capLoad().then(function(){S.capInOk=true;openCap()})");await p.waitForTimeout(400);
let t=await p.textContent('#sheet');
ok(t.includes('To review')&&t.includes('SIB → ADIB'),'outward remit from SIB and credit into ADIB are joined into one Move');
ok(t.includes('Money in')&&t.includes('Salary')&&t.includes('Money out')&&t.includes('Minimum balance fee')&&t.includes('SAMPLE OLIVE CAFE'),'money in, money out and card payment all listed');
ok(await p.getAttribute('[data-act=cap-kind][data-id=sal][data-v=income]','aria-pressed')==='true','salary starts as Income');
ok(await p.getAttribute('[data-act=cap-kind][data-id=fee][data-v=fee]','aria-pressed')==='true','bank fee starts as Fee');
ok(await p.getAttribute('[data-act=cap-kind][data-id=dep][data-v=own]','aria-pressed')==='true','e& deposit starts as From own account');
/* salary → income on SIB */
await p.click('[data-act=cap-go][data-id=sal]');await p.waitForSelector('#f-acct');
ok(await E("S.form.kind")==='income'&&await p.inputValue('#f-acct')===await E("S.accounts[0].id"),'salary opens as income into SIB');
await p.click('#f-save');await p.waitForTimeout(500);
ok(await p.evaluate(()=>window.__db.captured_payments.find(x=>x.id==='sal').status)==='accepted','salary marked done after saving');
ok(await E("liveTx().some(function(t){return t.kind==='income'&&+t.amount===1500&&t.account_id===S.accounts[0].id})"),'income of 1,500 recorded on SIB');
/* the move */
await E("openCap()");await p.waitForTimeout(300);await p.click('[data-act=cap-move]');await p.waitForSelector('#f-to');
ok(await E("S.form.kind")==='transfer'&&await p.inputValue('#f-acct')===await E("S.accounts[0].id")&&await p.inputValue('#f-to')===await E("S.accounts[1].id"),'move opens as a transfer SIB → ADIB');
await p.click('#f-save');await p.waitForTimeout(600);
const st=await p.evaluate(()=>['rem','cre'].map(i=>window.__db.captured_payments.find(x=>x.id===i).status));
ok(st[0]==='accepted'&&st[1]==='accepted','both texts of the move are marked done '+st);
ok(await E("liveTx().filter(function(t){return t.kind==='transfer'&&+t.amount===1495}).length")===1,'one transfer of 1,495 recorded');
/* the late half of a move already recorded */
await p.evaluate(iso=>{const D=window.__db;D.captured_payments.push({id:'late',user_id:D.accounts[0].user_id,status:'new',source:'sms',ref:'late',created_at:iso,amount:1495,merchant:'Money in',card:'ADIB 789',paid_at:iso,direction:'in',hint:'credit'})},new Date().toISOString());
await E("capLoad().then(function(){S.capInOk=true;openCap()})");await p.waitForTimeout(400);
ok((await p.textContent('#sheet')).includes('other half of a move you already recorded'),'a late text of a recorded move is pointed out');
await p.click('[data-act=cap-decline][data-id=late]');await p.waitForTimeout(400);
ok(await p.evaluate(()=>window.__db.captured_payments.find(x=>x.id==='late').status)==='declined','Already recorded declines it');
/* Not a move */
await p.evaluate(()=>{const D=window.__db,u=D.accounts[0].user_id,n=new Date().toISOString();D.captured_payments.push({id:'o2',user_id:u,status:'new',source:'sms',ref:'o2',created_at:n,amount:77,merchant:'Funds transfer',card:'SIB 5678',paid_at:n,direction:'out',hint:'transfer'},{id:'i2',user_id:u,status:'new',source:'sms',ref:'i2',created_at:n,amount:77,merchant:'Money in',card:'ADIB 789',paid_at:n,direction:'in',hint:'credit'})});
await E("capLoad().then(function(){S.capInOk=true;openCap()})");await p.waitForTimeout(400);
await p.click('[data-act=cap-nomove][data-key="o2|i2"]');await p.waitForTimeout(300);
ok(await p.$('[data-act=cap-go][data-id=o2]')&&await p.$('[data-act=cap-go][data-id=i2]'),'Not a move splits it into money out and money in');
/* borrowing */
await p.click('[data-act=cap-kind][data-id=i2][data-v=borrow]');await p.click('[data-act=cap-go][data-id=i2]');await p.waitForSelector('#l-person');
ok(await p.getAttribute('[data-act=l-dir][data-v=borrowed]','aria-pressed')==='true'&&await p.inputValue('#l-amt')==='77'&&await p.inputValue('#l-acct')===await E("S.accounts[1].id"),'borrowing opens the loan form, borrowed, 77, into ADIB');
await p.fill('#l-person','Ali');await p.click('[data-act=loan-save]');await p.waitForTimeout(600);
ok(await p.evaluate(()=>window.__db.captured_payments.find(x=>x.id==='i2').status)==='accepted'&&await p.evaluate(()=>window.__db.loans.some(l=>l.person==='Ali'&&+l.amount===77&&l.direction==='borrowed')),'loan from Ali saved and the text marked done');
/* paid back → choose the person */
await E("openCap()");await p.waitForTimeout(300);await p.click('[data-act=cap-kind][data-id=o2][data-v=payback]');await p.click('[data-act=cap-go][data-id=o2]');await p.waitForTimeout(300);
ok((await p.textContent('#sheet')).includes('Who did you pay back?')&&(await p.textContent('#sheet')).includes('Ali'),'Paid back asks who, and lists Ali');
await p.click('[data-act=cap-person]');await p.waitForSelector('#pp-amt');ok(await p.inputValue('#pp-amt')==='77','payment to Ali is filled with 77');
await p.click('[data-act=pp-save]');await p.waitForTimeout(600);
ok(await p.evaluate(()=>window.__db.captured_payments.find(x=>x.id==='o2').status)==='accepted','paying Ali back marks the text done');
/* cancelling does not mark anything */
await E("openCap()");await p.waitForTimeout(300);await p.click('[data-act=cap-kind][data-id=dep][data-v=borrow]');await p.click('[data-act=cap-go][data-id=dep]');await p.waitForSelector('#l-person');await E("closeSheet()");
await E("openTx()");await p.waitForTimeout(100);await E("closeSheet()");
ok(await p.evaluate(()=>window.__db.captured_payments.find(x=>x.id==='dep').status)==='new','cancelling leaves the text waiting');
ok(errs.length===0,'no page errors '+errs.join('|'));await b.close();if(fails){console.log('FAIL t_v117.js');process.exit(1)}console.log('ALL OK')})();
