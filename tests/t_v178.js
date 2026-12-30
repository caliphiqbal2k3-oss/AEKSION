// v178: a bank the app does not know: Gemini's title and type count, your own name is a move, and the card asks when the app and Gemini disagree
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' -> '+JSON.stringify(x)));if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b0=await chromium.launch();const p=await (await b0.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,colorScheme:LOOK==='white'?'light':'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-30T12:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
await p.addInitScript({content:'window.__testHooks={dirham:'+!!SHOT+'};window.__capOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','ADIB');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c),T=()=>p.evaluate(()=>document.getElementById('sheet').innerText),A=()=>p.evaluate(()=>document.getElementById('app').innerText),W=ms=>p.waitForTimeout(ms||400);
const shot=async(n,sel)=>{if(!SHOT)return;await p.clock.runFor(4000);await W(300);if(sel)await p.evaluate(s=>{const e=document.querySelector(s);if(e)e.scrollIntoView({block:'center'})},sel);await W(150);await p.screenshot({path:SHOT+'/'+LOOK+'-'+n+'.png'})},click=async s=>{await p.click(s);await W(250)};
const mk=async(name,cur,open,kind)=>{await E('openAccount(null)');await W(150);await p.fill('#a-name',name);await p.selectOption('#a-cur',cur);await p.fill('#a-open',String(open));if(kind)await p.selectOption('#a-kind',kind);await click('[data-act=save-acc]');await W(300);return E(`S.accounts.find(a=>a.name==='${name}').id`)};
const ub=await mk('UBL','PKR',0),sp=await mk('SadaPay','PKR',0),cash=await mk('Cash PKR','PKR',9000,'cash'),us=await mk('Dollar card','USD',100),ad=await E("S.accounts.find(a=>a.name==='ADIB').id");
await E('(async function(){S.pkOk=true;var m=Object.assign({},allowMap());m["2026-12"]=1000;m["PKR:2026-12"]=20000;await saveSettings({allowance:m});render()})()');await W();


const zed=await mk('Zed','AED',500);await E("capOwnName=function(c){return /test person/i.test(c&&c.merchant||'')}");
const set=async(rows,ai)=>{await E(`(function(){var r=${JSON.stringify(rows)}.map(x=>Object.assign({user_id:'user-1',currency:'AED',card:'',source:'sms',ref:x.id,status:'new',direction:'out',hint:'debit',merchant:'Account debit',body:'text',paid_at:'2026-12-30T10:02:00Z'},x));window.__db.captured_payments=r.map(x=>Object.assign({},x));S.capOk=true;S.capInOk=true;S.capV=25;S.cap=r;S.capKind={};S.capLink={};localStorage.setItem('aek-capdir','{}');localStorage.setItem('aek-ai',JSON.stringify(${JSON.stringify(ai)}));openCap()})()`);await W(300)};
const kind=()=>E("capKindOf(S.cap[0])"),on=async v=>(await p.getAttribute(`[data-act=cap-kind][data-v=${v}]`,'aria-pressed'))==='true';
const feed={id:'a1',amount:85.70,merchant:'Minimum balance fee',hint:'fee',direction:'ask',body:'We have received your request to transfer AED 85.70 to Test Person. Your feedback matters.'};
await set([feed],{a1:{dir:'out',kind:'sent',person:'Test Person',what:'',bank:'Zed',amount:85.70,currency:'AED'}});let t=await T();ok(/Sent to Test Person/.test(t)&&!/balance fee/i.test(t)&&await on('own'),'his text: Gemini title, and a move, not a fee or expense',t);
await set([{...feed,direction:'out'}],{a1:{dir:'out',kind:'sent',person:'Ali Khan',bank:'Zed'}});ok(/Sent to Ali Khan/.test(await T())&&await on('expense'),'sent to someone else stays an expense');
// the app and Gemini disagree
const cl={id:'b1',amount:85.70,merchant:'Money in',hint:'credit',direction:'in',body:'Your request to transfer AED 85.70 to Test Person is processed and the amount has been credited.'};
await set([cl],{b1:{dir:'out',kind:'sent',person:'Test Person',bank:'Zed'}});t=await T();ok(/read this as money in, but Gemini thinks it went out\. Which one/.test(t)&&(await p.$$('[data-act=cap-go]')).length===0,'disagree: asks, no Accept before the choice',t);await shot('31-ask');
await click('[data-act=cap-dir][data-v=out]');t=await T();ok(/Money out/.test(t)&&/Sent to Test Person/.test(t)&&await on('own'),'chose out: a move from Zed',t);await shot('32-chosen');await click('[data-act=cap-go]');ok(await p.inputValue('#f-acct')===zed&&await p.inputValue('#f-amount')==='85.7','form is a transfer out of Zed');await E('closeSheet()');
await set([cl],{b1:{dir:'out',kind:'sent',person:'Ali Khan',bank:'Zed'}});await click('[data-act=cap-dir][data-v=in]');t=await T();ok(/Money in/.test(t)&&/From Ali Khan/.test(t)&&await on('income'),'chose in: the title follows',t);
await E("S.cap=window.__db.captured_payments.map(x=>Object.assign({},x));openCap()");await W();t=await T();ok(/From Ali Khan/.test(t)&&!/Which one/.test(t),'the choice is remembered',t);
await set([{...cl,direction:'out',merchant:'Account debit'}],{b1:{dir:'in',kind:'income',person:'',what:'Cashback',bank:'Zed'}});ok(/read this as money out, but Gemini thinks it came in/.test(await T()),'the other way round');
// nothing else changes
await set([cl],{b1:{dir:'in',kind:'income',person:'Ali Khan',bank:'Zed'}});t=await T();ok(!/Which one/.test(t)&&/From Ali Khan/.test(t),'they agree: no question');
await set([{...cl,card:'ADIB 602'}],{b1:{dir:'out',kind:'sent',person:'Ali Khan',bank:'ADIB'}});t=await T();ok(!/Which one/.test(t)&&/Money in/.test(t),'a bank the app knows keeps the app\'s reading');
await set([cl],{});ok(!/Which one|Gemini/.test(await T()),'no answer from Gemini: as before');
await set([{...cl,merchant:'LULU',hint:'card',direction:'out'}],{b1:{dir:'out',kind:'purchase',person:'',what:'',bank:'Zed'}});t=await T();ok(/LULU/.test(t),'an empty Gemini title does not wipe the shop',t);
await set([{...feed,direction:'ask'}],{a1:{dir:'none'}});ok(/no money moved/.test(await T()),'no money moved: still says so');
await E('S.capV=24;openCap()');t=await T();ok(/feedback/.test(t)&&!/du Pay texts/.test(t)&&/Copy setup script/.test(t),'offers the new step');await shot('33-step');await E('S.capV=23;openCap()');ok(/du Pay texts/.test(await T()),'says du Pay too when that step was skipped');
await E("closeSheet();capShowSetup()");await W();t=await p.evaluate(()=>document.getElementById('sheet').textContent);ok(/every 30 minutes/.test(t)&&/That makes 48/.test(t)&&!/Upload on Wi-Fi/.test(t)&&/does not contain/.test(t),'setup guide: every 30 minutes, no Wi-Fi automation');
ok(await E('V25_SQL')===fs.readFileSync(dir+'../database/31-whole-word-fee.sql','utf8'),'script matches the file');
ok(errs.length===0,'no page errors',errs);console.log(fails?fails+' failed':'all ok');await b0.close();process.exit(fails?1:0)})().catch(e=>{console.log('FAIL crashed '+e.message.slice(0,600));process.exit(1)});
