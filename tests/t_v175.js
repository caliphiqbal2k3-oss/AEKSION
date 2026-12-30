// v175: spending from a PKR account counts in AED in UAE mode and in PKR in Pakistan mode, with the rate of the transfer; every form and every screen that counts spending
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' -> '+JSON.stringify(x)));if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,colorScheme:LOOK==='white'?'light':'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-30T12:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
await p.addInitScript({content:'window.__testHooks={dirham:'+!!SHOT+'};window.__capOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','ADIB');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c),T=()=>p.evaluate(()=>document.getElementById('sheet').innerText),A=()=>p.evaluate(()=>document.getElementById('app').innerText),W=ms=>p.waitForTimeout(ms||400);
const shot=async(n,sel)=>{if(!SHOT)return;await p.clock.runFor(4000);await W(300);if(sel)await p.evaluate(s=>{const e=document.querySelector(s);if(e)e.scrollIntoView({block:'center'})},sel);await W(150);await p.screenshot({path:SHOT+'/'+LOOK+'-'+n+'.png'})},click=async s=>{await p.click(s);await W(250)};
const mk=async(name,cur,open,kind)=>{await E('openAccount(null)');await W(150);await p.fill('#a-name',name);await p.selectOption('#a-cur',cur);await p.fill('#a-open',String(open));if(kind)await p.selectOption('#a-kind',kind);await click('[data-act=save-acc]');await W(300);return E(`S.accounts.find(a=>a.name==='${name}').id`)};
const ub=await mk('UBL','PKR',0),sp=await mk('SadaPay','PKR',0),cash=await mk('Cash PKR','PKR',9000,'cash'),us=await mk('Dollar card','USD',100),ad=await E("S.accounts.find(a=>a.name==='ADIB').id");
await E('(async function(){S.pkOk=true;var m=Object.assign({},allowMap());m["2026-12"]=1000;m["PKR:2026-12"]=20000;await saveSettings({allowance:m});render()})()');await W();
const st=()=>E('({ae:(function(){return locPk()?null:monthStats("2026-12").spent})(),pk:sepSpent("PKR",function(t){return txMonth(t)==="2026-12"}),b:balances(),free:freeMoney()})'),last=()=>E('JSON.parse(JSON.stringify(S.tx[S.tx.length-1]))');
const cat=await E("S.cats.find(c=>/subscr/i.test(c.name)&&!c.parent_id)?S.cats.find(c=>/subscr/i.test(c.name)&&!c.parent_id).id:S.cats.find(c=>c.kind==='expense'&&!c.parent_id&&c.name!=='Other').id"),cn=await E(`C('${cat}').name`);
const pick=async()=>{await click(`#sheet [data-act=pick-cat][data-id="${cat}"]`)};
// no transfer yet: the rate has to be typed, nothing is guessed
await E('openTx(null)');await p.fill('#f-amount','500');await p.selectOption('#f-acct',ub);await W();ok(await p.isVisible('#f-cr')&&await p.inputValue('#f-cr')===''&&/No transfer from an AED account/.test(await T()),'no transfer yet: asks for the rate');
await pick();await click('#f-save');ok(/Type the rate, or choose PKR/.test(await p.textContent('#f-err')),'cannot save without a rate');
await click('[data-act=cnt-set][data-v=own]');ok(!(await p.$('#f-cr')),'PKR chosen: no rate box');await E('closeSheet()');
// the transfer: rate and amount fill each other
await E('openTx(null)');await click('[data-act=form-kind][data-v=transfer]');await p.selectOption('#f-acct',ad);await W();await p.selectOption('#f-to',ub);await W();await p.fill('#f-amount','82');
await p.fill('#f-trate','75.61');ok(await p.inputValue('#f-toamt')==='6200.02','rate fills the amount received',await p.inputValue('#f-toamt'));
await p.fill('#f-toamt','6200');ok(await p.inputValue('#f-trate')==='75.61','amount received fills the rate',await p.inputValue('#f-trate'));
await p.fill('#f-trate','75');await p.fill('#f-amount','100');ok(await p.inputValue('#f-toamt')==='7500','new amount keeps the typed rate',await p.inputValue('#f-toamt'));
await p.fill('#f-amount','82');await p.fill('#f-toamt','6200');await shot('1-transfer');await click('#f-save');await W();
let s=await st();ok(s.ae===0&&s.b[ad]===4918&&s.b[ub]===6200,'transfer: both balances right, not spending',s);const free0=s.free;
// spend in the UAE
const spend=async(amt,acct,o={})=>{await E('openTx(null)');await p.fill('#f-amount',String(amt));await p.selectOption('#f-acct',acct);await W(200);if(o.date){await p.fill('#f-date',o.date);await W(200)}if(o.rate)await p.fill('#f-cr',o.rate);if(o.cnt)await click(`[data-act=cnt-set][data-v=${o.cnt}]`);await pick();await p.fill('#f-desc',o.desc||'Netflix');if(o.shot)await shot(o.shot,'#cntb');if(o.look)return;await click('#f-save');await W(500);return last()};
await spend(3100,ub,{look:1,shot:'2-expense'});ok(await p.inputValue('#f-cr')==='75.61'&&/41\.00/.test(await p.textContent('#f-cbase'))&&/transfer on/.test(await T()),'form: rate of the transfer, AED 41.00',await T());
await p.fill('#f-amount','6200');ok(/82\.00/.test(await p.textContent('#f-cbase')),'live while typing: all of it is exactly 82');await p.fill('#f-amount','3100');await click('#f-save');await W(500);
let t=await last();s=await st();ok(+t.amount===3100&&+t.to_amount===41&&s.ae===41&&s.pk===0,'AED allowance down 41, PKR allowance untouched',{t,s});ok(s.b[ub]===3100&&s.b[ad]===4918&&s.free===free0,'UBL down 3,100, AED cash not taken twice',s);
await E('go("home")');await W();let a=await A();ok(/959/.test(a),'Home allowance shows 959 left',a.slice(0,300));await shot('3-home');
await E('go("activity")');await W();ok(/counts as AED\s?41\.00/.test(await A()),'Activity row shows both');await shot('4-activity');
// UBL to SadaPay is not spending and keeps the rate
await E('openTx(null)');await click('[data-act=form-kind][data-v=transfer]');await p.selectOption('#f-acct',ub);await W();await p.selectOption('#f-to',sp);await W();ok(!(await p.$('#f-trate')),'no rate box between two PKR accounts');await p.fill('#f-amount','2000');await click('#f-save');await W();
s=await st();ok(s.ae===41&&s.b[sp]===2000&&s.b[ub]===1100,'moved to SadaPay, not spending',s);
t=await spend(1000,sp,{desc:'iCloud'});ok(Math.abs(t.to_amount-13.23)<0.005,'SadaPay uses the same rate',t);
t=await spend(500,sp,{rate:'70',desc:'Own rate'});ok(+t.to_amount===7.14,'his own rate',t);
t=await spend(200,cash,{cnt:'own',desc:'Chai'});s=await st();ok(t.to_amount==null&&+t.rate===0&&s.pk===200,'PKR chosen on the form',{t,s});
const ae1=s.ae;ok(Math.abs(ae1-61.37)<0.005,'total 41 + 13.23 + 7.14',ae1);
// every screen gives the same number
const same=await E('(function(){var m="2026-12",g=gsYearFiles().filter(f=>/2026/.test(f.name))[0];return {st:stData(m).spent,rp:rpStats(m,"month").spent,pace:goingNums(m,31).spent,cats:catItems(top("'+cat+'").id,m+"-01",m+"-31").length,bud:spentIn("'+cat+'",m),gs:g.tabs.find(x=>x.name==="Dec").cards[0][1],pkTab:g.tabs.find(x=>x.name==="Pakistan PKR").cards[0][1],day:daySpent(today()),usual:fcUsual()}})()');
ok([same.st,same.rp,same.pace,same.bud,same.gs,same.day].every(v=>Math.abs(v-ae1)<0.005)&&same.pkTab===200,'statement, reports, pace, budget, sheet, today all agree',same);
const tx=await E('stText("2026-12")');ok(/Netflix  41\.00 \(PKR 3,100\.00\)/.test(tx),'shared statement text',tx);
await E("S.sm='2026-12';go('statement')");await W();await E(`S.sopen['2026-12${cat}']=true;render()`);await W();a=await A();ok(/In PKR \(kept separate\)/.test(a)&&/Chai/.test(a),'statement: only Chai is kept separate');await shot('5-statement');
await E("go('reports')");await W();ok(/61\.37/.test(await A())||/61/.test(await A()),'reports page opens');await shot('6-reports');
// Pakistan mode: PKR as before, old entries stay where they counted
await E("locSet('pk')");await W();const pk=await E('({sp:monthStats("2026-12").spent,c:alCur()})');ok(pk.sp===200&&pk.c==='PKR','switching modes moves nothing',pk);
await E('openTx(null)');await p.fill('#f-amount','800');await p.selectOption('#f-acct',cash);await W();ok(await p.getAttribute('[data-act=cnt-set][data-v=own]','aria-pressed')==='true','Pakistan mode starts on PKR');await pick();await p.fill('#f-desc','Rickshaw');await shot('7-pakistan','#cntb');await click('#f-save');await W(500);t=await last();
ok(t.to_amount==null&&await E('monthStats("2026-12").spent')===1000,'comes off the PKR allowance');
await E("S.sm='2026-12';go('statement')");await W();a=await A();ok(/In AED \(kept separate\)/.test(a)&&/61\.37|Spent AED\s?61/.test(a),'AED ones shown apart in Pakistan mode');
await E("locSet('ae')");await W();ok(Math.abs(await E('monthStats("2026-12").spent')-ae1)<0.005,'back in the UAE: same as before');
// edit: keeps where it counted and its rate; can be changed
const nid=await E("S.tx.find(t=>t.description==='Netflix').id"),cid=await E("S.tx.find(t=>t.description==='Chai').id");
await E("locSet('pk')");await W();await E(`openTx('${nid}')`);ok(await p.getAttribute('[data-act=cnt-set][data-v=aed]','aria-pressed')==='true'&&await p.inputValue('#f-cr')==='75.61','edit in Pakistan mode still AED');await click('#f-save');await W();ok(+(await E(`S.tx.find(t=>t.id==='${nid}').to_amount`))===41,'saving unchanged keeps 41');
await E("locSet('ae')");await W();await E(`openTx('${cid}')`);ok(await p.getAttribute('[data-act=cnt-set][data-v=own]','aria-pressed')==='true','old PKR entry stays PKR in the UAE');await click('#f-save');await W();ok(await E(`S.tx.find(t=>t.id==='${cid}').to_amount`)==null,'saving it moves nothing');
await E(`openTx('${cid}')`);await click('[data-act=cnt-set][data-v=aed]');await click('#f-save');await W();ok(+(await E(`S.tx.find(t=>t.id==='${cid}').to_amount`))===2.65,'changed to AED by hand');await E(`openTx('${cid}')`);await click('[data-act=cnt-set][data-v=own]');await click('#f-save');await W();ok(await E(`S.tx.find(t=>t.id==='${cid}').to_amount`)==null,'and back');
// changing the account to an AED one drops it
await E(`openTx('${cid}')`);await p.selectOption('#f-acct',ad);await W();ok(!(await p.isVisible('#cntb')),'AED account: no choice shown');await E('closeSheet()');
// second transfer: dates decide the rate
await E(`(async function(){var r=await insertRows('transactions',[{kind:'transfer',account_id:'${ad}',to_account_id:'${ub}',amount:100,rate:1,to_amount:8000,date:'2026-12-20',description:'older'}]);S.tx=S.tx.concat(r)})()`);
await E('openTx(null)');await p.selectOption('#f-acct',ub);await W();ok(await p.inputValue('#f-cr')==='75.61','newest transfer today');await p.fill('#f-date','2026-12-22');await p.dispatchEvent('#f-date','change');await W();ok(await p.inputValue('#f-cr')==='80','an older day uses the transfer before it',await p.inputValue('#f-cr'));await E('closeSheet()');
// refund goes back where the expense counted
await E('openTx(null)');await click('[data-act=form-kind][data-v=income]');await click('[data-act=form-refund][data-v=true]');await p.selectOption('#f-acct',ub);await W();await p.fill('#f-amount','3100');await pick();ok(/goes back to/.test(await T()),'refund wording');const b4=(await st()).ae;await click('#f-save');await W(500);ok(Math.abs((await st()).ae-(b4-41))<0.005,'refund puts 41 back in AED');
await E('openTx(null)');await click('[data-act=form-kind][data-v=income]');await p.selectOption('#f-acct',ub);await W();ok(!(await p.isVisible('#cntb'))&&/kept separate/.test(await T()),'normal PKR income stays PKR');await E('closeSheet()');
// several entries at once
await E('openTx(null)');await p.fill('#f-amount','1000');await p.selectOption('#f-acct',ub);await W();await pick();await p.fill('#f-desc','A');await click('[data-act=mx-add]');await p.fill('#f-xa0','2100');await p.selectOption('#f-xc0',cat);await p.fill('#f-xd0','B');ok(/41\.0/.test(await p.textContent('#f-cbase')),'total of both',await p.textContent('#f-cbase'));await click('#f-save');await W(600);const mx=await E("S.tx.filter(t=>['A','B'].includes(t.description)).map(t=>+t.to_amount)");ok(mx.join()==='13.23,27.77','each its own AED value',mx);
// To review: accept and split
const cap=(id,amt,o={})=>E(`(function(){var r=Object.assign({id:'${id}',user_id:'user-1',amount:${amt},currency:'PKR',merchant:'Shop',card:'',paid_at:new Date().toISOString(),source:'sms',ref:'${id}',status:'new',direction:'out',hint:'card'},${JSON.stringify(o)});window.__db.captured_payments.push(r);S.capOk=true;S.capInOk=true;S.cap=[Object.assign({},r)]})()`);
await cap('c1',620);await E("capGo('c1')");await W();await p.selectOption('#f-acct',ub);await W();ok(/8\.20/.test(await p.textContent('#f-cbase')),'review: UBL text counts as AED 8.20');await pick();await click('#f-save');await W(600);ok(+(await last()).to_amount===8.2,'accepted');
await cap('c2',4000);await E("capSplit('c2')");await W();await p.selectOption('#cs-acct',ub);await W();await p.fill('#cs-spend','1550');await p.selectOption('#cs-cat',cat);await p.fill('#cs-p0','Adeel');await p.fill('#cs-a0','2450');ok(/20\.50/.test(await p.textContent('#f-cbase')),'split: only my part counts',await p.textContent('#cntb'));await shot('8-split','#cntb');const b5=(await st()).ae;await click('[data-act=cs-save]');await W(900);
ok(Math.abs((await st()).ae-b5-20.5)<0.005,'split saved in AED');ok(await E("S.loans.some(l=>l.person==='Adeel'&&+l.amount===2450&&l.currency==='PKR')&&S.tx.filter(t=>t.is_adjustment&&t.loan_id).every(t=>t.to_amount==null)"),'the friend’s part stays a PKR loan');await E('closeSheet()');
// the UBL text of money arriving, as a move from an AED account
await cap('c3',7600,{direction:'in',hint:'received',merchant:'Money in'});await E("capMatch=function(){return '"+ub+"'};S.capKind={c3:'own'};capGo('c3')");await W();await p.selectOption('#f-acct',ad);await W();ok(await p.inputValue('#f-to')===ub&&await p.inputValue('#f-amount')===''&&await p.inputValue('#f-toamt')==='7600','money in: UBL stays chosen, 7,600 is the PKR side',[await p.inputValue('#f-to'),await p.inputValue('#f-amount'),await p.inputValue('#f-toamt')]);
await p.fill('#f-amount','100');ok(await p.inputValue('#f-trate')==='76','and the rate shows');await E('closeSheet();S.cap=[]');
// paid on my behalf
await E("openPfm('Adeel','PKR')");await W();await p.fill('#pf-amt','620');await p.selectOption('#pf-cat',cat);await p.fill('#pf-note','Lunch');ok(await p.isVisible('#f-cbase')&&/8\.20/.test(await p.textContent('#f-cbase')),'paid on my behalf: shows AED',await T());const s6=await st();await click('[data-act=pfm-save]');await W(900);const s7=await st();ok(Math.abs(s7.ae-s6.ae-8.2)<0.005&&JSON.stringify(s7.b)===JSON.stringify(s6.b),'counts in AED, no balance changes');
// pasted statement
await E('openStatement()');await p.selectOption('#stm-acc',ub);await p.fill('#stm-text','29/12/2026 SPOTIFY 310.00\n21/12/2026 HOSTING 800.00\n29/12/2026 GIFT +500');await click('[data-act=stm-read]');ok(await p.isVisible('#cntb'),'paste: choice shown');await click('[data-act=stm-go]');await W(700);const pr=await E("['SPOTIFY','HOSTING','GIFT'].map(d=>{var t=S.tx.find(x=>x.description===d);return t&&t.to_amount})");ok(+pr[0]===3.88&&+pr[1]===10&&pr[2]==null,'each line at the rate of its day, income stays PKR',pr);
// repeating item
await E(`(async function(){var r=await insertRows('recurring',[{kind:'expense',account_id:'${sp}',category_id:'${cat}',amount:620,description:'Rep',frequency:'monthly',next_date:today(),auto_post:true,active:true,remind_days_before:0}]);S.recs=S.recs.concat(r);S.recsOk=true;await processRecurring()})()`);await W(700);t=await E("S.tx.find(t=>t.description==='Rep')");ok(t&&+t.to_amount===8.2,'repeating item counts in AED',t);
// dollars work the same, asked the way people know them
await spend(10,us,{look:1,desc:'Domain'});ok(/1 USD = how many AED/.test(await T()),'USD asked as 1 USD');await p.fill('#f-cr','3.6725');ok(/36\.7/.test(await p.textContent('#f-cbase')),'USD 10 = 36.73');await E('closeSheet()');
// tags, history of changes, reload, backup, offline
const tg=await E(`(function(){var x=[{kind:'expense',account_id:'${ub}',amount:3100,to_amount:41},{kind:'expense',account_id:'${ub}',amount:50,to_amount:null}];return tagAmt(x)})()`);ok(/AED\s?41/.test(tg)&&/PKR\s?50/.test(tg),'tag totals',tg);
const hd=await E(`hxDiff({kind:'expense',amount:3100,to_amount:null,rate:0},{kind:'expense',amount:3100,to_amount:41,rate:0.0132})`);ok(hd.length===1&&/Counts in AED as/.test(hd[0]),'change history wording',hd);
const before=await st();await E('(async function(){await loadAll();S.pkOk=true;render()})()');await W();ok(JSON.stringify(await st())===JSON.stringify(before),'same after a reload');
await E(`(function(){S.tx.push({id:'old1',kind:'expense',account_id:'${ub}',amount:700,rate:0.02,amount_base:0,to_amount:null,date:today(),description:'old',category_id:null,created_at:'2026-12-20'})})()`);ok(Math.abs((await st()).ae-before.ae)<0.005,'an old entry with a leftover rate still counts in PKR');await E("S.tx=S.tx.filter(t=>t.id!=='old1')");
await E('S.offline=false;openTx(null)');await p.fill('#f-amount','620');await p.selectOption('#f-acct',ub);await W();await pick();await p.fill('#f-desc','Offline one');await p.context().setOffline(true);await click('#f-save');await W(700);t=await E("S.tx.find(t=>t.description==='Offline one')");ok(t&&+t.to_amount===8.2,'saved offline in AED',t);await p.context().setOffline(false);await W(1500);await p.clock.runFor(2000);await W(500);t=await E("S.tx.filter(t=>t.description==='Offline one')");ok(t.length===1&&+t[0].to_amount===8.2,'uploaded once',t);
// cash rupees in UAE mode still ask "Are you in Pakistan?"
await spend(300,cash,{desc:'Tea'});await E("go('home')");await W();ok(/Are you in Pakistan/.test(await A()),'paper rupees still ask');
await E("go('plan');S.ptab='budgets';render()");await W();ok(/Spent in PKR/.test(await A()),'budgets page');await E("go('settings')");await W();await shot('9-settings','#loccard');
const ov=await p.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);ok(!ov,'nothing wider than the phone');
ok(errs.length===0,'no page errors',errs);console.log(fails?fails+' failed':'all ok');await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('FAIL crashed '+e.message.slice(0,600));process.exit(1)});
