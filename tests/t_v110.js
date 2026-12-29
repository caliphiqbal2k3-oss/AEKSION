// v110: a payment line with an unreadable amount is kept as "Amount missing", never dropped
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
const r=await E("JSON.stringify(capParse('2026-12-13T10:00:00+04:00|AED 12.50|Carrefour|Visa\\n2026-12-13T11:00:00+04:00||Starbucks|Visa\\nweird line').rows.map(function(x){return x.amount}))");
ok(r==='[12.5,null,null]','import file keeps unreadable lines with no amount (got '+r+')');
await E("S.capOk=true;S.cap=[{id:'c1',amount:null,merchant:'Starbucks',ref:'2026-12-13T11:00:00+04:00||Starbucks|Visa',paid_at:new Date().toISOString(),status:'new'}];openCap()");await p.waitForTimeout(300);
const t=await p.textContent('#sheet');ok(t.includes('Amount missing'),'review list shows Amount missing');ok(!(await p.$('[data-act=cap-split][data-id=c1]')),'no Split button without an amount');
await p.click('[data-act=cap-accept][data-id=c1]');await p.waitForSelector('#f-amount');ok((await p.inputValue('#f-amount'))==='','Accept opens the form with the amount empty to fill in');
ok(errs.length===0,'no page errors '+errs.join('|'));await b.close();if(fails){console.log('FAIL t_v110.js');process.exit(1)}console.log('ALL OK')})();
