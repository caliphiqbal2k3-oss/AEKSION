// v111: bank-text copies matched with Wallet copies, so each payment shows once
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
const r=JSON.parse(await E(`JSON.stringify(capPairs([
 {id:'w1',source:'shortcut',amount:4,paid_at:'2026-12-13T18:00:50Z',status:'new'},{id:'s1',source:'sms',amount:4,paid_at:'2026-12-13T18:00:48Z',status:'new'},
 {id:'w2',source:'shortcut',amount:null,paid_at:'2026-12-13T18:05:00Z',status:'new'},{id:'s2',source:'sms',amount:1,paid_at:'2026-12-13T18:04:18Z',status:'new'},
 {id:'s3',source:'sms',amount:30,paid_at:'2026-12-13T10:00:00Z',status:'new'},
 {id:'w4',source:'shortcut',amount:12,paid_at:'2026-12-13T09:00:00Z',status:'accepted'},{id:'s4',source:'sms',amount:12,paid_at:'2026-12-13T09:03:00Z',status:'new'},
 {id:'w5',source:'shortcut',amount:7,paid_at:'2026-12-13T08:00:00Z',status:'new'},{id:'s5',source:'sms',amount:7,paid_at:'2026-12-13T08:40:00Z',status:'new'}]))`));
ok(r.drop.indexOf('s1')>=0&&r.conf.w1,'same amount within minutes: bank text copy dropped, Wallet one marked confirmed');
ok(r.drop.indexOf('w2')>=0&&r.conf.s2,'Wallet line with no amount replaced by the bank text');
ok(r.drop.indexOf('s3')<0,'bank text with no Wallet match stays (the backup route)');
ok(r.drop.indexOf('s4')>=0,'bank text for a payment already accepted is dropped');
ok(r.drop.indexOf('s5')<0&&r.drop.indexOf('w5')<0,'40 minutes apart = two different payments');
await E("S.capOk=true;S.capConf={x1:1};S.cap=[{id:'x1',source:'shortcut',amount:4,merchant:'Sample Olive Cafe',card:'e& money',paid_at:new Date().toISOString(),status:'new'},{id:'x2',source:'sms',amount:30,merchant:'DAHAYAT',card:'ADIB 789',paid_at:new Date().toISOString(),status:'new'}];openCap()");await p.waitForTimeout(300);
const t=await p.textContent('#sheet');ok(t.includes('also confirmed by bank text')&&t.includes('from bank text'),'review list labels both');
await E("capLoad()");await p.waitForTimeout(500);ok(errs.length===0,'no page errors '+errs.join('|'));
await b.close();if(fails){console.log('FAIL t_v111.js');process.exit(1)}console.log('ALL OK')})();
