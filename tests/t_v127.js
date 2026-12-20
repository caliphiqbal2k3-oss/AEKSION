// v127: same-day loans newest first; two texts for one payment shown as one item
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;window.__cardsOn=true;'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
await E("updateRow('accounts',S.accounts[0].id,{card_last4:'3451'}).then(loadAll)");await p.waitForTimeout(300);
// --- loans: two on the same day, the 25 saved last must be on top
await p.evaluate(()=>{const D=window.__db,u='user-1';const mk=(id,amt,note,c)=>({id,user_id:u,direction:'lent',person:'Awais Ahmad',amount:amt,date:'2026-12-16',note,created_at:c,currency:'AED'});
 D.loans.push(mk('L1',7,'Dahayat','2026-12-16T15:00:00Z'),mk('L2',25,'Send through e and money','2026-12-16T19:20:00Z'),mk('L0',4,'Karak','2026-12-14T10:00:00Z'))});
await E("loadAll().then(function(){var g=personGroups('lent')[0];openPerson('lent',g.key)})");await p.waitForTimeout(400);
let t=await p.textContent('#sheet');const i25=t.indexOf('25.00'),i7=t.indexOf('7.00'),i4=t.indexOf('4.00');
ok(i25>0&&i7>0&&i25<i7&&i7<i4,'same day: the one saved last is on top, older days below');
await E("closeSheet()");
// --- two texts for one AED 5 payment
await p.evaluate(()=>{const D=window.__db,u='user-1',base=new Date('2026-12-16T15:45:47Z').getTime(),iso=s=>new Date(base+s*1000).toISOString();
 const mk=(id,o)=>Object.assign({id,user_id:u,status:'new',source:'sms',created_at:iso(0),ref:id,direction:'out'},o);
 D.captured_payments.push(mk('bank',{amount:5,merchant:'etisalat Digital App',card:'e& money 3451',paid_at:iso(1),hint:'card'}),
  mk('rcpt',{amount:5,merchant:'Account debit',card:'',paid_at:iso(0),hint:'debit'}),
  mk('other',{amount:5,merchant:'Account debit',card:'',paid_at:iso(3600),hint:'debit'}))});
await E("capLoad().then(function(){S.capInOk=true;openCap()})");await p.waitForTimeout(400);
t=await p.textContent('#sheet');
ok(/2 texts for this payment/.test(t),'the two texts show as one item');
ok((await p.$$('#sheet [data-act=cap-decline]')).length===2,'an hour later is a separate payment: 2 items left, not 3');
await p.click('[data-act=cap-notdup]');await p.waitForTimeout(300);
ok((await p.$$('#sheet [data-act=cap-decline]')).length===3,'Not the same payment shows them apart again');
await E("localStorage.removeItem('aek-nodup');openCap()");await p.waitForTimeout(200);
await p.click('[data-act=cap-decline][data-id=bank]');await p.waitForTimeout(500);
const st=await p.evaluate(()=>Object.fromEntries(window.__db.captured_payments.map(c=>[c.id,c.status])));
ok(st.bank==='declined'&&st.rcpt==='declined'&&st.other==='new','declining it closes the extra text too');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
