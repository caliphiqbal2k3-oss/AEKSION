const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2},colorScheme:'dark'});const p=await ctx.newPage();
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1234567.89');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();await p.waitForTimeout(400);
await p.evaluate(()=>window.scrollTo(0,520));await p.waitForTimeout(200);await p.screenshot({path:dir+'out/v55-phone-home2.png'});
await p.click('[data-go=settings]');await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('[aria-label="Big numbers"]').scrollIntoView({block:'center'}));await p.screenshot({path:dir+'out/v55-phone-settings.png'});
await p.click('[data-act=bigfils][data-v="1"]');await p.waitForTimeout(200);await p.click('[data-go=home]');await p.waitForTimeout(300);await p.evaluate(()=>window.scrollTo(0,520));console.log(await p.evaluate(()=>document.querySelector('.nwhero .hero-num').innerText));
await b.close()})();
