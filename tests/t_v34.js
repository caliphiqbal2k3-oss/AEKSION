const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','4000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
for(const v of ['home','activity','plan','wealth','settings']){await p.evaluate(v=>{document.querySelector('[data-go='+v+']')&&document.querySelector('[data-go='+v+']').click()},v);await p.waitForTimeout(250);
 const n=await p.evaluate(()=>[...document.querySelectorAll('button,a,[role=button]')].filter(e=>!(e.getAttribute('aria-label')||'').trim()&&!(e.textContent||'').trim()).length);ok(n===0,v+': every icon-only button has a name');}
await p.evaluate(()=>document.querySelector('[data-go=home]').click());await p.waitForTimeout(250);await p.evaluate(()=>document.querySelector('[data-go=settings]').click());await p.waitForTimeout(300);
await p.click('[data-act=textsize][data-v=larger]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.documentElement.style.zoom==='1.25'),'Largest sets zoom 1.25');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'no sideways scroll at Largest (settings)');
await p.screenshot({path:dir+'out/v34-settings-largest.png'});
for(const v of ['home','activity','plan','wealth']){await p.evaluate(v=>document.querySelector('[data-go='+v+']').click(),v);await p.waitForTimeout(250);ok(await p.evaluate(()=>{window.scrollTo(200,0);const x=window.scrollX;window.scrollTo(0,0);return x===0}),'no sideways scroll at Largest: '+v)}
await p.screenshot({path:dir+'out/v34-wealth-largest.png'});
await p.evaluate(()=>document.querySelector('[data-go=home]').click());await p.screenshot({path:dir+'out/v34-home-largest.png'});
await p.evaluate(()=>document.querySelector('[data-go=home]').click());await p.evaluate(()=>document.querySelector('[data-go=settings]').click());await p.click('[data-act=textsize][data-v=normal]');ok(await p.evaluate(()=>document.documentElement.style.zoom===''),'Normal resets');
ok(errs.length===0,'no page errors '+errs.join('|'));console.log(fails?'FAILS '+fails:'ALL OK');await b.close()})();
