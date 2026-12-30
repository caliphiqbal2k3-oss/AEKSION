// v164: one payment, several messages (UBL text + UBL email + NayaPay email). Made-up data.
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');const SHOT=process.env.SHOT||'';
(async()=>{const b=await chromium.launch();let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL ')+m);if(!c)bad++};
for(const look of ['navy','white']){
const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-27T20:46:00+04:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={dirham:true};window.__capOn=true;window.__mailOn=true;try{localStorage.setItem("aek-look","'+look+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','100');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c),W=ms=>p.waitForTimeout(ms);
await E(`(async function(){S.session.user.user_metadata=Object.assign({},S.session.user.user_metadata,{name:'Test User'});await insertRows('accounts',[{name:'NayaPay',kind:'wallet',currency:'PKR',opening_balance:30000,sort:3},{name:'UBL',kind:'bank',currency:'PKR',opening_balance:90000,sort:4,card_last4:'5568'},{name:'Easypaisa',kind:'wallet',currency:'PKR',opening_balance:500,sort:5}]);await loadAll();render()})()`);
const add=o=>E(`(function(){window.__db.captured_payments.push(Object.assign({user_id:'user-1',status:'new',currency:'PKR',amount:1000,created_at:new Date().toISOString()},${JSON.stringify(o)}))})()`);
const ubT=(id,t,x)=>add(Object.assign({id,source:'sms',ref:'r'+id,direction:'out',hint:'sent',card:'UBL 5568',merchant:'Sent to Test User (NayaPay)',paid_at:t},x||{}));
const ubE=(id,t,x)=>ubT(id,t,Object.assign({source:'email',card:'UBL 68'},x||{}));
const npIn=(id,t,x)=>add(Object.assign({id,source:'email',ref:'r'+id,direction:'in',hint:'received',card:'NayaPay',merchant:'From Test User',paid_at:t},x||{}));
const npOut=(id,t,x)=>add(Object.assign({id,source:'email',ref:'r'+id,direction:'out',hint:'sent',card:'NayaPay',merchant:'Sent to Test User',paid_at:t},x||{}));
const load=async()=>{await E("(async function(){try{closeSheet()}catch(e){}await capLoad();S.capInOk=true;S.capV=25;render();openCap()})()");await W(250)};
const st=async id=>E(`(function(){var c=window.__db.captured_payments.find(x=>x.id==='${id}');return c.status+' '+c.hint})()`);
const clear=()=>E("(function(){window.__db.captured_payments.length=0;S.cap=[];S.capLink={};try{localStorage.removeItem('aek-nopair')}catch(e){}})()");
const sheet=()=>p.textContent('#sheet');const cards=()=>p.locator('#sheet .cap-item').count();
if(look==='navy')ok(await E('APP_VERSION')==='2026-12-30.179','version');
// 1. his real evening: everything declined, then the UBL text comes last with a morning time
await npIn('a1','2026-12-27T19:04:40+04:00',{status:'declined'});await npOut('a2','2026-12-27T19:06:11+04:00',{status:'declined'});await ubE('a3','2026-12-27T19:04:31+04:00',{status:'declined'});await ubT('a4','2026-12-27T07:04:00+04:00');await ubT('a5','2026-12-27T07:04:00+04:00',{amount:1,hint:'fee',merchant:'Transfer fee (IBFT)'});await load();
ok(await st('a4')==='declined copy:sent',look+': the late UBL text closes by itself');ok(await st('a5')==='new fee'&&await cards()===1,'the Rs. 1 fee still shows as its own item');
await ubT('a6','2026-12-27T19:06:30+04:00',{direction:'in',hint:'received',merchant:'From Test User'});await load();ok(await st('a6')==='declined copy:received','UBL text for the money coming back closes too');
ok(/Closed as copies \(2\)/.test(await sheet()),'list button shows 2');
if(SHOT)await p.screenshot({path:SHOT+'/c-review-'+look+'.png'});
await p.click('[data-act=cap-copies]');await W(250);ok(await p.locator('#sheet .cap-copy').count()===2&&/Sent to Test User/.test(await sheet())&&!/copy:/.test(await sheet()),'Closed as copies shows both');if(SHOT)await p.screenshot({path:SHOT+'/c-list-'+look+'.png'});
ok(await p.evaluate(()=>{const s=document.querySelector('#sheet');return s.scrollWidth<=s.clientWidth+1}),'list fits the screen');
// put back stays back
await p.click('[data-act=cap-uncopy][data-id=a4]');await W(300);ok(await st('a4')==='new sent','Put back returns it');await load();ok(await st('a4')==='new sent','and it is not closed again');ok(await E("JSON.stringify(allowMap()._cap_keep)")==='["a4"]','kept with his settings, so it holds on every device');
await E("S.view='plan';render();S.view='home';render()");ok(!errs.length,'Plan and Home still draw');
// 2. text first (new), then both emails: one Move
await clear();await ubT('b1','2026-12-27T07:04:00+04:00');await npIn('b2','2026-12-27T19:04:40+04:00');await ubE('b3','2026-12-27T19:04:31+04:00');await load();
ok(await st('b3')==='declined copy:sent'&&await st('b1')==='new sent'&&await cards()===1&&/UBL → NayaPay/.test(await sheet()),'three messages, one Move card');
ok((await E("window.__db.captured_payments.find(x=>x.id==='b1').paid_at"))==='2026-12-27T19:04:31+04:00','the morning time is corrected from the email');
ok(/1 payment to review/.test(await E('capBanner()'))&&/1 waiting/.test(await E('capCard()')),'Home and Settings count it as one');ok(await p.evaluate(()=>[...document.querySelectorAll('.cap-item .btn')].every(x=>x.offsetHeight<=50&&x.getClientRects().length===1&&(()=>{const r=document.createRange();r.selectNodeContents(x);return r.getBoundingClientRect().height<30})())),'button words stay on one line');
if(SHOT){await W(3500);await p.screenshot({path:SHOT+'/c-move-'+look+'.png'})}
ok(await p.evaluate(()=>{const s=document.querySelector('#sheet');return s.scrollWidth<=s.clientWidth+1&&[...s.querySelectorAll('.cap-item .btn')].every(x=>x.scrollWidth<=x.clientWidth+1)}),'three buttons fit');
await p.click('[data-act=cap-dropmove]');await W(300);ok(/^declined/.test(await st('b1'))&&/^declined/.test(await st('b2'))&&await cards()===0,'Decline on a Move closes both sides');
// 3. accepted as a move, then the late messages
await clear();await ubT('c1','2026-12-27T19:04:00+04:00');await load();await p.click('[data-act=cap-go][data-id=c1]');await W(300);
await E("(function(){var t=S.accounts.find(a=>a.name==='NayaPay').id,e=document.querySelector('#sheet select[id*=to]');e.value=t;e.dispatchEvent(new Event('change',{bubbles:true}))})()");await p.click('#sheet [data-act=save-tx]');await W(700);
ok(/^accepted/.test(await st('c1')),'move accepted');await npIn('c2','2026-12-27T19:04:40+04:00');await ubE('c3','2026-12-27T19:04:31+04:00');await load();
ok(await st('c2')==='declined copy:received'&&await st('c3')==='declined copy:sent','late NayaPay and UBL emails close');ok(await E("liveTx().filter(t=>t.kind==='transfer').length")===1,'only one transfer recorded');
// 4. accepted as an expense: the other side must stay visible
await clear();await E("(async function(){for(var t of liveTx().filter(t=>t.kind==='transfer'))await deleteRow('transactions',t.id);await loadAll()})()");
await ubT('d1','2026-12-27T19:04:00+04:00',{status:'accepted'});await npIn('d2','2026-12-27T19:04:40+04:00');await load();ok(await st('d2')==='new received','if no transfer was recorded, the money in still shows');
// 5. things that must not be joined
await clear();await npIn('e1','2026-12-27T19:04:40+04:00',{status:'declined',merchant:'From Sam Friend'});await ubT('e2','2026-12-27T19:04:00+04:00',{merchant:'Sent to Other Person (HBL)'});
await ubT('e3','2026-12-27T18:00:00+04:00',{status:'declined',amount:700});await ubT('e4','2026-12-27T18:10:00+04:00',{amount:700});await ubE('e5','2026-12-27T18:00:20+04:00',{amount:700});await ubE('e6','2026-12-27T18:10:20+04:00',{amount:700});
await ubT('e7','2026-12-27T17:00:00+04:00',{status:'declined',amount:50});await ubE('e8','2026-12-27T17:45:00+04:00',{amount:50});await npIn('e9','2026-12-27T16:00:00+04:00',{amount:300,status:'declined'});await ubT('e10','2026-12-27T16:00:00+04:00',{amount:300,merchant:'Sent to Test User (Easypaisa)'});await load();
ok(await st('e2')==='new sent','someone else, same amount: stays');ok(await st('e4')==='new sent'&&/copy/.test(await st('e5'))&&/copy/.test(await st('e6')),'two real transfers of 700 ten minutes apart: the second still shows once');ok(await st('e8')==='new sent','45 minutes apart: stays');ok(await st('e10')==='new sent','sent to Easypaisa is not the money that came into NayaPay');
// 6. both banks out, same amount, minutes apart: two cards, not "2 texts for this payment"
await clear();await ubT('f1','2026-12-27T19:04:00+04:00',{merchant:'Sent to Other Person (HBL)'});await npOut('f2','2026-12-27T19:06:00+04:00',{merchant:'Sent to Sam Friend'});await load();ok(await cards()===2&&!/2 texts/.test(await sheet()),'UBL out and NayaPay out are two payments');
// 7. two emails before the second text
await clear();await ubT('g1','2026-12-27T18:00:00+04:00');await ubE('g2','2026-12-27T18:10:20+04:00');await load();ok(/copy/.test(await st('g2')),'one text, one email nearby: joined');await ubT('g3','2026-12-27T18:10:00+04:00');await load();ok(await st('g3')==='new sent'&&await st('g1')==='new sent','when the second text comes it still shows');
// 8. failed save changes nothing
await clear();await ubT('h1','2026-12-27T19:04:00+04:00',{status:'declined'});await ubE('h2','2026-12-27T19:04:20+04:00');await E("window.__fail=true");await load();await E("window.__fail=false");ok(await st('h2')==='new sent','no internet: nothing lost');await load();ok(/copy/.test(await st('h2')),'closed next time');
// 10. UBL's second email: hours later, only the day, same transaction number
const E1='Dear TEST USER , A debit transaction of PKR. 551.00 was made in your Account No: 28*****68, Title: TEST USER at Branch: Somewhere on 27-Dec-2026 at 07:29:29 PM. Transaction detail is given below: Transaction Type: Inter Bank Funds Transfer Beneficiary: TEST USER Account Details: Easypaisa Bank Limited - 0300****111 Transaction ID: 1544000001 Description: For any query';
const E2=(amt,id,kind,desc,d)=>'\r\nDear  TEST USER ,\r\n\r\nA '+kind+' transaction of PKR. '+amt+' was made in your Account No:  28*****68 (TEST USER)  in SOME BRANCH on '+(d||'Sunday\r\nDecember  27, 2026')+'.\r\n\r\nTransaction description: '+(id?'EB'+id+' ':'')+desc+'\r\nInstrument number: 467023\r\n\r\nRegards,\r\nUBL Digital\r\n\r\nPlease remember that UBL Digital will never ask you';
const P=(bd,d)=>p.evaluate(a=>window.__testHooks.ev('JSON.stringify(mailParse("admin.ebanking@ubl.com.pk","UBL Digital: Transaction Alert for Account No: 28*****68",'+JSON.stringify(a[0])+','+JSON.stringify(a[1])+'))'),[bd,d||'2026-12-27T21:24:00+04:00']).then(JSON.parse);
let r=await P(E2('551.00','1544000001','Transfer Debit','UBL DIGITAL:IBFT  FR-1 TO 2TXNTYPE-0063'));ok(r.length===1&&r[0].amount===551&&r[0].direction==='out'&&r[0].hint==='sent'&&r[0].ref==='sms-tx-1544000001'&&r[0].card==='UBL 68','second UBL email is read: '+JSON.stringify(r[0]));
r=await P(E2('9,000.00','','Transfer Credit','IBFT FROM X','Monday December 28, 2026'),'2026-12-30T10:00:00+04:00');ok(r[0].direction==='in'&&r[0].amount===9000&&r[0].paid_at==='2026-12-28T12:00:00+05:00','money in, two days late: saved on its own day');
r=await P(E2('5,000.00','1544000009','Cash Debit','ATM CASH WITHDRAWAL'));ok(r[0].hint==='atm','ATM');r=await P(E2('1.00','1544000001','Debit','IBFT CHARGES'));ok(r[0].hint==='fee'&&r[0].ref==='sms-tx-1544000001-fee','a fee is not mistaken for the transfer');
const mail=(id,body,at)=>add({id,source:'email',ref:'mail-'+id,direction:'ask',hint:'email',amount:null,currency:null,card:'admin.ebanking@ubl.com.pk',merchant:'UBL Digital: Transaction Alert for Account No: 28*****68',body,paid_at:at});
await clear();await mail('m1',E1,'2026-12-27T19:29:00+04:00');await load();ok(await st('m1')==='new sent','first UBL email shows');await p.click('[data-act=cap-decline][data-id=m1]');await W(300);await mail('m2',E2('551.00','1544000001','Transfer Debit','UBL DIGITAL:IBFT FR-1'),'2026-12-27T21:24:00+04:00');await load();ok(await st('m2')==='declined copy:sent'&&await cards()===0,'second UBL email, same number: closes by itself');
await ubT('m3','2026-12-27T06:29:00+04:00',{amount:551,merchant:'Sent to Test User (Easypaisa)'});await load();ok(await st('m3')==='declined copy:sent','and the UBL text for it too');
await clear();await ubT('n1','2026-12-27T06:29:00+04:00',{amount:551,status:'declined',merchant:'Sent to Test User (Easypaisa)'});await mail('n2',E2('551.00','1544000001','Transfer Debit','UBL DIGITAL:IBFT FR-1'),'2026-12-27T23:24:00+04:00');await load();ok(await st('n2')==='declined copy:sent','only the text and the second email: joined by the day');
await clear();await ubT('q1','2026-12-26T18:29:00+04:00',{amount:551,status:'declined'});await mail('q2',E2('551.00','1544000002','Transfer Debit','UBL DIGITAL:IBFT FR-1'),'2026-12-27T21:24:00+04:00');await load();ok(await st('q2')==='new sent','same amount on another day: stays');
await clear();await mail('s1',E2('551.00','1544000001','Transfer Debit','UBL DIGITAL:IBFT FR-1'),'2026-12-27T21:24:00+04:00');await load();await mail('s2',E1,'2026-12-27T19:29:00+04:00');await ubT('s3','2026-12-27T18:29:00+04:00',{amount:551,merchant:'Sent to Test User (Easypaisa)'});await load();ok(await cards()===1&&await st('s3')==='new sent','arriving in any order: still one card');
await clear();await mail('v1','A reversal credit transaction of PKR 10 in a new style nobody knows','2026-12-27T21:24:00+04:00');await load();ok(await st('v1')==='new unread','an unknown UBL money email is shown, not hidden');
// 11. money in by Raast: only this email tells it, with name, bank and exact time
const CR=(amt,who,code,iban,ins)=>'\r\nDear  TEST USER ,\r\n\r\nA Transfer Credit transaction of PKR. '+amt+' was made in your Account No:  28*****68 (TEST USER)  in SOME BRANCH on Sunday\r\nDecember  27, 2026.\r\n\r\nTransaction description: RAAST P2P FT FROM '+who+' '+code+' ACCT: PK95'+iban+'*********552 MSGID: X'+ins+'\r\nInstrument number: '+ins+'\r\n\r\nRegards,\r\nUBL Digital';
r=await P(CR('551.00','SAM FRIEND','MEBL','MEZN','448162261227190729'));ok(r[0].merchant==='From Sam Friend (Meezan)'&&r[0].direction==='in'&&r[0].hint==='received'&&r[0].paid_at==='2026-12-27T19:07:29+05:00'&&r[0].amount===551,'Raast money in: '+JSON.stringify(r[0]));
await clear();await npOut('w1','2026-12-27T19:06:11+04:00',{status:'declined'});await mail('w2',CR('1,000.00','TEST USER','NAYAPAY','NAYA','525281261227200611'),'2026-12-27T21:24:00+04:00');await mail('w3',CR('551.00','SAM FRIEND','MEBL','MEZN','448162261227190729'),'2026-12-27T21:24:00+04:00');
await add({id:'w4',source:'email',ref:'mail-w4',status:'declined',direction:'ask',hint:'not money',amount:null,currency:null,card:'admin.ebanking@ubl.com.pk',merchant:'UBL Digital: Transaction Alert',body:CR('77.00','SAM FRIEND','MEBL','MEZN','448163261227190730'),paid_at:'2026-12-27T21:24:00+04:00'});
await ubT('w5','2026-12-27T18:29:00+04:00',{amount:551,merchant:'Sent to Test User (Easypaisa)'});await E('S.mailOld=false');await load();
ok(await st('w2')==='declined copy:received','my own money coming back from NayaPay: closed');ok(await st('w3')==='new received'&&await st('w5')==='new sent'&&!/→/.test(await sheet()),'money from a friend stays, and is not joined with my own 551 going out');ok(await st('w4')==='new received','one hidden by the older version is back');
await E("(async function(){await insertRows('loans',[{person:'Sam Friend',amount:2000,date:'2026-12-01',direction:'lent',currency:'PKR'}]);await loadAll();S.capInOk=true;S.capV=25;openCap()})()");await W(300);ok(await E("capKindOf(S.cap.find(c=>c.id==='w3'))")==='repaid','a friend who owes me: "Loan repaid to me" is picked');
// 9. the update note
await E("S.capV=22;openCap()");await W(200);let t=await sheet();ok(/evening UBL transfers/.test(t)&&!/It also reads your UBL/.test(t),'update note for the UBL time');if(SHOT)await p.screenshot({path:SHOT+'/c-note-'+look+'.png'});
ok(fs.readFileSync(dir+'../database/31-whole-word-fee.sql','utf8')===await E('V25_SQL'),'app script matches database/27');
ok(!errs.length,'no page errors '+errs.join(';'));await ctx.close()}
await b.close();if(bad){console.log(bad+' failed');process.exit(1)}console.log('all ok')})();
