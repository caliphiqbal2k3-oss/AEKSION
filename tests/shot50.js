const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();
for(const [name,w,h,dark] of [['lap',1280,800,false],['lapdark',1280,800,true],['phone',390,844,false]]){
const ctx=await b.newContext({viewport:{width:w,height:h},colorScheme:dark?'dark':'light',deviceScaleFactor:1});const p=await ctx.newPage();
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();await p.waitForTimeout(400);
await p.screenshot({path:dir+'out/v50-'+name+'-home.png'});
for(const v of ['activity','plan','history']){const el=await p.$('[data-go='+v+']');if(el){await el.click();await p.waitForTimeout(400);await p.screenshot({path:dir+'out/v50-'+name+'-'+v+'.png'})}}
await ctx.close()}
await b.close()})();
