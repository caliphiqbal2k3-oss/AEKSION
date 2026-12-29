const {chromium}=require('playwright');const fs=require('fs');const mock=fs.readFileSync(__dirname+'/mock2.js','utf8');const O=process.env.OUT;
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2},isMobile:true,hasTouch:true});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(String(e)));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+__dirname+'/../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();await p.waitForTimeout(500);
// 1: column missing -> setup link, letter button
ok(await p.$('.avabtn span, .gv-pav:not(:has(img))')!==null,'letter shown when no photo');
await (async()=>{if(!(await p.$('[data-act=profile]'))){await p.click('.avabtn');await p.waitForSelector('[data-act=profile]')}await p.click('[data-act=profile]')})();await p.waitForTimeout(250);
ok(await p.$('[data-act=pf-photo-setup]')!==null,'setup link when column missing');
await p.click('[data-act=pf-photo-setup]');await p.waitForTimeout(200);
await p.click('[data-act=pf-photo-retry]');await p.waitForTimeout(500);
ok((await p.textContent('#pf-err')).includes('Not ready'),'retry says not ready without the column');
await p.click('[data-act=close]');await p.waitForTimeout(200);
// 2: column exists
await p.evaluate(()=>{window.__db.settings[0].avatar=null});
await p.evaluate(()=>window.__testHooks.ev('loadAll()'));await p.waitForTimeout(300);
await p.evaluate(()=>window.__testHooks.ev('render()'));await p.waitForTimeout(200);
await (async()=>{if(!(await p.$('[data-act=profile]'))){await p.click('.avabtn');await p.waitForSelector('[data-act=profile]')}await p.click('[data-act=profile]')})();await p.waitForTimeout(250);
ok(await p.$('#pf-photo')!==null,'choose photo shown when column exists');
// 3: save a photo
const url=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,128,128);g.addColorStop(0,'#1d3b5a');g.addColorStop(1,'#e0a93a');x.fillStyle=g;x.fillRect(0,0,128,128);x.fillStyle='#fff';x.beginPath();x.arc(64,50,22,0,7);x.fill();x.fillRect(30,82,68,46);return c.toDataURL('image/jpeg',.82)});
await p.evaluate(u=>window.__testHooks.ev('savePhoto('+JSON.stringify(u)+')'),url);await p.waitForTimeout(700);
ok(await p.$('.avabtn img, .gv-pav img')!==null,'photo shows in header button');
ok((await p.evaluate(()=>window.__db.settings[0].avatar||'')).startsWith('data:image/jpeg'),'photo saved in settings row');
await p.evaluate(()=>window.__testHooks.ev('loadAll()'));await p.waitForTimeout(300);await p.evaluate(()=>window.__testHooks.ev('render()'));await p.waitForTimeout(200);
ok(await p.$('.avabtn img, .gv-pav img')!==null,'photo survives a reload from the database');
if(O)await p.screenshot({path:O+'/photo-home.png'});
await (async()=>{if(!(await p.$('[data-act=profile]'))){await p.click('.avabtn');await p.waitForSelector('[data-act=profile]')}await p.click('[data-act=profile]')})();await p.waitForTimeout(250);
ok(await p.$('.prof-ava img')!==null,'photo in Profile sheet');ok(await p.$('[data-act=pf-photo-clear]')!==null,'Remove button shown');
if(O)await p.screenshot({path:O+'/photo-sheet.png'});
await p.click('[data-act=pf-photo-clear]');await p.waitForTimeout(700);
ok(await p.$('.avabtn img, .gv-pav img')===null&&await p.$('.avabtn span, .gv-pav:not(:has(img))')!==null,'removing brings the letter back');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
console.log(fails?'FAILED':'ALL PASS');await b.close();process.exit(fails?1:0)})();
