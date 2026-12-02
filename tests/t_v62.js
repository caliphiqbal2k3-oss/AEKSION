const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-02T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
await p.waitForTimeout(500);const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
const sheet=async()=>await p.evaluate(()=>(document.querySelector('#sheet')||document.body).innerText.replace(/\s+/g,' '));
// no held money: no held line in zakat
await E('openZakat()');await p.waitForTimeout(300);let t=await sheet();
ok(!/Held for others/.test(t),'zakat: no held line when nothing is held');await p.click('[data-act=close]');await p.waitForTimeout(200);
// hold 1000 as amana
await E('openLoanForm(null)');await p.waitForTimeout(250);await p.click('[data-act=l-dir][data-v=borrowed]');await p.check('#l-amana');await p.fill('#l-person','Hamad');await p.fill('#l-amt','1000');await p.click('[data-act=loan-save]');await p.waitForTimeout(500);
await E('openZakat()');await p.waitForTimeout(300);t=await sheet();
ok(/money in accounts.{0,12}5,000/i.test(t),'zakat: Money in accounts shows own money 5,000: '+t.slice(0,300));
ok(/Held for others \(not your money\)/.test(t)&&/-AED 1,000\.00|−AED 1,000\.00/.test(t),'zakat: deduction line for held money');
ok(/All you own.{0,6}AED 5,000\.00/.test(t),'zakat: All you own 5,000');
await p.click('[data-act=close]');await p.waitForTimeout(200);
// afford wording
await E('openAfford()');await p.waitForTimeout(300);await p.fill('#af-amt','5500');await p.waitForTimeout(300);
t=await p.evaluate(()=>document.querySelector('#af-out').innerText.replace(/\s+/g,' '));
ok(/No\./.test(t)&&/even if you used your funds/.test(t)&&/Your own money in accounts is AED 5,000/.test(t),'afford: new wording and own money 5,000: '+t);
ok(!/accounts hold/.test(t),'afford: old wording gone');
await p.fill('#af-amt','100');await p.waitForTimeout(300);t=await p.evaluate(()=>document.querySelector('#af-out').innerText.replace(/\s+/g,' '));ok(/Yes/.test(t),'afford: small purchase still yes');
ok(p.errs.length===0,'no page errors '+p.errs.join(';'));
console.log(fails?'FAILED '+fails:'ALL PASSED');await b.close();process.exit(fails?1:0)})();
