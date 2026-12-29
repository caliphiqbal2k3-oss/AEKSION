const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();
for(const th of ['light','dark']){
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,colorScheme:th});const p=await ctx.newPage();
await p.clock.install({time:new Date('2026-12-03T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
await p.evaluate(()=>{const d=window.__db;const uid=d.accounts[0].user_id;d.captured_payments.push({id:'m1',user_id:uid,amount:100,merchant:'Carrefour',card:'Main',paid_at:'2026-12-03T09:30:00+04:00',source:'shortcut',ref:'rm1',status:'new',created_at:'2026-12-03T09:31:00Z'})});
await E("capLoad().then(function(){openCap()})");await p.waitForSelector('[data-act=cap-split][data-id=m1]');await p.click('[data-act=cap-split][data-id=m1]');await p.waitForSelector('#cs-spend');
const opts=await p.$$eval('#cs-cat option',o=>o.map(x=>x.value).filter(Boolean));
await p.fill('#cs-spend','60');await p.selectOption('#cs-cat',opts[0]);await p.fill('#cs-note','Groceries');
await p.click('[data-act=cs-addspend]');await p.waitForSelector('#cs-spend1');await p.fill('#cs-spend1','40');await p.selectOption('#cs-cat1',opts[1]);await p.fill('#cs-note1','Soap and cleaning');
await p.waitForTimeout(300);
const sh=await p.$('#sheet')||await p.$('.sheet');
await p.evaluate(()=>{const s=document.querySelector('#sheet .body, #sheet, .sheet');if(s)s.scrollTop=0});
await p.screenshot({path:dir+'out/v81_'+th+'_1.png'});
await p.evaluate(()=>{document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+20&&getComputedStyle(e).overflowY!='visible')e.scrollTop=e.scrollHeight})});await p.waitForTimeout(200);
await p.screenshot({path:dir+'out/v81_'+th+'_2.png'});
await ctx.close()}
await b.close()})();
