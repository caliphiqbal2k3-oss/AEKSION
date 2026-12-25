// v134: Settings top line: Version · Check, becomes New version ready · Update; Last payment counts bank texts; Read with AI row
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;window.__cardsOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-25.150','version');
await p.evaluate(()=>{const D=window.__db,u=D.accounts[0].user_id;D.captured_payments.push({id:'s1',user_id:u,status:'accepted',source:'sms',merchant:'Super Bonanza Hyper Market',amount:60.76,paid_at:new Date().toISOString(),created_at:new Date().toISOString(),ref:'s1',direction:'out',hint:'card'})});
await E("capLoad().then(function(){S.view='settings';render()})");await p.waitForSelector('.gv-upd');await p.waitForTimeout(300);
const order=await p.evaluate(()=>{const a=[...document.querySelectorAll('#app .card')];return [a.findIndex(c=>c.classList.contains('gv-prof')),a.findIndex(c=>c.classList.contains('gv-upd'))]});
ok(order[0]===0&&order[1]===1,'version line right under the profile card '+order);
ok((await p.textContent('.gv-upd')).includes('2026-12-25.150')&&!!(await p.$('.gv-upd [data-act=check-update]')),'shows Version and a Check button');
ok(!(await p.$$('[data-act=check-update]')).slice(1).length,'Check for updates is not repeated lower down');
ok(!!(await p.$('[data-act=health]')),'Health check still in the App card');
ok((await p.textContent('#caplast')).includes('Super Bonanza')&&(await p.textContent('#caplast')).includes('from bank text'),'Last payment counts bank texts');
ok(await p.$eval('[data-act=ai-set]',e=>e.classList.contains('gv-srow')),'Read with AI is a row like Shortcut and import');
if(SHOT){await p.screenshot({path:'/home/claude/shots/v134_top_'+LOOK+'.png'})}
await E("S.updateReady='2026-12-25.135';render()");await p.waitForTimeout(300);
ok((await p.textContent('.gv-upd')).includes('A new version is ready')&&!!(await p.$('.gv-upd [data-act=apply-update]')),'same line turns into New version ready · Update');
ok((await p.$$('[data-act=apply-update]')).length===1,'no second banner in Settings');
if(SHOT){await p.screenshot({path:'/home/claude/shots/v134_ready_'+LOOK+'.png'})}
await E("S.view='home';render()");await p.waitForTimeout(300);
ok(!!(await p.$('.note.info [data-act=apply-update]')),'Home still shows the update banner (option A)');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
