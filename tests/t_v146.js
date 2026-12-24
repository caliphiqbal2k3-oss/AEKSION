// v146: wallet in sections AED, PKR (accounts total, total with cash) and Cash
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;window.__cardsOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
const SHOT=process.env.SHOT,LK=process.env.LOOK||'navy';
ok(await E('APP_VERSION')==='2026-12-24.146','version');
await E(`(async function(){await insertRows('accounts',[{name:'ADIB',kind:'bank',currency:'AED',opening_balance:224.4,sort:2},{name:'UBL',kind:'bank',currency:'PKR',opening_balance:45082,sort:3},{name:'SadaPay',kind:'wallet',currency:'PKR',opening_balance:131,sort:4},{name:'Cash AED',kind:'cash',currency:'AED',opening_balance:40,sort:5},{name:'Cash PKR',kind:'cash',currency:'PKR',opening_balance:3000,sort:6}]);await loadAll();S.pkOk=true;render()})()`);await p.waitForTimeout(300);
await E("wlOpen()");await p.waitForTimeout(600);
const secs=await p.$$eval('#sheet .wl-sec',a=>a.map(e=>e.textContent));ok(secs.join()==='AED,PKR,Cash,Overall','sections AED, PKR, Cash, Overall '+secs);
const t=(await p.textContent('#sheet')).replace(/\s+/g,' ');
ok(/Total in accounts\s*AED\s?524\.40\s*Total with cash\s*AED\s?564\.40/.test(t),'AED: in accounts 524.40 (e& 300 + ADIB 224.40), with cash 564.40 '+t.slice(0,400));
ok(/Total in accounts\s*PKR\s?45,213\s*Total with cash\s*PKR\s?48,213/.test(t),'PKR: in accounts 45,213, with cash 48,213');
ok(/Cash\s*AED\s?40\.00 · PKR\s?3,000/.test(t),'Cash section: both currencies');
const order=await p.$$eval('#sheet .wl-big',a=>a.map(e=>e.getAttribute('aria-label').split(',')[0]));ok(order.join()==='ADIB,e& money,Cash AED,UBL,SadaPay,Cash PKR,Cash AED,Cash PKR'||order.join()==='e& money,ADIB,Cash AED,UBL,SadaPay,Cash PKR,Cash AED,Cash PKR','order: banks, wallets, cash; cash repeated in Cash '+order);
if(SHOT){for(const [i,y] of [[0,0],[1,1500],[2,3000]]){await p.evaluate(y=>{document.getElementById('sheet').scrollTop=y},y);await p.waitForTimeout(150);await p.screenshot({path:'/home/claude/shots/v146_wallet'+i+'_'+LK+'.png'})}}

if(SHOT){const du='data:image/jpeg;base64,'+require('fs').readFileSync('/tmp/teal.jpg').toString('base64');
  await E(`(async function(){var u=S.accounts.find(a=>a.name==='UBL'),c=S.accounts.find(a=>a.name==='Cash AED');S.cards=S.cards||[];S.cards.push({id:'d1',name:'T',image:'${du}',bal:{x:30,y:40,c:'white',s:'m'}},{id:'d2',name:'T2',image:'${du}',bal:{x:30,y:40,c:'white',s:'m'}});u.card_design='d1';c.card_design='d2';closeSheet()})()`);await p.waitForTimeout(400);
  await E("wlOpen()");await p.waitForTimeout(600);const el=await p.$('#sheet .wl-big[aria-label^="UBL"]');await el.scrollIntoViewIfNeeded();await el.screenshot({path:'/home/claude/shots/v146_pkrcard_'+LK+'.png'});
  const e2=await p.$('#sheet .wl-big[aria-label^="Cash AED"]');await e2.screenshot({path:'/home/claude/shots/v146_aedcard_'+LK+'.png'})}
await E("closeSheet()");await p.waitForTimeout(400);await E("locSet('pk')");await p.waitForTimeout(500);
await E("wlOpen()");await p.waitForTimeout(500);ok((await p.$$eval('#sheet .wl-sec',a=>a.map(e=>e.textContent))).join()==='PKR,AED,Cash,Overall','Pakistan mode: PKR first');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
