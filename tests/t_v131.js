// v131: Gemini reads unclear bank texts (key on this phone only); PKR amounts shown in PKR
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let calls=0,lastBody='',mode='good';
await p.route(/generativelanguage\.googleapis\.com/,async r=>{calls++;lastBody=r.request().postData()||'';
  if(mode==='bad')return r.fulfill({status:400,contentType:'application/json',body:'{"error":{"message":"API key not valid. Please pass a valid API key."}}'});
  if(mode==='quota')return r.fulfill({status:429,contentType:'application/json',body:'{"error":{"message":"Quota exceeded for this project"}}'});
  if(mode==='nomodel'&&r.request().url().includes('gemini-flash-latest'))return r.fulfill({status:404,contentType:'application/json',body:'{"error":{"message":"models/gemini-flash-latest is not found"}}'});
  const prompt=JSON.parse(lastBody).contents[0].parts[0].text;let ans;
  if(prompt.includes('TEST PERSON'))ans=[{i:0,dir:'in',amount:10,currency:'AED',kind:'repaid',person:'Test Person'}];
  else{ans=[];const ls=prompt.split('Messages:\n')[1].split('\n');ls.forEach((l,i)=>{if(l.includes('Basit'))ans.push({i,dir:'in',amount:40,currency:'AED',kind:'repaid',person:'Sohail Khan',bank:'e& money'});else if(l.includes('OTP'))ans.push({i,dir:'none',amount:null,currency:null,kind:'other'})})}
  r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(ans)}]}}]})})});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;window.__cardsOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-31.188','version');
await E(`(async function(){var a=S.accounts[0];await updateRow('accounts',a.id,{card_last4:'4321'});await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:10000,sort:2,card_last4:'5568'}]);
  await insertRows('loans',[{person:'Sohail Khan',direction:'lent',amount:100,date:'2026-12-01',account_id:a.id,note:''}]);await loadAll();render()})()`);await p.waitForTimeout(300);
const now=Date.now(),iso=m=>new Date(now-m*6e4).toISOString();
await p.evaluate(([a,b2,c])=>{const D=window.__db,u=D.accounts[0].user_id,mk=(id,o)=>Object.assign({id:id,user_id:u,status:'new',source:'sms',created_at:new Date().toISOString(),ref:'sms-'+id},o);
  D.captured_payments.push(mk('g1',{amount:40,merchant:'e& money: AED 40.00 Basit sent this on behalf of Sohail',card:'e& money',paid_at:a,direction:'ask',hint:'unclear',body:'e& money: AED 40.00 Basit sent this on behalf of Sohail. New balance: 340.00'}),
    mk('g2',{amount:null,merchant:'Your OTP is 4455 for Rs 900',card:'',paid_at:b2,direction:'out',hint:'debit',body:'Your OTP is 4455 for Rs 900 payment. Do not share.'}),
    mk('g3',{amount:1200,merchant:'Sent to Ali Khan',card:'UBL 5568',paid_at:c,direction:'out',hint:'sent',currency:'PKR'}))},[iso(30),iso(20),iso(10)]);
// settings: Read with AI
await E("capLoad().then(function(){S.view='settings';render()})");
ok(!!(await p.waitForSelector('[data-act=ai-set]',{timeout:8000}).catch(()=>null)),'Read with AI button in Captured payments');
await E("capLoad().then(function(){S.capInOk=true;S.capV=25;openCap()})");await p.waitForTimeout(500);
ok(calls===0,'no key: nothing is sent to Gemini');
await E("openAiSet()");await p.waitForTimeout(200);
let t=await p.textContent('#sheet');ok(t.includes('Off.')&&t.includes('Privacy')&&t.includes('this phone'),'setup explains privacy and that the key stays on the phone');
if(SHOT){await p.screenshot({path:'/home/claude/shots/v131_settings_'+LOOK+'.png'})}
mode='bad';await p.fill('#ai-key','WRONG');await p.click('[data-act=ai-save]');await p.waitForTimeout(400);
ok((await p.textContent('#ai-msg')).includes('refused the key')&&!(await E("aiKey()")),'a wrong key is refused and not saved');
ok(!(await p.$eval('[data-act=ai-save]',e=>e.disabled)),'Save button usable again after a failed test');
mode='quota';await p.fill('#ai-key','KEY9');await p.click('[data-act=ai-save]');await p.waitForTimeout(600);
ok((await p.textContent('#ai-msg')).includes('Google said')&&(await p.textContent('#ai-msg')).includes('Quota exceeded'),'shows what Google said');
mode='nomodel';await p.fill('#ai-key','KEY123');await p.click('[data-act=ai-save]');await p.waitForTimeout(400);
ok((await E("aiKey()"))==='KEY123'&&(await p.textContent('#sheet')).includes('On.'),'a working key is tested and saved');
ok((await E("localStorage.getItem('aek-gemini-model')"))==='gemini-3.8-flash','when the first model is missing it tries the next and remembers it');mode='good';
ok((await p.textContent('#toast')).includes('Gemini is on'),'confirms it is on');
// To review: Gemini reads the two unclear ones in one go
calls=0;await E("capLoad().then(function(){S.capInOk=true;S.capV=25;openCap()})");await p.waitForTimeout(900);
ok(calls===1,'one request for the unclear texts: '+calls);
const sent=JSON.parse(lastBody).contents[0].parts[0].text;ok(sent.includes('Basit')&&sent.includes('OTP')&&!sent.includes('Ali Khan'),'only the unclear texts are sent (not the clear UBL one)');
t=await p.textContent('#sheet');
ok(t.includes('read by Gemini'),'card says read by Gemini');
ok(await p.getAttribute('[data-act=cap-kind][data-id=g1][data-v=repaid]','aria-pressed')==='true','Gemini answer: money in, Loan repaid to me');
ok(!t.includes('OTP')&&t.includes('Set aside by Gemini (1)'),'code text leaves To review by itself (v158)');
ok(/PKR\s?1,200|Rs\s?1,200/.test(t),'PKR amount shown in PKR: '+((t.match(/(PKR|Rs)[^0-9]{0,3}1,200/)||[''])[0]));
if(SHOT){await p.screenshot({path:'/home/claude/shots/v131_review_'+LOOK+'.png'});const el=await p.$('[data-act=cap-go][data-id=g1]');const card=await el.evaluateHandle(e=>e.closest('.cap-item'));await card.screenshot({path:'/home/claude/shots/v131_card_'+LOOK+'.png'})}
await p.click('[data-act=cap-go][data-id=g1]');await p.waitForTimeout(400);
ok((await p.inputValue('#pp-amt'))==='40'&&(await p.textContent('#sheet')).includes('Sohail Khan'),'Accept opens Sohail\'s payment with 40');
// answers are kept: opening again asks nothing new
calls=0;await E("openCap()");await p.waitForTimeout(500);ok(calls===0,'answers kept on this phone, no new request');
// remove key
await E("openAiSet()");await p.click('[data-act=ai-off]');await p.waitForTimeout(200);ok(!(await E("aiKey()")),'Remove key works');
ok(await E("V25_SQL.indexOf('select 25')>0&&V25_SQL.indexOf('PKR')>0"),'setup script 21 in the app');
ok(fs.readFileSync(dir+'../database/31-whole-word-fee.sql','utf8')===await E('V25_SQL'),'app script matches database/21');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
