// v136: UBL texts in To review: transfer to own account (own name) + fee, ATM, money from Sohail (repayment), bank charge
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;window.__cardsOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-31.189','version');
await E(`(async function(){S.session.user.user_metadata=Object.assign({},S.session.user.user_metadata,{name:'Khalifa Iqbal'});var a=S.accounts[0];
  await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:100000,sort:2,card_last4:'5568'},{name:'NayaPay',kind:'wallet',currency:'PKR',opening_balance:0,sort:3}]);
  await insertRows('loans',[{person:'Sohail Khan',direction:'lent',amount:10000,date:'2026-07-01',account_id:a.id,note:'',currency:'PKR'}]);await loadAll();render()})()`);await p.waitForTimeout(300);
const now=Date.now(),iso=m=>new Date(now-m*6e4).toISOString();
await p.evaluate(([a,b2,c,d,e])=>{const D=window.__db,u=D.accounts[0].user_id,mk=(id,o)=>Object.assign({id:id,user_id:u,status:'new',source:'sms',created_at:new Date().toISOString(),ref:'sms-'+id,card:'UBL 5568',currency:'PKR'},o);
  D.captured_payments.push(mk('t1',{amount:36500,merchant:'Sent to Khalifa Iqbal (NayaPay)',paid_at:a,direction:'out',hint:'sent'}),mk('t1f',{amount:37,merchant:'Transfer fee (IBFT)',paid_at:a,direction:'out',hint:'fee'}),
    mk('atm',{amount:25000,merchant:'ATM withdrawal',paid_at:b2,direction:'out',hint:'atm'}),mk('sal',{amount:7580,merchant:'From Sohail Khan',paid_at:c,direction:'in',hint:'received'}),
    mk('chg',{amount:9,merchant:'Bank charge',paid_at:d,direction:'out',hint:'charge'}),mk('mc',{amount:56873,merchant:'From Mastercard Transa',paid_at:e,direction:'in',hint:'received'}))},[iso(50),iso(40),iso(30),iso(20),iso(10)]);
await E("capLoad().then(function(){S.capInOk=true;S.capV=25;openCap()})");await p.waitForTimeout(500);
const pressed=async(id,v)=>await p.getAttribute('[data-act=cap-kind][data-id='+id+'][data-v='+v+']','aria-pressed')==='true';
ok(await pressed('t1','own'),'transfer to your own name starts on Move to own account');
ok(await pressed('t1f','fee'),'the transfer fee is its own card, on Fee');
ok(await pressed('chg','fee'),'small UBL charge starts on Fee');
ok(await pressed('atm','expense'),'ATM starts on Expense when you have no Cash account');
ok(await pressed('sal','repaid'),'money from Sohail (owes you) starts on Loan repaid to me');
ok(await pressed('mc','income'),'Mastercard Transa starts on Income (you can change it)');
const t=await p.textContent('#sheet');ok(/PKR\s?36,500/.test(t)&&/PKR\s?37/.test(t),'amounts in PKR');
ok(!t.includes('One update for bank texts'),'no update note at version 22');
if(SHOT){await p.screenshot({path:'/home/claude/shots/v136_review_'+LOOK+'.png',fullPage:false});const el=await p.$('[data-act=cap-go][data-id=t1]');const card=await el.evaluateHandle(e=>e.closest('.cap-item'));await card.screenshot({path:'/home/claude/shots/v136_card_'+LOOK+'.png'})}
await E("S.capV=21;openCap()");await p.waitForTimeout(300);ok((await p.textContent('#sheet')).includes('reads your UBL texts'),'update note mentions UBL while step 22 is missing');
ok(fs.readFileSync(dir+'../database/31-whole-word-fee.sql','utf8')===await E('V25_SQL'),'app script matches database/22');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
