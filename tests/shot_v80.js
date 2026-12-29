const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();
for(const theme of ['light','dark']){
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,colorScheme:theme});const p=await ctx.newPage();
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
// a sample photo
const url=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,256,256);g.addColorStop(0,'#1d3b5a');g.addColorStop(1,'#e0a93a');x.fillStyle=g;x.fillRect(0,0,256,256);x.fillStyle='#fff';x.beginPath();x.arc(128,100,44,0,7);x.fill();x.fillRect(60,164,136,92);return c.toDataURL('image/jpeg',.9)});
await E("S.settings.avatar="+JSON.stringify(url)+";render()");
// pretend iPhone status-bar strip (47px) with the time and battery
await p.addStyleTag({content:'body{padding-top:47px!important}.pagehead.fixhead{margin-top:calc(-18px - 47px)!important;padding-top:55px!important}#fakesb{position:fixed;top:0;left:0;right:0;height:47px;z-index:99;display:flex;justify-content:space-between;align-items:center;padding:6px 32px 0;font:600 16px -apple-system,Arial;pointer-events:none;color:'+(theme==='dark'?'#fff':'#000')+'}'});
await p.evaluate(()=>{const d=document.createElement('div');d.id='fakesb';d.innerHTML='<span>4:29</span><span>▮▮▮ 40</span>';document.body.appendChild(d)});
for(const v of ['home','activity','plan','wealth']){
 await E("S.view='"+v+"';render()");await p.evaluate(()=>{document.getElementById('app').style.minHeight='2400px';window.scrollTo(0,0)});await p.waitForTimeout(250);
 await p.screenshot({path:dir+'out/v80_'+theme+'_'+v+'_top.png',clip:{x:0,y:0,width:390,height:300}});
 await p.evaluate(()=>window.scrollTo(0,400));await p.waitForTimeout(200);
 await p.screenshot({path:dir+'out/v80_'+theme+'_'+v+'_scrolled.png',clip:{x:0,y:0,width:390,height:300}});
}
await ctx.close()}
await b.close()})();
