// v130: smarter bank texts: "In or out?" when unsure, "landed in your account" from a friend who owes you starts on Loan repaid to me
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;window.__cardsOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-24.130','version');
await E(`(async function(){var a=S.accounts[0];await updateRow('accounts',a.id,{card_last4:'3451'});
  await insertRows('loans',[{person:'Salman Khan',direction:'lent',amount:50,date:'2026-12-01',account_id:a.id,note:''},{person:'Awais Ahmad',direction:'lent',amount:25,date:'2026-12-16',account_id:a.id,note:''}]);await loadAll();render()})()`);await p.waitForTimeout(300);
const now=Date.now(),iso=m=>new Date(now-m*6e4).toISOString();
await p.evaluate(([a,b2,c])=>{const D=window.__db,u=D.accounts[0].user_id,mk=(id,o)=>Object.assign({id:id,user_id:u,status:'new',source:'sms',created_at:new Date().toISOString(),ref:'sms-'+id},o);
  D.captured_payments.push(mk('sal',{amount:12,merchant:'From Salman Khan Muhammad Ibrahim',card:'e& money',paid_at:a,direction:'in',hint:'received',balance:211.77}),
    mk('ask',{amount:7,merchant:'e& money: AED 7.00 transaction on your wallet. New balance: 500.00',card:'e& money',paid_at:b2,direction:'ask',hint:'unclear',balance:500}),
    mk('unk',{amount:9,merchant:'From Zaid Noor',card:'e& money',paid_at:c,direction:'in',hint:'received'}))},[iso(30),iso(20),iso(10)]);
await E("capLoad().then(function(){S.capInOk=true;S.capV=20;openCap()})");await p.waitForTimeout(400);
let t=await p.textContent('#sheet');
ok(t.includes('In or out?')&&t.includes('could not tell'),'unclear text asks In or out?');
ok(!(await p.$('[data-act=cap-go][data-id=ask]')),'no Accept until you choose');
ok(await p.getAttribute('[data-act=cap-kind][data-id=sal][data-v=repaid]','aria-pressed')==='true','money from Salman (who owes you) starts on Loan repaid to me');
ok(await p.getAttribute('[data-act=cap-kind][data-id=unk][data-v=income]','aria-pressed')==='true','money from someone not in your loans starts on Income');
ok(!t.includes('One update for bank texts'),'no update note at version 20');
if(SHOT){await p.screenshot({path:'/home/claude/shots/v130_review_'+LOOK+'.png'})}
if(SHOT){const el=await p.$('[data-act=cap-go][data-id=sal]');const card=await el.evaluateHandle(e=>e.closest('.cap-item'));await card.scrollIntoViewIfNeeded();await card.screenshot({path:'/home/claude/shots/v130_salman_'+LOOK+'.png'})}
await p.click('[data-act=cap-dir][data-id=ask][data-v=in]');await p.waitForTimeout(300);
ok(await p.getAttribute('[data-act=cap-kind][data-id=ask][data-v=income]','aria-pressed')==='true','after Money in it shows the money-in choices');
ok((await E("JSON.parse(localStorage.getItem('aek-capdir')).ask"))==='in','choice kept on this phone');
// Accept on Salman goes straight to his Record payment with 12
await p.click('[data-act=cap-go][data-id=sal]');await p.waitForTimeout(400);
ok((await p.inputValue('#pp-amt'))==='12','opens Salman\'s payment with 12.00 filled in');
ok((await p.textContent('#sheet')).includes('Salman Khan'),'for Salman Khan');
// setup script
ok(await E("V20_SQL.indexOf('select 20')>0&&V20_SQL.indexOf('landed in your account')>0&&V20_SQL.indexOf(\"'ask'\")>0"),'setup script holds the new reader');
ok(fs.readFileSync(dir+'../database/20-smarter-bank-texts.sql','utf8')===await E('V20_SQL'),'app script matches database/20');
await E("S.capV=19;openCap()");await p.waitForTimeout(300);
ok((await p.textContent('#sheet')).includes('One update for bank texts is waiting'),'note shows while step 20 is missing');
if(SHOT){await p.screenshot({path:'/home/claude/shots/v130_note_'+LOOK+'.png'})}
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
