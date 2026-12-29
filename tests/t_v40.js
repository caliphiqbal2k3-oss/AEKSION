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

const seed=async(p)=>p.evaluate(()=>{const d=window.__db,a=d.accounts[0].id,cs=d.categories.filter(c=>!c.parent_id),f=cs[0],t=cs[1];window.__ids=[f.name,t.name];
 const T=(date,amt,c)=>d.transactions.push({id:'x'+date+amt,user_id:'user-1',kind:'expense',amount:amt,account_id:a,category_id:c.id,date,description:'t',rate:1,amount_base:amt,deleted_at:null,is_refund:false,is_adjustment:false,created_at:date+'T10:00:00Z'});
 T('2026-10-05',100,f);T('2026-10-10',300,t);T('2026-10-25',500,f);T('2026-11-03',400,f);T('2026-11-08',100,t);
 d.settings[0].allowance={'2026-11':600};return [f.name,t.name]});
boot.when='2026-11-20T10:00:00+04:00';
let p=await boot('dark');const names=await seed(p);
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);
await p.click('[data-go=home]').catch(()=>{});await p.waitForTimeout(300);
const card=async()=>p.evaluate(()=>{const h=[...document.querySelectorAll('.card h2')].find(x=>/how this month is going/i.test(x.innerText));return h?h.parentElement.innerText.replace(/\s+/g,' '):null});
let c=await card();
ok(c&&/Spent so far/.test(c)&&/500/.test(c)&&/400/.test(c),'spent 500 vs 400 last month by day 20 -> '+c);
ok(/\+AED 100/.test(c),'+100 vs last month');
ok(/750/.test(c)&&/150(\.00)? over your allowance/i.test(c),'projection 750, 150 over allowance of 600');
ok(new RegExp('Up most: '+names[0],'i').test(c)&&/\+AED 300/.test(c),'biggest rise is '+names[0]+' +300');
ok(new RegExp('Down most: '+names[1],'i').test(c)&&/\u2212AED 200/.test(c),'biggest fall is '+names[1]+' -200');
ok(/Last month: AED 400/.test(c)&&!/AED 900/.test(c),'Oct 25 spending (after day 20) not counted');
await p.evaluate(()=>{[...document.querySelectorAll('.card h2')].find(x=>/how this month/i.test(x.innerText)).scrollIntoView({block:'center'})});await p.waitForTimeout(200);
await p.screenshot({path:dir+'out/v40-card-dark.png'});
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
// light + no allowance
const p2=await boot('light');await seed(p2);await p2.evaluate(()=>{window.__db.settings[0].allowance={}});await p2.evaluate(()=>window.__testHooks.startApp());await p2.waitForTimeout(600);
await p2.click('[data-go=home]').catch(()=>{});await p2.waitForTimeout(300);
let c2=await p2.evaluate(()=>{const h=[...document.querySelectorAll('.card h2')].find(x=>/how this month is going/i.test(x.innerText));h.scrollIntoView({block:'center'});return h.parentElement.innerText.replace(/\s+/g,' ')});
ok(/Set a monthly allowance to compare/.test(c2),'no allowance -> hint, not a guess: '+c2);
await p2.waitForTimeout(200);await p2.screenshot({path:dir+'out/v40-card-light.png'});
// early in month
boot.when='2026-12-02T10:00:00+04:00';
const p3=await boot('dark');await p3.evaluate(()=>window.__testHooks.startApp());await p3.waitForTimeout(600);
await p3.click('[data-go=home]').catch(()=>{});
let c3=await p3.evaluate(()=>{const h=[...document.querySelectorAll('.card h2')].find(x=>/how this month is going/i.test(x.innerText));return h?h.parentElement.innerText.replace(/\s+/g,' '):null});
ok(c3&&/Nothing spent yet|Too early/.test(c3),'early month -> no made-up numbers: '+c3);
console.log(fails?'FAILED '+fails:'ALL PASSED');await b.close();process.exit(fails?1:0)})();
