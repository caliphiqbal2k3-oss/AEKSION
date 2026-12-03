const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
const SH=process.env.SHOTS||'';let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const rgb=h=>{const n=parseInt(h.slice(1),16);return `rgb(${n>>16}, ${n>>8&255}, ${n&255})`};
(async()=>{const b=await chromium.launch();
for(const scheme of ['light','dark']){
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:SH?2:1,hasTouch:true,isMobile:true},colorScheme:scheme});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(String(e)));
await p.clock.install({time:new Date('2026-12-03T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:SH?'window.__testHooks={dirham:true};window.__dirhamOn=true;':'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.waitForSelector('#loginform');
await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
for(const [name,spent,col] of [['ontrack',100,'#FFD36A'],['low',210,'#D97732'],['over',270,'#E85D5D']]){
 await p.evaluate(([sp])=>window.__testHooks.ev("S.settings.allowance={'2026-12':250};S.tx=S.tx.filter(function(t){return t.id!=='zz1'});S.tx.push({id:'zz1',date:today(),amount_base:"+sp+",amount:"+sp+",kind:'expense',category_id:null,account_id:(S.accounts[0]||{}).id});render()"),[spent]);
 await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{var c=document.querySelector('.card.allow');var q=s=>getComputedStyle(c.querySelector(s));return {bar:q('.al-bar i').backgroundColor,num:q('.al-num').color,ico:q('.al-ic').color,dec:q('.al-lab b').color,track:q('.al-bar').backgroundColor,border:q('.al-lab').color,w:c.getBoundingClientRect().width,msg:c.querySelector('.al-msg').textContent,pencil:!!c.querySelector('.al-chg svg')}});
 ok(r.bar===rgb(col),scheme+' '+name+' bar '+r.bar);ok(r.num===rgb(col),scheme+' '+name+' number');ok(r.ico===rgb(col),scheme+' '+name+' icon');ok(r.dec===rgb('#FFD36A'),'December gold');ok(r.track===rgb('#2A4560'),'track stays');ok(r.pencil,'pencil icon');
 console.log('   msg:',r.msg.slice(0,90));
 if(SH){const el=await p.$('.card.allow');await el.screenshot({path:`${SH}/allow-${scheme}-${name}.png`})}}
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),scheme+' no sideways scroll');
ok(p.errs.length===0,'no page errors '+p.errs.join(';'));await ctx.close()}
if(fails){console.log(fails+' FAILED');process.exit(1)}else console.log('ALL OK');await b.close()})();
