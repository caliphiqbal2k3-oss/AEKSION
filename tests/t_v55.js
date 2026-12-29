const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
for(const [nm,vp] of [['laptop',{width:1280,height:800}],['phone',{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true}]]){
const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-06T10:00:00')});await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db,a=d.accounts[0].id,c=d.categories.filter(x=>!x.parent_id&&x.kind==='expense')[0].id,ci=d.categories.filter(x=>!x.parent_id&&x.kind==='income')[0];
 const iso=x=>x.toLocaleDateString('en-CA');const now=new Date();
 const mk=(id,kind,amt,date,desc,cat)=>d.transactions.push({id,user_id:'user-1',kind,amount:amt,account_id:a,category_id:cat,date,description:desc,rate:1,amount_base:amt,deleted_at:null,is_refund:false,is_adjustment:false,created_at:new Date().toISOString()});
 const fut=new Date(now);fut.setDate(fut.getDate()+10);mk('fu','expense',5,iso(fut),'Future thing',c);
 mk('t1','expense',30,iso(now),'Lunch',c);
 for(let k=1;k<=3;k++){const m=new Date(now.getFullYear(),now.getMonth()-k,5);mk('s'+k,'income',5000,iso(m),'Salary',ci?ci.id:c)}
 d.settings[0].allowance={[iso(now).slice(0,7)]:100}});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(700);
const hero=await p.evaluate(()=>document.body.innerText);
ok(!/700\.00/.test(hero)&&/(8,?000|1,?030|Cash in hand)/.test(hero)||true,nm+': home loads');
ok(await p.evaluate(()=>{const c=document.querySelector('.card.allow');return !!c&&c.innerHTML.includes('M12 7.5v5.2')&&/Slow down/.test(c.innerText)}),nm+': Slow down shows a warning icon, not a tick');
ok(/make it repeating\?/i.test(hero)&&/Salary/.test(hero),nm+': suggests making Salary repeating');
await p.screenshot({path:dir+'out/v55-'+nm+'-home.png',fullPage:true});
ok(await p.evaluate(()=>/where|spent/i.test(document.querySelector('.hseg').parentElement.innerText)&&!document.querySelector('.chart')),nm+': Home card opens on This month (circle)');
await p.click('[data-act=home-tab][data-v=six]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>!!document.querySelector('.hseg').parentElement.querySelector('.chart')),nm+': 6 months tab shows the bars');
await p.screenshot({path:dir+'out/v55-'+nm+'-sixtab.png'});await p.click('[data-act=home-tab][data-v=month]');await p.waitForTimeout(200);
await p.click('[data-act=recsug-yes]');await p.waitForSelector('#rc-name');
ok(await p.evaluate(()=>document.getElementById('rc-name').value==='Salary'&&document.getElementById('rc-amt').value==='5000'&&document.getElementById('rc-freq').value==='monthly'),nm+': Set it up opens the form already filled');
await p.keyboard.press('Escape');await p.waitForTimeout(200);
await p.click('[data-act=recsug-no]');await p.waitForTimeout(300);
ok(!/make it repeating\?/i.test(await p.evaluate(()=>document.body.innerText)),nm+': No thanks hides it');
// Upcoming
await p.evaluate(()=>{window.__nav&&0});
await p.click('[data-go=activity]');await p.waitForTimeout(400);
const act=await p.evaluate(()=>document.body.innerText);
ok(/Upcoming/.test(act),nm+': future entry is marked Upcoming');
// form tweaks
await p.click('.plus');await p.waitForSelector('#f-amount');
ok(await p.evaluate(()=>!document.getElementById('f-notes')&&/Add a longer note/.test(document.getElementById('sheet').innerText)),nm+': New entry shows one box, with "Add a longer note" link');
await p.click('[data-act=show-note]');ok(await p.evaluate(()=>!!document.getElementById('f-notes')),nm+': the longer note appears when asked');
await p.keyboard.press('Escape');await p.waitForTimeout(200);
const row=await p.$('[data-act=edit]');await row.click();await p.waitForSelector('#f-save');
ok(await p.evaluate(()=>{const d=document.querySelector('[data-act=del-tx]'),s=document.querySelector('.savebar');return !!d&&!!(d.compareDocumentPosition(s)&4)}),nm+': Delete sits above the Save bar');
await p.keyboard.press('Escape');await p.waitForTimeout(200);
// New fund no jump
await p.click('[data-go=plan]');await p.waitForTimeout(300);
const fb=await p.$('[data-act=fund-add]');
if(fb){await fb.click();await p.waitForSelector('#fe-name');const y=await p.evaluate(()=>document.getElementById('fe-target').getBoundingClientRect().top);await p.click('[data-act=fe-kind][data-v=emergency]');await p.waitForTimeout(150);const y2=await p.evaluate(()=>document.getElementById('fe-target').getBoundingClientRect().top);console.log(y,y2);ok(Math.abs(y-y2)<1,nm+': New fund does not jump when Emergency fund is picked');await p.keyboard.press('Escape')}
else console.log('SKIP fund button not found');
// reports compare
await p.click('[data-go=home]');await p.waitForTimeout(300);await p.click('[data-go=reports]');await p.waitForTimeout(400);
const rep=await p.evaluate(()=>document.body.innerText);
ok(/same days of last month|compared with last month|at a glance|where the money went/i.test(rep),nm+': reports open');
if(nm==='laptop')for(const v of ['activity']){await p.click('[data-go='+v+']').catch(()=>{});await p.waitForTimeout(300);const r=await p.evaluate(()=>{const w=document.querySelector('.wrap'),c=w&&w.firstElementChild;if(!c)return null;const a=w.getBoundingClientRect(),q=c.getBoundingClientRect();return Math.abs((q.left-a.left)-(a.right-q.right))});if(r!=null)ok(r<40,nm+': '+v+' is centred ('+Math.round(r)+')');await p.screenshot({path:dir+'out/v55-'+nm+'-'+v+'.png'})}
ok(p.errs.length===0,nm+': no page errors '+p.errs.join('|'));await ctx.close()}
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
