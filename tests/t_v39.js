const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
async function boot(sch,flag){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:sch||'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});if(flag)await p.addInitScript({content:flag});await p.addInitScript({content:mock});
 await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
 const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
 await p.evaluate(()=>{const d=window.__db;d.funds.push({id:'f1',user_id:'user-1',name:'Savings',kind:'savings',target_amount:5000,target_date:null,archived:false,sort:0,created_at:'2026-11-01T00:00:00Z'},{id:'f2',user_id:'user-1',name:'Travel',kind:'savings',target_amount:2000,target_date:null,archived:false,sort:1,created_at:'2026-11-01T00:00:00Z'});
  d.fund_moves.push({id:'m1',user_id:'user-1',fund_id:'f1',kind:'in',amount:1000,date:'2026-11-01',note:null,transfer_group:null,created_at:'2026-11-01T00:00:00Z'},{id:'m2',user_id:'user-1',fund_id:'f2',kind:'in',amount:300,date:'2026-11-01',note:null,transfer_group:null,created_at:'2026-11-01T00:00:00Z'})});
 await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);return p}

const txt=p=>p.evaluate(()=>document.body.innerText);
const p=await boot('dark');
await p.evaluate(()=>{const d=window.__db;d.loans.push({id:'a1',user_id:'user-1',direction:'lent',person:'Awais Ahmad',amount:400,date:'2026-11-01',due_date:null,note:null,created_at:'2026-11-01T10:00:00Z'});
 d.investments.push({id:'i1',user_id:'user-1',name:'Gold',type:'gold',quantity:2,buy_price:100,current_price:250,fees:0,sale_fees:0,status:'open',created_at:'2026-11-01T10:00:00Z'})});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);
await p.click('[data-go=home]').catch(()=>{});await p.waitForTimeout(300);
const home=async()=>p.evaluate(()=>{const e=document.querySelector('.nwhero .nw-real');return e?e.innerText.replace(/\s+/g,' ').trim():null});
let r=await home();
ok(r&&/Cash and money lent/.test(r)&&/2,000/.test(r)&&!/after debts/.test(r),'Home: cash 1,600 + lent 400 = 2,000, investments left out -> '+r);
ok(/2,500/.test(await p.evaluate(()=>document.querySelector('.nwhero .hero-num').innerText)),'real net worth (with investments) unchanged at 2,500');
await p.screenshot({path:dir+'out/v39-home.png',clip:{x:0,y:0,width:390,height:844}});
await p.evaluate(()=>{document.querySelector('.nwhero').scrollIntoView({block:'center'})});await p.waitForTimeout(200);
await p.locator('.nwhero').screenshot({path:dir+'out/v39-nw-card.png'});
// wealth screen
await p.click('[data-go=wealth]');await p.waitForTimeout(300);
const w=await p.evaluate(()=>{const e=document.querySelector('.hero .nw-real');return e?e.innerText.replace(/\s+/g,' ').trim():null});
ok(w&&/2,000/.test(w),'Wealth net worth screen shows the same line -> '+w);
await p.screenshot({path:dir+'out/v39-wealth.png'});
// with a debt: subtracted and labelled
await p.evaluate(()=>{window.__db.liabilities.push({id:'d1',user_id:'user-1',name:'Card',balance:100,min_payment:0,updated_at:'2026-11-01T10:00:00Z',created_at:'2026-11-01T10:00:00Z'})});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);await p.click('[data-go=home]').catch(()=>{});await p.waitForTimeout(300);
r=await home();ok(r&&/after debts/.test(r)&&/1,900/.test(r),'with a 100 debt: 1,900 and "after debts" -> '+r);
// borrowed money counts as owed too
await p.evaluate(()=>{window.__db.loans.push({id:'b1',user_id:'user-1',direction:'borrowed',person:'Bilal',amount:50,date:'2026-11-02',due_date:null,note:null,created_at:'2026-11-02T10:00:00Z'})});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);await p.click('[data-go=home]').catch(()=>{});await p.waitForTimeout(300);
r=await home();ok(r&&/1,850/.test(r),'money he borrowed (50) is subtracted too -> '+r);
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
