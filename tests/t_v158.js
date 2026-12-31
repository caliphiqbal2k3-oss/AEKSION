// v158: texts where Gemini says no money moved leave To review by themselves (Put back); du Pay matched by name
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' -> '+JSON.stringify(x)));if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,colorScheme:LOOK==='white'?'light':'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let calls=0,lastBody='',mode='good';
await p.route(/generativelanguage\.googleapis\.com/,async r=>{calls++;lastBody=r.request().postData()||'';
  if(mode==='bad')return r.fulfill({status:400,contentType:'application/json',body:'{"error":{"message":"API key not valid. Please pass a valid API key."}}'});
  if(mode==='quota')return r.fulfill({status:429,contentType:'application/json',body:'{"error":{"message":"Quota exceeded for this project"}}'});
  if(mode==='nomodel'&&r.request().url().includes('gemini-flash-latest'))return r.fulfill({status:404,contentType:'application/json',body:'{"error":{"message":"models/gemini-flash-latest is not found"}}'});
  if(mode==='off')return r.abort();
  const prompt=JSON.parse(lastBody).contents[0].parts[0].text,ls=prompt.split('Messages:\n')[1].split('\n'),ans=ls.map((l,i)=>/limits|digital card|OTP/.test(l)?{i,dir:'none',amount:null}:/bonus/.test(l)?{i,dir:'in',amount:10,currency:'AED',kind:'income',what:'welcome bonus',bank:'du Pay'}:/spent/.test(l)?{i,dir:'none',amount:null}:{i,dir:'out',amount:5,currency:'AED',kind:'purchase',bank:'du Pay',what:'Shop'});
  r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(ans)}]}}]})})});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={dirham:'+!!SHOT+'};window.__capOn=true;window.__cardsOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-31.183','version');

const T=()=>p.evaluate(()=>document.getElementById('sheet').innerText),W=ms=>p.waitForTimeout(ms||600),st=id=>p.evaluate(i=>{const r=window.__db.captured_payments.find(x=>x.id===i);return r.status+'/'+r.hint},id);
const shot=async n=>{if(SHOT){await W(500);await p.screenshot({path:SHOT+'/'+LOOK+'-'+n+'.png'})}};
await E(`(async function(){await updateRow('accounts',S.accounts[0].id,{card_last4:'4321'});await insertRows('accounts',[{name:'duPay',kind:'wallet',currency:'AED',opening_balance:0,sort:2},{name:'Pay cash',kind:'cash',currency:'AED',opening_balance:0,sort:3}]);await loadAll();render()})()`);await W(300);
const now=Date.now();let n=0;const add=(id,o)=>p.evaluate(([id,o,at])=>{const D=window.__db;D.captured_payments.push(Object.assign({id,user_id:D.accounts[0].user_id,status:'new',source:'sms',created_at:at,paid_at:at,ref:'sms-'+id,card:'',currency:'AED',balance:null},o))},[id,o,new Date(now-(60-(n+=5))*6e4).toISOString()]);
const LIM="For a smooth payment experience on du Pay, kindly note the maximum limits for the following transactions: Adding funds via bank account- Daily limit: AED 25,000";
await add('lim',{amount:25000,merchant:LIM.slice(0,100),direction:'ask',hint:'unclear',body:LIM});
await add('bon',{amount:10,merchant:'Money in',direction:'in',hint:'credit',body:'We have credited a welcome bonus of AED 10 to your du Pay account.'});
await add('buy',{amount:30,merchant:'Lulu',card:'e& money 4321',direction:'out',hint:'card'});
await add('wal',{amount:null,merchant:'Some shop',source:'shortcut',direction:'out',hint:null,paid_at:new Date(now-9*36e5).toISOString()});
// no key: nothing is set aside
const load="capLoad().then(function(){S.capInOk=true;S.capV=25;render()})";
await E(load);await W();ok(calls===0&&await E('S.cap.length')===4,'no key: all four wait, nothing sent');
await E("openCap()");await W();ok(!(await T()).includes('Set aside'),'no Set aside button when empty');await p.click('#sheet [data-act=close]');
// key on, no internet: quiet, still waiting, and asked again later
await E("localStorage.setItem('aek-gemini-key','K')");mode='off';await E(load);await W();ok(await E('S.cap.length')===4,'Gemini not reachable: texts keep waiting');ok(!/Gemini/.test(await p.textContent('#toast')||''),'no error pop-up in the background');
// background: set aside without opening To review, Home count drops
mode='good';calls=0;await E("S.view='home'");await E(load);await W(900);
ok(calls===1&&await E('S.cap.length')===3,'limits text set aside by itself in the background');ok(await st('lim')==='declined/ai-none','kept in the database as set aside');
ok(/3 payments to review/.test(await p.textContent('#app')),'Home counts three, not four');
ok(await E('S.accounts.find(a=>a.name==="duPay").opening_balance')==0&&await E('S.tx.length')===0,'nothing recorded');
// du Pay matched by name
await E('openCap()');await W();let t=await T();ok(/Account:\s*duPay/.test(t),'bonus goes to the duPay account',t);ok(!/25,000/.test(t)&&/Set aside by Gemini \(1\)/.test(t),'limits text gone, button at the bottom');ok(/Lulu/.test(t)&&/Some shop/.test(t),'clear payment and Wallet tap stay');
await p.evaluate(()=>{const s=document.getElementById('sheet');s.scrollTop=s.scrollHeight});await shot('review');
const mt=await E(`JSON.stringify(['du Pay','du Pay 9912','duPay','Apple Pay','Visa Debit','','ADIB 789'].map(function(x){var a=acc(capMatch({card:x}));return a?a.name:''}))`);ok(mt===JSON.stringify(['duPay','duPay','duPay','','','','']),'only du Pay texts match duPay: '+mt);
ok(await E(`acc(capMatch({card:'',body:'You paid AED 5 with du Pay'})).name`)==='duPay','matched from the text itself');ok(await E(`capMatch({card:'',body:'Your payment is due. Pay now'})`)==='','"due. Pay" is not du Pay');
await p.evaluate(()=>{window.__db.accounts.find(a=>a.name==='duPay').name='du Pay wallet'});await E('loadAll()');ok((await E(`acc(capMatch({card:'du Pay'})).name`))==='du Pay wallet','also when the account is called du Pay wallet');
// the list, put back
await p.click('[data-act=ai-aside]');await W();t=await T();ok(/Set aside by Gemini/.test(t)&&/maximum limits/.test(t)&&/Put back/.test(t),'list shows the text');await shot('aside');
await p.click('#sheet [data-act=cap-open]');await W();ok(/To review/.test(await T()),'Back works');await p.click('[data-act=ai-aside]');await W();await p.click('[data-act=ai-back][data-id=lim]');await W();
t=await T();ok(/25,000/.test(t)&&/Money out/.test(t)&&!/Set aside/.test(t),'put back asks In or out again');ok(await st('lim')==='new/ai-back','saved as put back');calls=0;await E(load);await W(900);ok(await E("S.cap.some(c=>c.id==='lim')")&&calls===0,'never set aside again');
// after a reload on another phone (no saved answers) it still stays
await E("localStorage.removeItem('aek-ai');S.aiTried={}");await E(load);await W(900);ok(await E("S.cap.some(c=>c.id==='lim')"),'stays on another phone too');
// a choice you made yourself wins
await add('mine',{amount:7,merchant:'You spent AED 7',direction:'ask',hint:'unclear',body:'You spent AED 7 at X'});await E("localStorage.setItem('aek-capdir',JSON.stringify({mine:'out'}))");await E(load);await W(900);ok(await E("S.cap.some(c=>c.id==='mine')"),'your own In / Out choice is never overruled');
// new text while To review is open; decline and accept still work
await add('otp',{amount:null,merchant:'OTP',direction:'out',hint:'debit',body:'Your OTP is 1234 for du Pay'});await E("capLoad().then(function(){S.capInOk=true;S.capV=25;openCap()})");await W(1000);t=await T();ok(!/1234/.test(t)&&/Set aside by Gemini \(1\)/.test(t),'set aside while To review is open');
await p.click('[data-act=cap-decline][data-id=lim]');await W();ok(await st('lim')==='declined/ai-back'&&/Set aside by Gemini \(1\)/.test(await T()),'Decline still works and is not listed as set aside');
await p.click('[data-act=cap-go][data-id=bon]');await W();ok(await p.inputValue('#f-amount')==='10','Accept opens the bonus with 10');const ch=await p.evaluate(()=>{const e=document.getElementById('f-acct');return e?(e.options?e.options[e.selectedIndex].text:e.outerHTML.slice(0,200)):'none'});ok(ch.indexOf('du Pay wallet')===0,'with du Pay chosen',ch);await p.click('#sheet [data-act=close]');
// more than ten unclear texts are all read
for(let i=0;i<13;i++)await add('m'+i,{amount:null,merchant:'OTP',direction:'out',hint:'debit',body:'OTP '+i+' code'});await E(load);await W(1600);ok(await E("S.cap.filter(c=>/^m/.test(c.id)&&c.id!=='mine').length")===0,'more than ten at once are all set aside');
// saving refused: the text stays with the old advice
await add('keep',{amount:null,merchant:'OTP',direction:'out',hint:'debit',body:'OTP keep'});await p.evaluate(()=>{const f=window.__db});await E("window.__oldF=sb.from;sb.from=function(t){var q=window.__oldF(t);if(t==='captured_payments'){var u=q.update;q.update=function(x){q=u.call(q,x);q.run=function(){return {data:null,error:{message:'no'}}};return q}}return q};void 0");await E(load);await W(900);ok(await E("S.cap.some(c=>c.id==='keep')"),'if it cannot be saved, the text stays');await E("sb.from=window.__oldF;void 0");
await E('openAiSet()');ok(/leave To review on their own/.test(await T()),'settings text explains it');
ok(!errs.length,'no page errors '+errs.join('|'));await b.close();console.log(fails?fails+' failed':'all ok');process.exit(fails?1:0)})();
