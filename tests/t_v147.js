// v147: wallet tabs All, AED, PKR, Cash (tap or swipe)
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark',hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;window.__cardsOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
const SHOT=process.env.SHOT,LK=process.env.LOOK||'navy';
ok(await E('APP_VERSION')==='2026-12-24.147','version');
await E(`(async function(){await insertRows('accounts',[{name:'ADIB',kind:'bank',currency:'AED',opening_balance:224.4,sort:2},{name:'UBL',kind:'bank',currency:'PKR',opening_balance:45082,sort:3},{name:'SadaPay',kind:'wallet',currency:'PKR',opening_balance:131,sort:4},{name:'Cash AED',kind:'cash',currency:'AED',opening_balance:40,sort:5},{name:'Cash PKR',kind:'cash',currency:'PKR',opening_balance:3000,sort:6}]);await loadAll();S.pkOk=true;render()})()`);await p.waitForTimeout(300);
await E("wlOpen()");await p.waitForTimeout(600);
const tabs=async()=>await p.$$eval('#sheet .wl-tabs button',a=>a.map(e=>e.textContent+(e.getAttribute('aria-pressed')==='true'?'*':'')));
ok((await tabs()).join()==='All*,AED,PKR,Cash','tabs All, AED, PKR, Cash; opens on All '+(await tabs()));
const names=async()=>await p.$$eval('#wl-pane .wl-big',a=>a.map(e=>e.getAttribute('aria-label').split(',')[0]).join());
ok((await names())==='ADIB,e& money,Cash AED,UBL,SadaPay,Cash PKR'||(await names())==='e& money,ADIB,Cash AED,UBL,SadaPay,Cash PKR','All: every card once, AED first '+(await names()));
const t0=(await p.textContent('#sheet')).replace(/\s+/g,' ');ok(/Overall/.test(t0)&&/Cash in hand/.test(t0),'Overall box under the tab');
if(SHOT){await p.screenshot({path:'/home/claude/shots/v147_all_'+LK+'.png'})}
await p.click('#sheet [data-act=wl-tab][data-v=AED]');await p.waitForTimeout(200);
let t=(await p.textContent('#wl-pane')).replace(/\s+/g,' ');
ok(/Total in accounts\s*AED\s?524\.40\s*Total with cash\s*AED\s?564\.40/.test(t)&&!/UBL/.test(t),'AED tab: AED cards only, both totals '+t.slice(-120));
await p.click('#sheet [data-act=wl-tab][data-v=PKR]');await p.waitForTimeout(200);t=(await p.textContent('#wl-pane')).replace(/\s+/g,' ');
ok(/Total in accounts\s*PKR\s?45,213\s*Total with cash\s*PKR\s?48,213/.test(t)&&!/ADIB/.test(t),'PKR tab');
if(SHOT){await p.evaluate(()=>{document.getElementById('sheet').scrollTop=0});await p.screenshot({path:'/home/claude/shots/v147_pkr_'+LK+'.png'})}
await p.click('#sheet [data-act=wl-tab][data-v=cash]');await p.waitForTimeout(200);t=(await p.textContent('#wl-pane')).replace(/\s+/g,' ');
ok(/Cash AED\s*AED\s?40\.00/.test(t)&&/Cash PKR\s*PKR\s?3,000/.test(t)&&(await names())==='Cash AED,Cash PKR','Cash tab: both cash cards and a total each');
// swipe: from Cash (last) swipe right goes back to PKR
await p.evaluate(()=>{const el=document.querySelector('#wl-pane');const T=(x)=>new Touch({identifier:1,target:el,clientX:x,clientY:300});el.dispatchEvent(new TouchEvent('touchstart',{touches:[T(100)],changedTouches:[T(100)],bubbles:true}));el.dispatchEvent(new TouchEvent('touchend',{touches:[],changedTouches:[T(260)],bubbles:true}))});await p.waitForTimeout(200);
ok((await tabs()).join()==='All,AED,PKR*,Cash','swipe right: back to PKR');
await p.evaluate(()=>{const el=document.querySelector('#wl-pane');const T=(x)=>new Touch({identifier:1,target:el,clientX:x,clientY:300});el.dispatchEvent(new TouchEvent('touchstart',{touches:[T(300)],changedTouches:[T(300)],bubbles:true}));el.dispatchEvent(new TouchEvent('touchend',{touches:[],changedTouches:[T(120)],bubbles:true}))});await p.waitForTimeout(200);
ok((await tabs()).join()==='All,AED,PKR,Cash*','swipe left: on to Cash');
if(SHOT){const du='data:image/jpeg;base64,'+require('fs').readFileSync('/tmp/teal.jpg').toString('base64');
  await E(`(async function(){var u=S.accounts.find(a=>a.name==='UBL'),c=S.accounts.find(a=>a.name==='Cash AED');S.cards=S.cards||[];S.cards.push({id:'d1',name:'T',image:'${du}',bal:{x:30,y:40,c:'white',s:'m'}},{id:'d2',name:'T2',image:'${du}',bal:{x:30,y:40,c:'white',s:'m'}});u.card_design='d1';c.card_design='d2';closeSheet()})()`);await p.waitForTimeout(400);
  await E("wlOpen()");await p.waitForTimeout(600);const el=await p.$('#sheet .wl-big[aria-label^="UBL"]');await el.scrollIntoViewIfNeeded();await el.screenshot({path:'/home/claude/shots/v146_pkrcard_'+LK+'.png'});
  const e2=await p.$('#sheet .wl-big[aria-label^="Cash AED"]');await e2.screenshot({path:'/home/claude/shots/v146_aedcard_'+LK+'.png'})}
await E("closeSheet()");await p.waitForTimeout(400);await E("locSet('pk')");await p.waitForTimeout(500);
await E("wlOpen()");await p.waitForTimeout(500);ok((await tabs()).join().replace('*','').startsWith('All,PKR,AED,Cash'),'Pakistan mode: PKR tab before AED');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
