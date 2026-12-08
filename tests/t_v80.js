const {chromium}=require('playwright');const fs=require('fs');const mock=fs.readFileSync(__dirname+'/mock2.js','utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await ctx.newPage();
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+__dirname+'/../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();await p.waitForTimeout(400);
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-09.103','version is .80');
for(const v of ['home','activity','plan','wealth']){
 await E("S.view='"+v+"';render()");await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(150);
 const r=await p.evaluate(()=>{const e=document.querySelector('#app .pagehead');const c=getComputedStyle(e);const a=e.querySelector('.avabtn');return {fixed:e.classList.contains('fixhead'),pos:c.position,bg:c.backgroundColor,sh:c.boxShadow,av:a?a.getBoundingClientRect().width:0}});
 ok(r.fixed&&r.pos==='sticky',v+': header is a fixed bar');
 ok(r.sh.indexOf(r.bg)===0,v+': side areas use the page colour, not grey ('+r.sh+')');
 ok(v==='activity'?r.av===0:r.av===40,v+': photo button is 40 wide, gold ring (v91) ('+r.av+')');
 await p.evaluate(()=>{document.getElementById('app').style.minHeight='3000px';window.scrollTo(0,600)});await p.waitForTimeout(150);
 const t=await p.evaluate(()=>document.querySelector('#app .pagehead').getBoundingClientRect().top);ok(Math.abs(t)<2,v+': header stays at top while scrolling ('+t+')');
}
await E("S.view='settings';render()");await p.waitForTimeout(100);
ok(!(await p.evaluate(()=>document.querySelector('#app .pagehead').classList.contains('fixhead'))),'settings header is not fixed');
ok(fs.readFileSync(__dirname+'/../src/js/21zzzzzzzz-v78-profile-photo.js','utf8').includes('z=256'),'new photos saved at 256 px');
await b.close();process.exit(fail?1:0)})();
