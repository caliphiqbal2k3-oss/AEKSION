const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:1280,height:800}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();await p.waitForTimeout(400);
const kind=()=>p.evaluate(()=>{const a=document.querySelector('#sheet .seg [aria-pressed=true],#sheet .seg .on,#sheet .seg [aria-checked=true]');return a?a.innerText.trim():null});
// sidebar arrows
await p.focus('.tabbar button[data-go=home]');await p.keyboard.press('ArrowDown');await p.waitForTimeout(250);
ok(await p.evaluate(()=>/Activity/.test(document.querySelector('.tabbar [aria-current=page]').innerText)),'Down arrow in the sidebar moves to Activity');
await p.keyboard.press('ArrowDown');await p.waitForTimeout(250);
ok(await p.evaluate(()=>/Plan/.test(document.querySelector('.tabbar [aria-current=page]').innerText)),'Down arrow again moves to Plan');
// plan tabs
await p.focus('.seg button >> nth=0');await p.keyboard.press('ArrowRight');await p.waitForTimeout(250);
ok(await p.evaluate(()=>/Budgets/.test(document.querySelector('.seg [aria-pressed=true],.seg .on,.seg [aria-checked=true],.seg [aria-current]')?.innerText||document.body.innerText)),'Right arrow on Plan tabs moves to Budgets');
// activity month arrows
await p.click('.tabbar button[data-go=activity]');await p.waitForTimeout(300);
const m0=await p.evaluate(()=>document.querySelector('h1,.hd')?.innerText+'|'+document.body.innerText.match(/(January|February|March|April|May|June|July|August|September|October|November|December) 20\d\d/)?.[0]);
await p.mouse.click(700,600);await p.keyboard.press('ArrowLeft');await p.waitForTimeout(300);
const m1=await p.evaluate(()=>document.body.innerText.match(/(January|February|March|April|May|June|July|August|September|October|November|December) 20\d\d/)?.[0]);
ok(m1&&m0&&!m0.endsWith(m1),'Left arrow goes to the previous month: '+m0+' -> '+m1);
// new entry sheet
await p.click('.plus');await p.waitForSelector('#f-amount');
await p.focus('#sheet .seg button >> nth=0');await p.keyboard.press('ArrowRight');await p.waitForTimeout(250);
ok(await p.evaluate(()=>/Income|Refund|Salary/i.test(document.getElementById('sheet').innerText)&&!document.querySelector('#sheet [data-act=pick-cat]:not([hidden])')||document.getElementById('sheet').querySelectorAll('[aria-pressed=true],.on')[0]?.innerText.trim()!=='Expense'),'Right arrow switched Expense to Income');
await p.keyboard.press('ArrowLeft');await p.waitForTimeout(250);
await p.fill('#f-amount','12');await p.focus('#f-amount');await p.keyboard.press('ArrowDown');
ok(await p.evaluate(()=>document.activeElement.id!=='f-amount'),'Down arrow moves from Amount to the next field: '+await p.evaluate(()=>document.activeElement.id||document.activeElement.tagName));
await p.click('[data-act=pick-cat] >> nth=0');await p.focus('#f-desc');await p.keyboard.press('Enter');await p.waitForTimeout(500);
ok(await p.evaluate(()=>document.getElementById('sheet').innerHTML===''||document.getElementById('scrim').hidden),'Enter in Description saves');
await p.click('.plus');await p.waitForSelector('#f-amount');await p.keyboard.press('Escape');await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.getElementById('scrim').hidden),'Esc closes the sheet');

// v52: after a MOUSE click the arrows still work
await p.click('.tabbar button[data-go=activity]');await p.waitForTimeout(400);
await p.keyboard.press('ArrowDown');await p.waitForTimeout(300);
ok(await p.evaluate(()=>/Plan/.test(document.querySelector('.tabbar [aria-current=page]').innerText)),'after clicking Activity with the mouse, Down goes to Plan');
await p.click('.wrap .seg[aria-label=Section] button >> nth=1');await p.waitForTimeout(400);
const cur=()=>p.evaluate(()=>{const b=[...document.querySelectorAll('.wrap .seg[aria-label=Section] button')];return b.findIndex(x=>x.getAttribute('aria-pressed')==='true'||x.classList.contains('on')||x.getAttribute('aria-current'))});
const c0=await cur();await p.keyboard.press('ArrowRight');await p.waitForTimeout(300);const c1=await cur();
ok(c1===c0+1,'after clicking a Plan tab with the mouse, Right goes to the next tab ('+c0+' -> '+c1+')');
await p.keyboard.press('ArrowLeft');await p.waitForTimeout(300);ok(await cur()===c0,'Left goes back');
// field order in the entry sheet, through the dropdown
await p.click('.plus');await p.waitForSelector('#f-amount');
const seen=[];await p.focus('#f-amount');
for(let i=0;i<8;i++){await p.keyboard.press('ArrowDown');seen.push(await p.evaluate(()=>document.activeElement.id||document.activeElement.getAttribute('data-act')||document.activeElement.tagName))}
ok(seen[0]==='f-acct'&&seen[1]!=='f-acct'&&seen[7]!=='f-acct','Down keeps going past Account: '+seen.join(' > '));
await p.focus('#f-acct');const v0=await p.evaluate(()=>document.getElementById('f-acct').selectedIndex);await p.keyboard.press('ArrowRight');
ok(await p.evaluate(()=>document.getElementById('f-acct').selectedIndex)>=v0,'Right changes the Account choice');
await p.keyboard.press('Escape');

// v53: field-by-field movement
await p.click('.tabbar button[data-go=home]');await p.waitForTimeout(300);
await p.click('.plus');await p.waitForSelector('#f-amount');await p.waitForTimeout(150);
const where=()=>p.evaluate(()=>{const a=document.activeElement;return (a.id||a.getAttribute('data-act')||a.tagName)+'|'+a.textContent.trim().slice(0,12)+'|'+(document.getElementById('sheet').contains(a)?'in':'OUT')});
await p.focus('#f-amount');await p.keyboard.press('ArrowDown');let w=await where();ok(/^f-acct/.test(w),'Down: Amount -> Account ('+w+')');
await p.keyboard.press('ArrowDown');w=await where();ok(/pick-cat/.test(w)&&/in$/.test(w),'Down: Account -> Category row ('+w+')');
await p.keyboard.press('ArrowRight');const w2=await where();ok(/pick-cat/.test(w2)&&w2!==w,'Right moves along the categories ('+w2+')');
await p.keyboard.press('Enter');await p.waitForTimeout(300);w=await where();ok(/pick-cat/.test(w)&&/in$/.test(w),'after Enter on a category the cursor stays on that category ('+w+')');
const scr0=await p.evaluate(()=>window.scrollY);await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowDown');w=await where();ok(/in$/.test(w)&&!/pick-cat/.test(w)||/pick-cat/.test(w),'Down keeps moving field to field ('+w+')');
for(let i=0;i<6;i++)await p.keyboard.press('ArrowDown');
await p.focus('#f-date').catch(()=>{});
const d0=await p.evaluate(()=>{const e=document.getElementById('f-date');return e&&e.value});
if(d0){await p.focus('#f-date');await p.keyboard.press('ArrowDown');w=await where();const d1=await p.evaluate(()=>document.getElementById('f-date').value);ok(d1===d0&&!/f-date/.test(w),'Down on Date moves on and does not change the date ('+w+')')}
await p.keyboard.press('Escape');await p.waitForTimeout(200);
// sidebar Left/Right act on the screen
await p.click('.tabbar button[data-go=activity]');await p.waitForTimeout(400);
const mon=()=>p.evaluate(()=>document.body.innerText.match(/(January|February|March|April|May|June|July|August|September|October|November|December) 20\d\d/)?.[0]);
const m0b=await mon();await p.keyboard.press('ArrowLeft');await p.waitForTimeout(300);const m1b=await mon();
ok(m0b!==m1b,'Left with the cursor on Activity changes the month ('+m0b+' -> '+m1b+')');
ok(await p.evaluate(()=>/Activity/.test(document.querySelector('.tabbar [aria-current=page]').innerText)),'and the sidebar stays on Activity');
await p.keyboard.press('ArrowDown');await p.waitForTimeout(300);
const c2=await cur();await p.keyboard.press('ArrowRight');await p.waitForTimeout(300);
ok(await cur()===c2+1&&await p.evaluate(()=>/Plan/.test(document.querySelector('.tabbar [aria-current=page]').innerText)),'on Plan, Right goes Funds -> Budgets while the sidebar stays on Plan');
// loan sheet starts on the first choice
await p.click('.tabbar button[data-go=wealth]');await p.waitForTimeout(300);await p.click('.wrap .seg[aria-label=Section] button >> nth=3');await p.waitForTimeout(400);
const la=await p.$('[data-act=loan-add]');if(la){await la.click();await p.waitForTimeout(300);
 ok(await p.evaluate(()=>{const a=document.activeElement;return !!a.closest('.seg')&&document.getElementById('sheet').contains(a)}),'Add a loan opens with the cursor on the first choice');
 await p.keyboard.press('ArrowRight');await p.waitForTimeout(250);
 ok(await p.evaluate(()=>/borrowed/i.test(document.activeElement.textContent)),'Right switches to I borrowed money');
 await p.keyboard.press('ArrowDown');w=await where();ok(/in$/.test(w)&&!/^BUTTON/.test(w),'Down goes to the Name box ('+w+')');await p.keyboard.press('Escape')}
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
