const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();
for(const th of ['light','dark']){
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,colorScheme:th});const p=await ctx.newPage();
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
await E("openTx()");await p.waitForSelector('#f-amount');await p.fill('#f-amount','50');const c1=await p.$$eval('[data-act=pick-cat]',b=>b.map(x=>x.dataset.id));await p.click('[data-act=pick-cat][data-id="'+c1[0]+'"]');await p.fill('#f-desc','Rice and chicken');
await p.click('[data-act=mx-add]');await p.waitForSelector('#f-xa0');await p.fill('#f-xa0','20');const xo=await p.$$eval('#f-xc0 option',o=>o.map(x=>x.value).filter(Boolean));await p.selectOption('#f-xc0',xo[1]);await p.fill('#f-xd0','Shampoo');
await p.click('[data-act=mx-add]');await p.waitForSelector('#f-xa1');await p.fill('#f-xa1','15');await p.selectOption('#f-xc1',xo[3]);await p.fill('#f-xd1','Phone case');await p.waitForTimeout(200);
await p.evaluate(()=>{document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+20&&getComputedStyle(e).overflowY!='visible')e.scrollTop=e.scrollHeight})});await p.evaluate(()=>document.activeElement&&document.activeElement.blur());await p.waitForTimeout(200);
await p.screenshot({path:'/home/claude/v81b_'+th+'.png'});await ctx.close()}
await b.close()})();
