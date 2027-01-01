// v144: account type Cash: ATM goes to the Cash account of the same currency; cash left out of bank match
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;window.__cardsOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
/* fixed day: the made-up data is from December 2026 */await p.clock.setFixedTime(new Date('2026-12-15T09:00:00+04:00'));await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2027-01-01.195','version');
await E(`(async function(){await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:100000,sort:2,card_last4:'5568'},{name:'Cash',kind:'cash',currency:'AED',opening_balance:50,sort:3},{name:'Cash box',kind:'bank',currency:'PKR',opening_balance:0,sort:4}]);await loadAll();render()})()`);await p.waitForTimeout(300);
const now=Date.now(),iso=m=>new Date(now-m*6e4).toISOString();
await p.evaluate(([a])=>{const D=window.__db,u=D.accounts[0].user_id;D.captured_payments.push({id:'atm',user_id:u,status:'new',source:'sms',created_at:new Date().toISOString(),ref:'sms-atm',card:'UBL 5568',currency:'PKR',amount:5000,merchant:'ATM withdrawal',paid_at:a,direction:'out',hint:'atm'})},[iso(30)]);
const pressed=async(id,v)=>await p.getAttribute('[data-act=cap-kind][data-id='+id+'][data-v='+v+']','aria-pressed')==='true';
await E("capLoad().then(function(){S.capInOk=true;S.capV=25;openCap()})");await p.waitForTimeout(500);
ok(await pressed('atm','expense'),'PKR ATM: AED Cash account and a PKR bank named "Cash box" are not used, starts on Expense');
await E("closeSheet()");
await E(`(async function(){await insertRows('accounts',[{name:'Cash PKR',kind:'cash',currency:'PKR',opening_balance:0,sort:5}]);await loadAll();render()})()`);await p.waitForTimeout(300);
await E("capLoad().then(function(){S.capInOk=true;S.capV=25;openCap()})");await p.waitForTimeout(500);
ok(await pressed('atm','own'),'PKR ATM with a PKR Cash account: starts on Move to own account');
await p.click('[data-act=cap-go][data-id=atm]');await p.waitForTimeout(400);
const cp=await E("S.accounts.find(a=>a.name==='Cash PKR').id");ok((await p.$eval('#f-to',e=>e.value).catch(()=>''))===cp,'the move goes to Cash PKR');
await E("closeSheet()");
// bank match leaves out cash accounts
const bm=await E("bmAccs('2026-12').map(a=>a.name).join()");ok(!/Cash PKR/.test(bm)&&/UBL/.test(bm)&&/Cash box/.test(bm),'bank match: cash accounts left out '+bm);
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
