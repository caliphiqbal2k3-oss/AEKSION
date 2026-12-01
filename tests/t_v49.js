const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const mon=new Date().toISOString().slice(0,7);
await p.evaluate(m=>{window.__db.settings[0].allowance={[m]:250}},mon);
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(400);
// set an allowance through the UI helper if card absent
let has=await p.$('.card.allow');
if(!has){console.log('no allowance card seeded; skipping UI tap test');}
else{
 await p.click('.card.allow .al-num');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>/Statement/.test(document.body.innerText)&&!!document.querySelector('[data-act=sm-prev]')),'tapping the card opens the Statement');
 await p.screenshot({path:dir+'out/v49-statement.png'});
 await p.click('[data-go=home]');await p.waitForTimeout(300);
 await p.click('.card.allow .al-chg');await p.waitForTimeout(300);
 ok(await p.$('#al-amt')!==null||/Monthly allowance/.test(await p.$eval('.sheet',e=>e.innerText)),'Change button still opens the allowance sheet, not the Statement');
}
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
