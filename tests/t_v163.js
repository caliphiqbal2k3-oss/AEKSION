// v163: Zakat numbers: type a rate per currency, one total in AED, nothing saved or changed elsewhere
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' -> '+JSON.stringify(x)));if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,colorScheme:LOOK==='white'?'light':'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-27T12:00:00')});await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
await p.addInitScript({content:'window.__testHooks={dirham:'+!!SHOT+'};window.__capOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');ok(await p.inputValue('#o-cur')==='AED','first account starts on AED');
await p.fill('#o-name','ADIB');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c),W=ms=>p.waitForTimeout(ms||350),A=()=>p.evaluate(()=>document.getElementById('app').innerText),T=()=>p.evaluate(()=>document.getElementById('sheet').innerText);
const shot=async(n)=>{if(!SHOT)return;await W(400);await p.screenshot({path:SHOT+'/'+LOOK+'-'+n+'.png'})},tot=()=>p.innerText('#zk-tot').then(t=>t.replace(/\s+/g,' '));
await E('openZakat()');await W();ok(!(await p.$('#zk-card')),'AED only: no rate box');await E('closeSheet()');
await E(`(async function(){await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:50000,sort:2},{name:'Wise',kind:'wallet',currency:'USD',opening_balance:200,sort:3}]);
 await insertRows('loans',[{person:'Sohail Khan',direction:'lent',amount:100,date:'2026-12-10',note:null,currency:'PKR'},{person:'Adeel',direction:'borrowed',amount:3000,date:'2026-12-10',note:null,currency:'PKR'},{person:'Omar',direction:'borrowed',amount:1000,date:'2026-12-10',note:'[amana]',currency:'PKR'}]);await loadAll();S.pkOk=true;render()})()`);await W(500);
const before=await E("JSON.stringify([worth().netWorth,S.settings.rates])");await E('openZakat()');await W();let t=await T();
ok(/1 AED = how many PKR/.test(t)&&/1 USD = how many AED/.test(t),'asked the way each rate is known');ok(/AED only until you type a rate/.test(await tot())&&/1,000/.test(await tot()),'starts with AED only',await tot());
await p.fill('#zk-PKR','75.7');await W(100);const pk=await E("zkSums(zakatData()).find(function(x){return x.cur==='PKR'}).sum");ok(pk===50000+100-3000-1000,'PKR: owned + owed to you - you owe - amana = 46,100',pk);ok(/608\.98/.test(await p.innerText('#zko-PKR')),'PKR 46,100 / 75.7 = 608.98',await p.innerText('#zko-PKR'));ok(/1,608\.98/.test(await tot())&&/Without USD/.test(await tot()),'total says USD is not in yet',await tot());
await p.fill('#zk-USD','3.6725');await W(100);ok(/734\.50/.test(await p.innerText('#zko-USD'))&&/2,343\.48/.test(await tot())&&/every currency/.test(await tot()),'USD 200 x 3.6725 = 734.50, all 2,343.48',await tot());ok(await p.evaluate(()=>document.activeElement.id)==='zk-USD','typing keeps the cursor');
const tx=await E('zakatText()');ok(/1 AED = 75\.7 PKR/.test(tx)&&/1 USD = 3\.6725 AED/.test(tx)&&/All together: about AED 2,343\.48/.test(tx),'Copy numbers has rates and total',tx);
await p.evaluate(()=>document.getElementById('zk-card').scrollIntoView({block:'center'}));await shot('zakat');
for(const bad of ['0','abc','-5','']){await p.fill('#zk-USD',bad);await W(60);ok(/type the rate/.test(await p.innerText('#zko-USD'))&&/Without USD/.test(await tot()),'rate "'+bad+'" is ignored')}
await E('closeSheet()');await E('openZakat()');await W();ok(await p.inputValue('#zk-PKR')==='75.7','rate still there when opened again');ok(await E("JSON.stringify([worth().netWorth,S.settings.rates])")===before,'net worth and settings unchanged');ok(await p.evaluate(()=>{const s=document.getElementById('sheet');return s.scrollWidth<=s.clientWidth}),'fits the screen');
await E("locSet('pk')");await W(400);await E('openZakat()');await W();ok(/1,608\.98/.test(await tot()),'same in Pakistan mode');
ok(errs.length===0,'no page errors',errs);console.log(fails?fails+' failed':'all ok');await b.close();process.exit(fails?1:0)})();
