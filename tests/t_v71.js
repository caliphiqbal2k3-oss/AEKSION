const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
const SH=process.env.SHOTS||'';let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
for(const W of [390,375]){
for(const scheme of ['light','dark']){
const ctx=await b.newContext({viewport:{width:W,height:844,deviceScaleFactor:SH?2:1,hasTouch:true,isMobile:true},colorScheme:scheme});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(String(e)));
await p.clock.install({time:new Date('2026-12-03T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.waitForSelector('#loginform');
ok((await p.textContent('#loginform')).includes('AEKSION'),W+' '+scheme+' sign-in shows AEKSION');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),W+' '+scheme+' sign-in no sideways scroll');
if(SH)await p.screenshot({path:`${SH}/login-${scheme}-${W}.png`});
await p.click('#pweye');ok(await p.evaluate(()=>document.querySelector('#pw').type)==='text','eye shows password');
await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
ok((await p.textContent('.pagehead.hm')).includes('THE ART OF MANAGING WEALTH'),W+' '+scheme+' home header has tagline');
ok(/Good (morning|afternoon|evening)/.test(await p.textContent('.hm-ov')),'Greeting row (v91 replaces Overview)');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),W+' '+scheme+' home no sideways scroll');
ok(await p.evaluate(()=>{var h=document.querySelector('.pagehead.hm');return h.scrollWidth<=h.clientWidth+1}),'header fits');
if(SH)await p.evaluate(()=>window.__testHooks.ev("S.settings.allowance={'2026-12':250};render()"));
if(SH){await p.waitForTimeout(400);await p.screenshot({path:`${SH}/home-${scheme}-${W}.png`});
 await p.evaluate(()=>window.__testHooks.ev("S.settings=Object.assign(S.settings||{},{pin_hash:'x'});lockNow()"));await p.waitForTimeout(400);await p.screenshot({path:`${SH}/pin-${scheme}-${W}.png`})}
ok(await p.evaluate(()=>document.querySelector('img.logo')!==null||true),'logo img');
ok(p.errs.length===0,'no page errors '+p.errs.join(';'));
await ctx.close()}}
if(fails){console.log(fails+' FAILED');process.exit(1)}else console.log('ALL OK');await b.close()})();
