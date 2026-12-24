// v141: SENTRA-style crop screen: full screen, rounded outline that follows the photo, 3x magnifier, rotate, use whole photo
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT,sh=n=>'/home/claude/shots/v141_'+n+'_'+LOOK+'.png';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:false})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-24.141','version');
await E("S.cardsOk=true;S.cards=S.cards||[];wlLib()");await p.waitForTimeout(300);
await p.setInputFiles('#wl-file','/tmp/cardphoto.jpg');await p.waitForSelector('#wl-crop .wl-h',{timeout:5000});await p.waitForTimeout(300);
ok(!!(await p.$('#wl-crop'))&&(await p.$eval('#wl-crop',e=>{var r=e.getBoundingClientRect();return r.width>=389&&r.height>=843})),'crop opens full screen');
ok((await p.$$eval('#wl-cmask path',a=>a.length))===3&&(await p.$eval('#wl-cmask path:nth-child(3)',e=>(e.getAttribute('d').match(/L/g)||[]).length))>30,'outline is the rounded card shape (many points), not 4 straight lines');
// rings stay inside the screen with room around
const hs=await p.$$eval('#wl-stage .wl-h',a=>a.map(e=>{var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}));
ok(hs.every(h=>h[0]>=20&&h[0]<=370),'rings have room at the sides '+JSON.stringify(hs));
// drag a corner: magnifier shows
await E("S.wlCrop.q=[[160,190],[1020,110],[1060,640],[200,720]];wlCropDraw()");
const h0=await p.$eval('#wl-stage .wl-h[data-i="1"]',e=>{var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
await p.mouse.move(h0[0]-10,h0[1]+10);await p.mouse.down();await p.mouse.move(h0[0]-4,h0[1]+16,{steps:4});await p.waitForTimeout(150);
ok(!(await p.$eval('#wl-loupe',e=>e.hidden)),'magnifier shows while dragging');
if(SHOT)await p.screenshot({path:sh('crop_drag')});
await p.mouse.up();await p.waitForTimeout(100);ok(await p.$eval('#wl-loupe',e=>e.hidden),'magnifier hides after');
if(SHOT)await p.screenshot({path:sh('crop')});
// rotate
const w0=await E("S.wlCrop.c.width"),h1=await E("S.wlCrop.c.height");await p.click('[data-act=wl-crop-rot]');await p.waitForTimeout(200);
ok((await E("S.wlCrop.c.width"))===h1&&(await E("S.wlCrop.c.width"))!==w0,'rotate turns the photo');
await p.click('[data-act=wl-crop-rot]');await p.click('[data-act=wl-crop-rot]');await p.click('[data-act=wl-crop-rot]');await p.waitForTimeout(200);
await E("S.wlCrop.q=[[160,190],[1020,110],[1060,640],[200,720]];wlCropDraw()");
await p.click('#wl-crop-use');await p.waitForSelector('#wl-name',{timeout:8000});ok(!(await p.$('#wl-crop')),'Use this: crop closes, name step opens');
// cancel
await E("wlLib()");await p.waitForTimeout(200);await p.setInputFiles('#wl-file','/tmp/cardphoto.jpg');await p.waitForSelector('#wl-crop');
await p.click('[data-act=wl-crop-cancel]');await p.waitForTimeout(200);ok(!(await p.$('#wl-crop'))&&!S_null(await E("S.wlCrop")),'Cancel closes the crop');
// use whole photo after rotate
await E("wlLib()");await p.waitForTimeout(200);await p.setInputFiles('#wl-file','/tmp/cardphoto.jpg');await p.waitForSelector('#wl-crop');
await p.click('[data-act=wl-crop-rot]');await p.click('[data-act=wl-crop-skip]');await p.waitForSelector('#wl-name',{timeout:8000});ok(!(await p.$('#wl-crop')),'Use whole photo works');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
function S_null(v){return v!==null&&v!==undefined}
