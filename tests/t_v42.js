const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
async function boot(sch,flag){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:sch||'dark'});const p=await ctx.newPage();if(boot.when)await ctx.clock.setFixedTime(new Date(boot.when));p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});if(flag)await p.addInitScript({content:flag});await p.addInitScript({content:mock});
 await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
 const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
 await p.evaluate(()=>{const d=window.__db;d.funds.push({id:'f1',user_id:'user-1',name:'Savings',kind:'savings',target_amount:5000,target_date:null,archived:false,sort:0,created_at:'2026-11-01T00:00:00Z'},{id:'f2',user_id:'user-1',name:'Travel',kind:'savings',target_amount:2000,target_date:null,archived:false,sort:1,created_at:'2026-11-01T00:00:00Z'});
  d.fund_moves.push({id:'m1',user_id:'user-1',fund_id:'f1',kind:'in',amount:1000,date:'2026-11-01',note:null,transfer_group:null,created_at:'2026-11-01T00:00:00Z'},{id:'m2',user_id:'user-1',fund_id:'f2',kind:'in',amount:300,date:'2026-11-01',note:null,transfer_group:null,created_at:'2026-11-01T00:00:00Z'})});
 await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);return p}

const txt=p=>p.evaluate(()=>document.body.innerText);
const goTags=async p=>{if(!(await p.$('[data-act=tags]'))){await p.click('[data-go=reports]');await p.waitForTimeout(200);await p.click('[data-go=history]');await p.waitForTimeout(200)}await p.click('[data-act=tags]')};
const mark=p=>p.evaluate(()=>{window.__db.transactions.forEach(t=>{if(!('tag' in t))t.tag=null})});
const addEntry=async(p,amt,tag,pick)=>{await p.click('[data-act=add]');await p.waitForSelector('#f-amount');await p.fill('#f-amount',String(amt));await p.click('[data-act=pick-cat]');
 if(pick){await p.click('[data-act=pick-tag][data-v="'+pick+'"]')}
 if(tag!=null)await p.fill('#f-tag',tag);await p.click('#f-save');await p.waitForTimeout(500)};
const tags=p=>p.evaluate(()=>window.__db.transactions.filter(t=>t.amount!==undefined).map(t=>t.tag));
// 1. column missing
let p=await boot('dark');
await p.evaluate(()=>{const d=window.__db;d.transactions.push({id:'seed1',user_id:'user-1',kind:'expense',amount:1,account_id:d.accounts[0].id,category_id:d.categories[0].id,date:'2026-11-01',description:'seed',rate:1,amount_base:1,deleted_at:null,is_refund:false,is_adjustment:false,created_at:'2026-11-01T10:00:00Z'})});await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(500);
await p.click('[data-act=add]');await p.waitForSelector('#f-amount');
ok(await p.evaluate(()=>!document.querySelector('#f-tag')),'no tag column yet -> no Tag box on the Add screen');
await p.click('[data-act=close]');
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(400);
await p.click('[data-go=reports]');await p.waitForTimeout(300);await p.click('[data-go=history]');await p.waitForTimeout(300);
{const T=await txt(p);ok(/tags/i.test(T)&&!!(await p.$('[data-act=tags]')),'History has a Tags card')}
await p.click('[data-act=tags]');await p.waitForTimeout(300);
let sh=await p.evaluate(()=>document.querySelector('#sheet').innerText);
ok(/One small step/.test(sh)&&/Copy setup script/.test(sh),'no column -> setup sheet with copy button');
// 2. column present
await p.evaluate(()=>{window.__db.transactions.forEach(t=>{if(!('tag' in t))t.tag=null})});
await p.click('[data-act=tag-retry]');await p.waitForTimeout(600);
sh=await p.evaluate(()=>document.querySelector('#sheet').innerText);
ok(/No tags yet/.test(sh),'after the setup step, "I did it" opens the Tags screen: '+sh.replace(/\s+/g,' ').slice(0,80));
await p.click('[data-act=close]');await p.click('[data-go=home]');await p.waitForTimeout(300);
await p.click('[data-act=add]');await p.waitForSelector('#f-amount');
ok(await p.evaluate(()=>!!document.querySelector('#f-tag')&&/Tag \(optional\)/.test(document.querySelector('#sheet').innerText)),'Tag box shown on the Add screen');
ok(await p.evaluate(()=>!document.querySelector('[data-act=pick-tag]')),'no recent tags yet -> no chips');
await p.click('[data-act=close]');
await addEntry(p,50,'Global Village');
let tg=await tags(p);ok(tg.includes('Global Village'),'typed tag saved on the entry: '+JSON.stringify(tg));
// 3. recent tag chip
await p.click('[data-act=add]');await p.waitForSelector('#f-amount');
ok(await p.evaluate(()=>!!document.querySelector('[data-act=pick-tag][data-v="Global Village"]')),'recent tag shown as a one-tap button');
await p.click('[data-act=pick-tag][data-v="Global Village"]');
ok(await p.evaluate(()=>document.querySelector('#f-tag').value==='Global Village'&&document.querySelector('[data-act=pick-tag]').getAttribute('aria-pressed')==='true'),'tapping the button fills the Tag box');
await p.evaluate(()=>{const e=document.querySelector('#f-tag');e.scrollIntoView({block:'center'})});await p.waitForTimeout(200);await p.screenshot({path:dir+'out/v42-add-tag.png'});
await p.click('[data-act=pick-tag][data-v="Global Village"]');
ok(await p.evaluate(()=>document.querySelector('#f-tag').value===''),'tapping it again clears it');
await p.click('[data-act=close]');
await addEntry(p,30,null,'Global Village');
await addEntry(p,20,'global   village');
tg=await tags(p);ok(tg.filter(x=>x==='Global Village').length===3&&!tg.includes('global village'),'different spelling joins the same tag: '+JSON.stringify(tg));
await addEntry(p,10,'');tg=await tags(p);ok(tg.filter(x=>x===null).length>=1,'empty tag box saves with no tag');
// 4. Tags screen
await goTags(p);await p.waitForTimeout(300);
sh=await p.evaluate(()=>document.querySelector('#sheet').innerText.replace(/\s+/g,' '));
ok(/Global Village/.test(sh)&&/ENTRIES 3/i.test(sh.replace(/\s+/g," "))&&/AED 100/.test(sh),'Tags screen: Global Village, 3 entries, AED 100 -> '+sh);
await p.click('#sheet [data-act=tag-open]');await p.waitForTimeout(300);
sh=await p.evaluate(()=>document.querySelector('#sheet').innerText.replace(/\s+/g,' '));
ok(/Total/i.test(sh)&&/100\.00/.test(sh)&&/By category/i.test(sh)&&/#Global Village/.test(sh),'tag detail: total, by category, entries show #tag -> '+sh.slice(0,200));
await p.screenshot({path:dir+'out/v42-tag-detail.png'});
// rename
await p.click('[data-act=tag-rename]');await p.fill('#tg-name','GV Trip');await p.click('[data-act=tag-rename-save]');await p.waitForTimeout(500);
tg=await tags(p);ok(tg.filter(x=>x==='GV Trip').length===3&&!tg.includes('Global Village'),'rename updates all 3 entries: '+JSON.stringify(tg));
// merge
await p.click('[data-act=close]');await addEntry(p,5,'Trip');
await goTags(p);await p.waitForTimeout(300);
await p.click('#sheet [data-act=tag-open][data-k="trip"]');await p.waitForTimeout(200);await p.click('[data-act=tag-rename]');await p.fill('#tg-name','gv trip');await p.click('[data-act=tag-rename-save]');await p.waitForTimeout(300);
sh=await p.evaluate(()=>document.querySelector('#sheet').innerText.replace(/\s+/g,' '));
ok(/Merge tags\?/.test(sh)&&/already exists/.test(sh),'renaming onto an existing tag asks before merging');
await p.click('[data-merge="1"]');await p.waitForTimeout(500);
tg=await tags(p);ok(tg.filter(x=>x==='GV Trip').length===4&&!tg.includes('Trip'),'merge puts all 4 under GV Trip: '+JSON.stringify(tg));
// remove
await p.click('[data-act=tag-remove]');await p.waitForTimeout(200);
ok(/stay exactly as they are/.test(await p.evaluate(()=>document.querySelector('#sheet').innerText)),'remove explains entries stay');
await p.click('[data-act=tag-remove-do]');await p.waitForTimeout(500);
tg=await tags(p);ok(!tg.includes('GV Trip'),'remove clears the tag on all entries but keeps them: '+JSON.stringify(tg)+' count '+tg.length);
// search
await p.click('[data-act=close]');await addEntry(p,7,'Zoo day');
await p.click('[data-go=activity]');await p.waitForTimeout(300);await p.fill('#q','zoo');await p.waitForTimeout(300);
ok(await p.evaluate(()=>/#Zoo day/.test(document.querySelector('#txlist').innerText)),'Activity search finds entries by tag');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await p.screenshot({path:dir+'out/v42-activity.png'});
console.log(fails?'FAILED '+fails:'ALL PASSED');await b.close();process.exit(fails?1:0)})();
