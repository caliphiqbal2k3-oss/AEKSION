// v163: NayaPay emails arrive with an empty text part. Made-up emails in the bank's format (no real data in the repo).
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');const SHOT=process.env.SHOT||'';
(async()=>{const b=await chromium.launch();let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL ')+m);if(!c)bad++};
for(const look of ['navy','white']){
const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-27T20:30:00+04:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={dirham:true};window.__capOn=true;window.__mailOn=true;try{localStorage.setItem("aek-look","'+look+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-name','Test User');await p.fill('#o-open','100');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
const P=(f,s,bd,d)=>p.evaluate(a=>window.__testHooks.ev('JSON.stringify(mailParse('+a.map(x=>JSON.stringify(x)).join(',')+'))'),[f,s,bd,d]).then(JSON.parse);
const N='NayaPay <service@nayapay.com>';
if(look==='navy'){
ok(await E('APP_VERSION')==='2026-12-30.179','version');
let r=await P(N,'You got Rs. 1,000 from Test User 🎉',' ','2026-12-27T15:04:40+00:00');ok(r.length===1&&r[0].amount===1000&&r[0].direction==='in'&&r[0].merchant==='From Test User'&&r[0].currency==='PKR'&&r[0].ref===null,'empty email, money in: '+JSON.stringify(r[0]));
r=await P(N,'You sent Rs. 1,250.50 to Test User 💸',' ','2026-12-27T15:06:11+00:00');ok(r.length===1&&r[0].amount===1250.5&&r[0].direction==='out'&&r[0].merchant==='Sent to Test User','empty email, money out');
r=await P(N,'Cash withdrawal of Rs. 25,035 🏧',' ','2026-12-27T15:06:11+00:00');ok(r.length===1&&r[0].hint==='atm'&&r[0].amount===25035,'empty email, ATM: one amount');
r=await P(N,'Your NayaPay OTP',' ','2026-12-27T15:06:11+00:00');ok(r.length===0,'code email is not a payment');
// the Gmail helper, run with a pretend Gmail
const sc=await E("capCode(false).then(c=>mailScript(c))");
const html=(k,h,id)=>'<html><head><title>x</title><style>.a{color:#fff} /* Rs. 9 */</style></head><body><div style="display:none">&zwnj;&nbsp;&#8204;</div><!-- Rs. 77 --><table><tr><td><b>Test User</b><br>UBL&#45;5568<br>27 Dec 2026, '+h+' PM</td><td>- Rs. 1,000</td></tr></table><h3>AMOUNT DETAILS</h3><table><tr><td>Amount '+k+'</td><td>Rs.&nbsp;1,000</td></tr><tr><td>Service Fee (Incl. Tax)</td><td>Rs. 12</td></tr><tr><td>Total Amount</td><td>Rs. 1,012</td></tr></table><h3>TRANSACTION DETAILS</h3><p>Transaction ID</p><p>'+id+'</p><p>Tom &amp; Co</p></body></html>';
const sent=[];const mk=(id,s,pt,h)=>({getId:()=>id,getDate:()=>new Date('2026-12-27T15:06:11Z'),getFrom:()=>N,getSubject:()=>s,getPlainBody:()=>pt,getBody:()=>h});
const msgs=[mk('m1','You sent Rs. 1,000 to Test User 💸',' ',html('Sent','08:06','abc123def456')),mk('m2','You got Rs. 1,000 from Test User',' ',html('Received','08:04','488499')),mk('m3','UBL','A debit transaction of PKR. 1,000.00 was made in your Account','<p>other</p>')];const props={start:'0'};
new Function('GmailApp','PropertiesService','UrlFetchApp','ScriptApp',sc+';aeksionCheck();aeksionCheck();')({search:()=>[{getMessages:()=>msgs}]},{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>{props[k]=v}})},{fetch:(u,o)=>{sent.push(JSON.parse(o.payload));return {getResponseCode:()=>200}}},{});
ok(sent.length===3,'helper sends each email once ('+sent.length+')');
ok(/Amount Sent Rs\. 1,000 Service Fee/.test(sent[0].p_body)&&!/color|Rs\. 9|Rs\. 77|</.test(sent[0].p_body)&&/Tom & Co/.test(sent[0].p_body),'designed email becomes clean words: '+sent[0].p_body);
ok(sent[2].p_body==='A debit transaction of PKR. 1,000.00 was made in your Account','a normal text email is sent as before');
r=await P(N,sent[0].p_subject,sent[0].p_body,sent[0].p_at);ok(r.length===2&&r[0].amount===1000&&r[1].hint==='fee'&&r[1].amount===12&&r[0].ref==='np-abc123def456'&&r[0].paid_at==='2026-12-27T20:06:00+05:00','helper + app: amount, fee, time and number read');
r=await P(N,sent[1].p_subject,sent[1].p_body,sent[1].p_at);ok(r[0].direction==='in'&&r[0].amount===1000&&r[0].ref==='np-488499','helper + app: money in');
}
await E("S.session.user.user_metadata=Object.assign({},S.session.user.user_metadata,{name:'Test User'})");
// what is in his list today: two hidden empty emails, one he declined himself, one login email, plus an unreadable one arriving
const seed=`(async function(){var D=window.__db,mk=function(o){D.captured_payments.push(Object.assign({id:crypto.randomUUID(),user_id:'user-1',status:'declined',created_at:'2026-12-27T15:09:20Z',amount:null,direction:'ask',hint:'not money',source:'email',body:' ',card:'NayaPay <service@nayapay.com>'},o))};
 mk({ref:'mail-1',merchant:'You got Rs. 1,000 from Test User 🎉',paid_at:'2026-12-27T15:04:40+00:00'});mk({ref:'mail-2',merchant:'You sent Rs. 1,000 to Test User 💸',paid_at:'2026-12-27T15:06:11+00:00'});
 mk({ref:'mail-3',merchant:'Sent to Someone',hint:'sent',amount:551,currency:'PKR',card:'UBL 68',direction:'out',body:'x',paid_at:'2026-12-27T14:29:29+00:00'});
 mk({ref:'mail-4',merchant:'Your NayaPay OTP code',paid_at:'2026-12-27T15:00:00+00:00'});mk({ref:'mail-5',merchant:'News from the bank',body:'Long text with nothing',paid_at:'2026-12-27T15:00:00+00:00'});
 mk({ref:'mail-6',status:'new',hint:'email',merchant:'UBL netbanking: Transaction Alert for Account',card:'admin.ebanking@ubl.com.pk',paid_at:'2026-12-27T15:30:00+00:00'});
 await capLoad()})()`;
await E(seed);await p.waitForTimeout(200);
const st=async()=>JSON.parse(await E("JSON.stringify(window.__db.captured_payments.map(c=>[c.ref,c.status,c.hint,c.amount,c.card]))"));let s=await st();const f=k=>s.find(x=>x[0]===k);
ok(f('mail-1')[1]==='new'&&f('mail-1')[3]===1000&&f('mail-2')[1]==='new'&&f('mail-2')[3]===1000,look+': the two hidden payments are back');
ok(f('mail-3')[1]==='declined'&&f('mail-4')[1]==='declined'&&f('mail-5')[1]==='declined','one he declined, a code and news stay away');
ok(f('mail-6')[1]==='new'&&f('mail-6')[2]==='unread'&&f('mail-6')[4]==='UBL','unreadable payment email is shown, not hidden');
await E("S.view='home';render();openCap()");await p.waitForTimeout(400);
let t=await p.textContent('.sheet');ok(!/→/.test(t),'no account yet: in and out of NayaPay are not joined as a move');
await E(`(async function(){closeSheet();await insertRows('accounts',[{name:'NayaPay',kind:'wallet',currency:'PKR',opening_balance:30000,sort:3},{name:'UBL',kind:'bank',currency:'PKR',opening_balance:90000,sort:4,card_last4:'5568'}]);await loadAll();render();openCap()})()`);await p.waitForTimeout(500);
t=await p.textContent('.sheet');ok(/From Test User/.test(t)&&/Sent to Test User/.test(t)&&(t.match(/from email/g)||[]).length===3,'both shown, marked from email');ok(/Bank email/.test(t)&&/Open this email in Gmail/.test(t),'unread one says what to do');ok(!/→/.test(t),'NayaPay in and NayaPay out are not a move');
if(SHOT){await p.screenshot({path:SHOT+'/review-'+look+'.png'});await p.evaluate(()=>{const s=document.querySelector('#sheet');s.scrollTop=0;const l=[...s.querySelectorAll('.cap-item')].pop();l.scrollIntoView({block:'end'})});await p.waitForTimeout(150);await p.screenshot({path:SHOT+'/review2-'+look+'.png'})}
ok(await p.evaluate(()=>{const s=document.querySelector('#sheet');return s.scrollWidth<=s.clientWidth+1}),'nothing wider than the screen');
// money in from own name opens a move into NayaPay
const id=await E("S.cap.find(c=>c.ref==='mail-1').id");await p.click('[data-act=cap-go][data-id="'+id+'"]');await p.waitForTimeout(300);
ok(await E("S.form.kind==='transfer'&&acc(S.form.to_account_id).name==='NayaPay'&&S.form.amount==='1000'"),'Accept opens a move into NayaPay, 1,000');
// UBL text arrives: joined with the NayaPay email
await E(`(async function(){closeSheet();window.__db.captured_payments.push({id:'ubl1',user_id:'user-1',status:'new',source:'sms',ref:'sms-u1',amount:1000,currency:'PKR',direction:'out',hint:'sent',card:'UBL 5568',merchant:'Sent to Test User (NayaPay)',paid_at:'2026-12-27T15:04:00+00:00',created_at:new Date().toISOString()});await capLoad();render();openCap()})()`);await p.waitForTimeout(400);
ok(/UBL → NayaPay/.test(await p.textContent('.sheet')),'UBL text + NayaPay email become one Move');
// unread: choose Money out, then Accept with an empty amount
const u=await E("S.cap.find(c=>c.ref==='mail-6').id");await p.click('[data-act=cap-dir][data-id="'+u+'"][data-v=out]');await p.waitForTimeout(300);await p.click('[data-act=cap-go][data-id="'+u+'"]');await p.waitForTimeout(300);
ok(await E("S.form.kind==='expense'&&S.form.amount===''&&acc(S.form.account_id).name==='UBL'"),'unread one opens an expense on UBL with the amount to type');
// declined ones stay declined after opening the app again
await E("(async function(){closeSheet();for(var c of S.cap.slice())await capMark(c.id,'declined');S.mailOld=false;await capLoad();render()})()");await p.waitForTimeout(200);ok(await E('S.cap.length')===0,'declining is final, also after opening the app again');
// other places it touches
ok(!/You got|From Test/.test(await E('capLastText()')),'an email never counts as a Shortcut payment');
await E("openMailSetup()");await p.waitForTimeout(300);ok(/Already have the helper/.test(await p.textContent('.sheet')),'Bank emails page explains the update');
if(SHOT){await p.evaluate(()=>{const n=[...document.querySelectorAll('#sheet .note')].pop();n.scrollIntoView({block:'center'})});await p.waitForTimeout(150);await p.screenshot({path:SHOT+'/setup-'+look+'.png'})}
await p.click('[data-act=ml-script]');await p.waitForTimeout(200);
ok(!errs.length,'no page errors '+errs.join(';'));await ctx.close()}
await b.close();if(bad){console.log(bad+' failed');process.exit(1)}console.log('all ok')})();
