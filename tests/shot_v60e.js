const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();
for(const scheme of ['light','dark']){for(const whole of ['0','1']){if(scheme==='dark'&&whole==='0')continue;
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true},colorScheme:scheme});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-02T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={dirham:true};try{localStorage.setItem("fcc_whole","'+whole+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','29317.8');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db;d.assets=d.assets||[];d.assets.push({id:'a1',user_id:'user-1',name:'Apartment deposit',value:12000,created_at:'2026-11-01T00:00:00Z'},{id:'a2',user_id:'user-1',name:'Toyota Corolla 2019',value:38500,created_at:'2026-11-01T00:00:00Z'});d.liabilities=d.liabilities||[];d.liabilities.push({id:'d1',user_id:'user-1',name:'Car loan - Mashreq',balance:24000,min_payment:1350,created_at:'2026-11-01T00:00:00Z'},{id:'d2',user_id:'user-1',name:'Credit card',balance:3150.75,min_payment:300,created_at:'2026-11-01T00:00:00Z'})});
await p.evaluate(()=>{const d=window.__db,a=d.accounts[0].id,cs=d.categories.filter(x=>!x.parent_id),c=cs[0].id,c2=(cs[1]||cs[0]).id;
 const R=(id,kind,amt,desc,date,auto)=>d.recurring.push({id,user_id:'user-1',kind,account_id:a,category_id:c,amount:amt,description:desc,frequency:'monthly',next_date:date,end_date:null,auto_post:!!auto,remind_days_before:2,is_subscription:false,active:true,created_at:'2026-10-01T00:00:00Z'});
 R('r1','income',1500,'Salary','2026-12-05');R('r2','expense',1000,'Rent','2026-12-08');R('r3','expense',39.5,'Netflix','2026-12-03',true);
 const T=(date,amt,cat)=>d.transactions.push({id:'u'+date+amt+cat,user_id:'user-1',kind:'expense',amount:amt,account_id:a,category_id:cat,date,description:'t',rate:1,amount_base:amt,deleted_at:null,is_refund:false,is_adjustment:false,created_at:date+'T10:00:00Z'});
 T('2026-10-15',300,c);T('2026-11-20',300,c);T('2026-12-01',545,c);T('2026-12-01',460,c2);
 d.budgets.push({id:'b1',user_id:'user-1',category_id:c,monthly_limit:500},{id:'b2',user_id:'user-1',category_id:c2,monthly_limit:500});
 d.funds.push({id:'f1',user_id:'user-1',name:'Emergency',kind:'emergency',target_amount:5000,target_date:null,archived:false,sort:0,created_at:'2026-11-01T00:00:00Z'});d.fund_moves.push({id:'m1',user_id:'user-1',fund_id:'f1',kind:'in',amount:2276.69,date:'2026-12-01',note:'s',created_at:'2026-12-01T10:00:00Z'})});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
const E=(c)=>p.evaluate(s=>window.__testHooks.ev(s),c);
async function mk(dir,person,amt,am){await E('openLoanForm(null)');await p.waitForTimeout(250);await p.click('[data-act=l-dir][data-v='+dir+']');await p.waitForTimeout(100);await p.fill('#l-person',person);await p.fill('#l-amt',String(amt));if(am)await p.check('#l-amana');await p.click('[data-act=loan-save]');await p.waitForTimeout(500)}
await mk('borrowed','Salman',2000,true);await mk('lent','Omar',3725,false);await mk('borrowed','Fatima',4600,false);
await p.click('[data-go=wealth]');await p.waitForTimeout(400);
await p.screenshot({path:'tests/out/v60d-w1-'+scheme+whole+'.png'});const els=await p.$$('.dh');let k=0;for(const e of els.slice(0,6)){const pe=await e.evaluateHandle(n=>n.parentElement.closest('.hero-num,.kpi,.row,b,.amt,div')||n.parentElement);try{await pe.asElement().screenshot({path:'tests/out/v60e-crop'+(k++)+'-'+scheme+whole+'.png'})}catch(e){}}
await p.evaluate(()=>window.scrollTo(0,700));await p.waitForTimeout(200);await p.screenshot({path:'tests/out/v60d-w2-'+scheme+whole+'.png'});
await p.evaluate(()=>window.scrollTo(0,1500));await p.waitForTimeout(200);await p.screenshot({path:'tests/out/v60d-w3-'+scheme+whole+'.png'});
await p.click('[data-go=home]');await p.waitForTimeout(500);for(let i=0;i<5;i++){await p.evaluate(i=>window.scrollTo(0,i*640),i);await p.waitForTimeout(200);await p.screenshot({path:'tests/out/v60d-home'+i+'-'+scheme+whole+'.png'})}await p.evaluate(()=>{const c=document.querySelector('.amana-card');if(c)c.scrollIntoView({block:'center'})});await p.screenshot({path:'tests/out/v60b-home-'+scheme+'.png'});
await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=loans]');await p.waitForTimeout(300);await p.evaluate(()=>{const c=[...document.querySelectorAll('.card')].find(x=>/Held for others/.test(x.innerText));if(c)c.scrollIntoView({block:'center'})});await p.waitForTimeout(200);await p.screenshot({path:'tests/out/v60d-loans-'+scheme+whole+'.png'});
console.log(scheme,'errors:',p.errs.join(';')||'none');await ctx.close()}}
await b.close()})();
