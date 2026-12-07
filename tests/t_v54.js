const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
for(const [nm,vp] of [['laptop',{width:1280,height:800}],['phone',{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true}]]){
const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();await p.waitForTimeout(400);
ok(await p.evaluate(()=>document.querySelector('.avabtn')&&document.querySelector('.avabtn').innerText.trim()==='A'),nm+': profile icon shows the first letter of the email');
await p.screenshot({path:dir+'out/v54-'+nm+'-home.png'});
await p.click('.avabtn');await p.waitForSelector('.gv-prof');await p.click('.gv-prof');await p.waitForSelector('#pf-name');
ok(await p.evaluate(()=>/a@b\.c/.test(document.getElementById('sheet').innerText)&&/App version/.test(document.getElementById('sheet').innerText)),nm+': profile shows email and details');
await p.screenshot({path:dir+'out/v54-'+nm+'-profile.png'});
await p.fill('#pf-name','Test');await p.focus('#pf-name');await p.keyboard.press('Enter');await p.waitForTimeout(400);
ok(await p.evaluate(()=>(document.querySelector('.avabtn')||document.querySelector('.gv-pav')).innerText.trim()==='T'),nm+': after saving the name "Test" the icon shows T');
await p.waitForSelector('.gv-prof');await p.click('.gv-prof');await p.waitForSelector('#pf-name');ok(await p.evaluate(()=>document.getElementById('pf-name').value==='Test'),nm+': the name is remembered');await p.keyboard.press('Escape');
if(nm==='laptop'){await p.click('.plus');await p.waitForSelector('#f-amount');await p.waitForTimeout(200);
ok(await p.evaluate(()=>/Expense/.test(document.activeElement.textContent)&&!!document.activeElement.closest('.seg')),'New entry opens with the cursor on Expense');
await p.keyboard.press('ArrowRight');await p.waitForTimeout(250);ok(await p.evaluate(()=>/Income/.test(document.activeElement.textContent)),'Right goes to Income');
await p.keyboard.press('ArrowDown');ok(await p.evaluate(()=>document.activeElement.id==='f-amount'||document.activeElement.tagName==='BUTTON'),'Down moves on')}
ok(p.errs.length===0,nm+': no page errors '+p.errs.join('|'));await ctx.close()}
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
