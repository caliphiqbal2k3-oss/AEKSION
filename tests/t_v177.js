// v177: oldest rupees first. Each transfer from AED is a parcel with its own rate; spending in AED uses the oldest parcel first
const {chromium}=require('playwright');const {who}=require('./split-help.js');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' -> '+JSON.stringify(x)));if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b0=await chromium.launch();const p=await (await b0.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,colorScheme:LOOK==='white'?'light':'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2027-01-02T12:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
await p.addInitScript({content:'window.__testHooks={dirham:'+!!SHOT+'};window.__capOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','ADIB');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c),T=()=>p.evaluate(()=>document.getElementById('sheet').innerText),A=()=>p.evaluate(()=>document.getElementById('app').innerText),W=ms=>p.waitForTimeout(ms||400);
const shot=async(n,sel)=>{if(!SHOT)return;await p.clock.runFor(4000);await W(300);if(sel)await p.evaluate(s=>{const e=document.querySelector(s);if(e)e.scrollIntoView({block:'center'})},sel);await W(150);await p.screenshot({path:SHOT+'/'+LOOK+'-'+n+'.png'})},click=async s=>{await p.click(s);await W(250)};
const mk=async(name,cur,open,kind)=>{await E('openAccount(null)');await W(150);await p.fill('#a-name',name);await p.selectOption('#a-cur',cur);await p.fill('#a-open',String(open));if(kind)await p.selectOption('#a-kind',kind);await click('[data-act=save-acc]');await W(300);return E(`S.accounts.find(a=>a.name==='${name}').id`)};
const ub=await mk('UBL','PKR',0),sp=await mk('SadaPay','PKR',0),cash=await mk('Cash PKR','PKR',9000,'cash'),us=await mk('Dollar card','USD',100),ad=await E("S.accounts.find(a=>a.name==='ADIB').id");
await E('(async function(){S.pkOk=true;var m=Object.assign({},allowMap());m["2026-12"]=1000;m["PKR:2026-12"]=20000;await saveSettings({allowance:m});render()})()');await W();

const cat=await E("S.cats.find(c=>c.kind==='expense'&&!c.parent_id&&c.name!=='Other').id");let n=0;
const add=async(o)=>{n++;await E(`(async function(){var r=await insertRows('transactions',[Object.assign({rate:1,description:'x',date:'2026-12-30'},${JSON.stringify(o)})]);S.tx=S.tx.concat(r)})()`);await W(60)};
const tr=(from,to,a,b,d)=>add({kind:'transfer',account_id:from,to_account_id:to,amount:a,to_amount:b,date:d||'2026-12-30',description:'t'});
const reset=async()=>{await E("window.__db.transactions=[];S.tx=[];closeSheet();locPk()?locSet('ae'):0");await W(200)};
const open=async(amt,acct,d)=>{await E('openTx(null)');await W(80);await p.selectOption('#f-acct',acct);await W(120);if(d){await p.fill('#f-date',d);await p.dispatchEvent('#f-date','change');await W(100)}await p.fill('#f-amount',String(amt));await W(80);await click(`#sheet [data-act=pick-cat][data-id="${cat}"]`);await p.fill('#f-desc','S'+amt)};
const save=async()=>{await click('#f-save');await W(400);return E('JSON.parse(JSON.stringify(S.tx[S.tx.length-1]))')};
const spend=async(amt,acct,d)=>{await open(amt,acct,d);return save()};const left=()=>E("fxParcels('PKR').map(q=>[q.left,Math.round(1/q.f*100)/100])");
await E("S.accounts.forEach(a=>{if(a.name==='Cash PKR')a.opening_balance=0})");
// his own example
await tr(ad,ub,85.70,6599);await tr(ub,sp,6599,6599);let t=await spend(5300,sp,'2026-12-31');ok(t.to_amount===68.83,'5,300 at 77 = 68.83',t);
await tr(ad,ub,13.34,1000,'2027-01-01');await tr(ub,sp,1000,1000,'2027-01-01');ok(JSON.stringify(await left())==='[[1299,77],[1000,74.96]]','two parcels left',await left());
await open(1600,sp);let x=await T();ok(/PKR\s?1,299 at 77 \+ PKR\s?301 at 74\.96/.test(x),'says which rupees are used',x);ok(/20\.8[89]/.test(await p.textContent('#f-cbase')),'counts as 20.89',await p.textContent('#f-cbase'));await shot('20-mix','#cntb');
await click('#f-cleft summary');await W(200);ok(/PKR\s?2,299/.test(await p.textContent('#f-cleft'))&&/AED\s?16\.87|16\.87/.test(await p.textContent('#f-cleft')),'folded list of what is left',await p.textContent('#f-cleft'));await shot('21-left','#f-cleft');
t=await save();const e1=t.to_amount;ok(Math.abs(e1-(1299*85.7/6599+301*13.34/1000))<0.006,'saved exactly',e1);
t=await spend(699,sp);ok(Math.abs(68.83+e1+t.to_amount-99.04)<0.011,'everything spent = everything sent, 99.04',[e1,t.to_amount]);ok((await left()).length===0,'nothing left');
t=await spend(100,sp);ok(Math.abs(t.to_amount-1.33)<0.005,'more than was sent: last rate',t);
// other money, Pakistan spending, loans, sending back
await reset();await add({kind:'income',account_id:ub,amount:2000,rate:0});await tr(ad,ub,100,7700);t=await spend(1000,ub);ok(t.to_amount===12.99&&(await left())[0][0]===6700,'AED spending uses transfer rupees before other rupees',t);
await add({kind:'expense',account_id:ub,amount:1500,rate:0});ok((await left())[0][0]===6700,'PKR-only spending uses the other rupees first');await add({kind:'expense',account_id:ub,amount:1000,rate:0,is_adjustment:true});ok((await left())[0][0]===6200,'then the oldest parcel',await left());
await tr(ub,ad,1200,15);ok((await left())[0][0]===5000,'rupees sent back to AED leave the parcel');
await add({kind:'income',account_id:ub,amount:500,rate:0.0125,to_amount:6.25,is_refund:true,date:'2027-01-02'});ok((await left())[0][0]===500&&(await left())[0][1]===80,'a refund comes back with its own rate',await left());
await add({kind:'expense',account_id:ub,amount:900,rate:0,budget_only:true});ok((await left())[0][0]===500,'record only uses nothing');
// order: the expense written down before the transfer
await reset();await add({kind:'expense',account_id:ub,amount:770,rate:0.0133,to_amount:10.2,date:'2026-12-30'});await tr(ad,ub,100,7700);ok((await left())[0][0]===6930,'an expense written before its transfer still uses it',await left());
// dates: a later transfer is not used for an older day; edit, delete, typed rate
await reset();await tr(ad,ub,10,800,'2026-12-20');await tr(ad,ub,10,700,'2027-01-01');t=await spend(1000,ub,'2026-12-25');ok(t.to_amount===12.5,'older day: only transfers up to that day',t);ok(JSON.stringify(await left())==='[[500,70]]','but the rupees are used up',await left());
await E(`openTx('${t.id}')`);await W();ok(await p.inputValue('#f-cr')==='80','edit keeps its rate');await click('#f-save');await W(300);ok(await E(`S.tx.find(q=>q.id==='${t.id}').to_amount`)===12.5,'saving unchanged keeps it');
await E(`softDelete('${t.id}')`);await W(300);ok(JSON.stringify(await left())==='[[800,80],[700,70]]','deleting gives the rupees back',await left());
await open(1000,ub);await p.fill('#f-cr','100');ok(/10\.00/.test(await p.textContent('#f-cbase')),'typed rate wins');t=await save();ok(t.to_amount===10,'typed rate saved');await E(`softDelete('${t.id}')`);await W(200);
// several rows in one save share the parcels in order
await open(700,ub);await click('[data-act=mx-add]');await p.fill('#f-xa0','200');await p.selectOption('#f-xc0',cat);await p.fill('#f-xd0','Two');ok(/11\.43/.test(await p.textContent('#f-cbase')),'form total 11.43',await p.textContent('#f-cbase'));await click('#f-save');await W(500);let m=await E("S.tx.slice(-2).map(q=>q.to_amount)");ok(m.join()==='8.75,2.68','700 at 80, then 100 at 80 + 100 at 70',m);
await reset();await tr(ad,ub,10,800,'2026-12-20');await tr(ad,ub,10,700,'2026-12-28');await E('openStatement()');await p.selectOption('#stm-acc',ub);await p.fill('#stm-text','30/12/2026 LATE 200.00\n29/12/2026 EARLY 700.00');await click('[data-act=stm-read]');await click('[data-act=stm-go]');await W(600);m=await E("['EARLY','LATE'].map(d=>S.tx.find(q=>q.description===d).to_amount)");ok(m.join()==='8.75,2.68','pasted lines go by date',m);
await reset();await tr(ad,ub,10,800,'2026-12-20');await tr(ad,ub,10,700,'2026-12-28');await E(`(function(){var r={id:'c1',user_id:'user-1',amount:900,currency:'PKR',merchant:'Shop',card:'',paid_at:new Date().toISOString(),source:'sms',ref:'c1',status:'new',direction:'out',hint:'card'};window.__db.captured_payments=[r];S.capOk=true;S.capInOk=true;S.cap=[Object.assign({},r)];capSplit('c1')})()`);await W();await p.selectOption('#cs-acct',ub);await p.selectOption('#cs-cat',cat);await click('[data-act=cs-addspend]');await p.fill('#cs-spend1','200');await p.selectOption('#cs-cat1',cat);await click('[data-act=cs-save]');await W(900);m=await E("S.tx.slice(-2).map(q=>q.to_amount)");ok(m.join()==='8.75,2.68','split parts too',m);await E('closeSheet()');
// repeating item, fee, paid on my behalf, offline, Pakistan mode
await reset();await tr(ad,ub,10,800,'2026-12-20');await tr(ad,ub,10,700,'2026-12-28');ok(await E(`cntAuto({kind:'expense',account_id:'${sp}',amount:900,date:today()}).to_amount`)===11.43,'repeating items and fees too');
await E("openPfm('Adeel','PKR')");await W();await p.fill('#pf-amt','900');await p.selectOption('#pf-cat',cat);await p.fill('#pf-note','L');const l0=JSON.stringify(await left());await click('[data-act=pfm-save]');await W(900);ok(JSON.stringify(await left())===l0,'paid on my behalf uses no rupees',await left());
await open(500,ub);await p.context().setOffline(true);await click('#f-save');await W(600);await open(400,ub);await click('#f-save');await W(600);m=await E("['S500','S400'].map(d=>S.tx.find(q=>q.description===d).to_amount)");ok(m.join()==='6.25,5.18','offline entries follow each other',m);await p.context().setOffline(false);await W(1200);await p.clock.runFor(2000);await W(400);
await E("locSet('pk')");await W();await E('openTx(null)');await p.selectOption('#f-acct',ub);await W();ok(!(await p.$('#f-cleft')),'Pakistan mode: no parcels shown');await E("closeSheet();locSet('ae')");await W();
// a rate close to the last transfer is still what joins moves; speed with many entries
await E(`(function(){for(var i=0;i<6000;i++)S.tx.push({id:'z'+i,kind:'expense',account_id:'${ub}',amount:1,to_amount:null,rate:0,date:'2026-11-01',created_at:'2026',category_id:null,is_adjustment:false})})()`);const ms=await p.evaluate(()=>{const a=performance.now();for(let i=0;i<10;i++)window.__testHooks.ev("FXC=null;fxTake('PKR',today(),100)");return (performance.now()-a)/10});ok(ms<60,'fast with 6,000 rupee entries: '+Math.round(ms)+' ms');
ok(errs.length===0,'no page errors',errs);console.log(fails?fails+' failed':'all ok');await b0.close();process.exit(fails?1:0)})().catch(e=>{console.log('FAIL crashed '+e.message.slice(0,600));process.exit(1)});
