// v135: Monthly bank match: Skip this month / Undo skip (synced with settings)
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-24T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__v99On=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-24.136','version');
await p.evaluate(()=>{const D=window.__db;D.accounts[0].created_at='2026-11-01T00:00:00Z';D.settings[0].allowance=D.settings[0].allowance||{'2026-12':1500}});
await E("loadAll().then(function(){return v99Load()}).then(function(){S.view='settings';render()})");await p.waitForSelector('#bmcard');await p.waitForTimeout(200);
let t=await p.textContent('#bmcard');ok(t.includes('November')&&t.includes('Not matched yet'),'November not matched yet');
ok(!!(await p.$('[data-act=mt-skip][data-m="2026-11"]')),'Skip this month button');
await p.click('[data-act=mt-skip]');await p.waitForTimeout(400);
t=await p.textContent('#bmcard');ok(t.includes('Skipped')&&!!(await p.$('[data-act=mt-unskip]')),'shows Skipped and Undo skip');
const al=await p.evaluate(()=>window.__db.settings[0].allowance);ok(JSON.stringify(al._bm_skip)==='["2026-11"]'&&al['2026-12']===1500,'saved with settings, allowance untouched');
ok((await E("allowFor('2026-12')"))===1500&&(await E("lastAllow()"))===1500,'allowance still reads right');
if(SHOT){const c=await p.$('#bmcard');await c.scrollIntoViewIfNeeded();await c.screenshot({path:'/home/claude/shots/v135_skipped_'+LOOK+'.png'})}
await p.click('[data-act=mt-unskip]');await p.waitForTimeout(400);
t=await p.textContent('#bmcard');ok(t.includes('Not matched yet'),'Undo skip brings it back');
if(SHOT){const c=await p.$('#bmcard');await c.screenshot({path:'/home/claude/shots/v135_open_'+LOOK+'.png'})}
await p.clock.setSystemTime(new Date('2027-01-02T10:00:00'));await E("render()");await p.waitForTimeout(200);
ok((await p.textContent('#bmcard')).includes('December'),'in January it asks about December');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
