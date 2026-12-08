const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
async function boot(sch,flag){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:sch||'dark'});const p=await ctx.newPage();if(boot.when)await ctx.clock.setFixedTime(new Date(boot.when));p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});if(flag)await p.addInitScript({content:flag});await p.addInitScript({content:mock});
 await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
 const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
 await p.evaluate(()=>{const d=window.__db;d.funds.push({id:'f1',user_id:'user-1',name:'Savings',kind:'savings',target_amount:5000,target_date:null,archived:false,sort:0,created_at:'2026-11-01T00:00:00Z'},{id:'f2',user_id:'user-1',name:'Travel',kind:'savings',target_amount:2000,target_date:null,archived:false,sort:1,created_at:'2026-11-01T00:00:00Z'});
  void({id:'m1',user_id:'user-1',fund_id:'f1',kind:'in',amount:1000,date:'2026-11-01',note:null,transfer_group:null,created_at:'2026-11-01T00:00:00Z'},{id:'m2',user_id:'user-1',fund_id:'f2',kind:'in',amount:300,date:'2026-11-01',note:null,transfer_group:null,created_at:'2026-11-01T00:00:00Z'})});
 await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);return p}

const txt=p=>p.evaluate(()=>document.body.innerText);
const getCard=p=>p.evaluate(()=>{const h=[...document.querySelectorAll('.card h2')].find(x=>/next 30 days/i.test(x.innerText));return h?h.parentElement.innerText.replace(/\s+/g,' '):null});
const num=s=>+String(s).replace(/[^0-9.\-]/g,'');
const seed=async(p,extra)=>p.evaluate((extra)=>{const d=window.__db,a=d.accounts[0].id,c=d.categories.filter(x=>!x.parent_id)[0].id;
 const R=(id,kind,amt,desc,date)=>d.recurring.push({id,user_id:'user-1',kind,account_id:a,category_id:c,amount:amt,description:desc,frequency:'monthly',next_date:date,end_date:null,auto_post:false,remind_days_before:2,is_subscription:false,active:true,created_at:'2026-10-01T00:00:00Z'});
 R('r1','income',1500,'Salary','2026-12-05');R('r2','expense',1000,'Rent','2026-12-08');R('r3','expense',50,'Netflix','2026-12-10');
 const T=(date,amt)=>d.transactions.push({id:'u'+date+amt,user_id:'user-1',kind:'expense',amount:amt,account_id:a,category_id:c,date,description:'t',rate:1,amount_base:amt,deleted_at:null,is_refund:false,is_adjustment:false,created_at:date+'T10:00:00Z'});
 T('2026-10-15',300);T('2026-11-20',300);if(extra)T('2026-11-30',extra)},extra||0);
boot.when='2026-12-01T10:00:00+04:00';
let p=await boot('dark');await seed(p);await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(700);
await p.click('[data-go=home]').catch(()=>{});await p.waitForTimeout(300);
let c=await getCard(p);console.log(c);
const todayV=num((c.match(/Today Cash in hand, outside your funds AED ([\-\d,\.]+)/)||[])[1]);
ok(todayV>0,'Today balance shown: '+todayV);
const end1=num((c.match(/In 30 days Bills, income and future entries AED ([\-\d,\.]+)/)||[])[1]);
ok(Math.abs(end1-(todayV+450))<0.5,'in 30 days = today + 1500 - 1000 - 50 -> '+end1);
const end2=num((c.match(/About AED 12\.50 a day on top AED ([\-\d,\.]+)/)||[])[1]);
ok(/About AED 12\.50 a day/.test(c),'usual spending about 12.5/day (600 over 48 days)');
ok(Math.abs(end2-(todayV+450-375))<1,'with usual spending = '+end2);
ok(/A guide, not a promise/.test(c),'honest note shown');
await p.evaluate(()=>{[...document.querySelectorAll('.card h2')].find(x=>/next 30 days/i.test(x.innerText)).scrollIntoView({block:'center'})});await p.waitForTimeout(200);
await p.screenshot({path:dir+'out/v41-card-dark.png'});
ok(await p.evaluate(()=>{const h=[...document.querySelectorAll('.card h2, .nwhero .eyebrow, .card h2')];const all=[...document.querySelectorAll('.nwhero, .card')];const nw=all.findIndex(e=>e.classList.contains('nwhero'));const fc=all.findIndex(e=>/next 30 days/i.test((e.querySelector('h2')||{}).innerText||''));const inc=all.findIndex(e=>/(income and spending|spending and income)/i.test((e.querySelector('h2')||{}).innerText||''));const ml=all.findIndex(e=>/money lent and owed/i.test((e.querySelector('h2')||{}).innerText||''));return nw>=0&&inc>nw&&fc>inc&&(ml<0||ml>fc)}),'forecast card sits after Spending and income and before Money lent and owed');
await p.click('[data-act=fc-open]');await p.waitForTimeout(300);
const sh=await p.evaluate(()=>document.querySelector('#sheet').innerText.replace(/\s+/g,' '));
ok(/Salary/.test(sh)&&/Rent/.test(sh)&&/Netflix/.test(sh)&&sh.indexOf('Salary')<sh.indexOf('Rent')&&sh.indexOf('Rent')<sh.indexOf('Netflix'),'every item sheet, in date order: '+sh);
ok(new RegExp('Balance after AED '+(todayV+1500).toLocaleString('en-US')).test(sh),'running balance after salary');
await p.screenshot({path:dir+'out/v41-sheet-dark.png'});
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
// running out
const p2=await boot('light');await seed(p2,Math.max(1,todayV+100));await p2.evaluate(()=>window.__testHooks.startApp());await p2.waitForTimeout(700);
await p2.click('[data-go=home]').catch(()=>{});await p2.waitForTimeout(300);
const c2=await getCard(p2);console.log(c2);
ok(/already below zero today/i.test(c2),'balance already negative -> says so plainly, no fake date');
await p2.evaluate(()=>{[...document.querySelectorAll('.card h2')].find(x=>/next 30 days/i.test(x.innerText)).scrollIntoView({block:'center'})});await p2.waitForTimeout(200);
await p2.screenshot({path:dir+'out/v41-card-light-warn.png'});
// runs out later (not negative today)
const p4=await boot('dark');await seed(p4,0);await p4.evaluate(()=>{const d=window.__db;d.recurring.find(r=>r.id==='r2').amount=2500});await p4.evaluate(()=>window.__testHooks.startApp());await p4.waitForTimeout(700);
await p4.click('[data-go=home]').catch(()=>{});await p4.waitForTimeout(300);const c4=await getCard(p4);console.log(c4);
ok(/could run out around Thu 10 Dec/i.test(c4),'balance 1000+1500-2500-50 goes below zero on 10 Dec -> warns for 10 Dec');
// nothing to forecast
const p3=await boot('dark');await p3.evaluate(()=>{window.__db.recurring.length=0;window.__db.transactions.length=0});await p3.evaluate(()=>window.__testHooks.startApp());await p3.waitForTimeout(700);
await p3.click('[data-go=home]').catch(()=>{});
ok(await getCard(p3)===null,'no recurring items and no history -> card hidden, nothing invented');
console.log(fails?'FAILED '+fails:'ALL PASSED');await b.close();process.exit(fails?1:0)})();
