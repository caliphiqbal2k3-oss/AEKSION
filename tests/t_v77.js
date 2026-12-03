const {chromium}=require('playwright');const fs=require('fs');const mock=fs.readFileSync(__dirname+'/mock2.js','utf8');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++}else{fail++;console.log('FAIL',m)}};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await ctx.newPage();
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file:///home/claude/finance/index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();await p.waitForTimeout(500);
const pt=await p.evaluate(()=>getComputedStyle(document.querySelector('.pagehead.hm')).paddingTop);
ok(pt==='26px','home header is 26px lower: '+pt);
console.log(fail?'FAILED':'ALL PASS');await b.close();process.exit(fail?1:0)})();
