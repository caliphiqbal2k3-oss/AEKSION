// Preview helper: Home and other main screens with realistic data. Usage: node tests/shot_home.js <tag> [light|dark]
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
const tag=process.argv[2]||'x',scheme=process.argv[3]||'dark';
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:393,height:852,deviceScaleFactor:3,hasTouch:true,isMobile:true},colorScheme:scheme});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-07T19:30:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={dirham:true};'+(process.env.LOOK?"try{localStorage.setItem('aek-look','"+process.env.LOOK+"')}catch(e){}":'')});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-name','Khalifa');await p.fill('#o-open','2650');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db,a=d.accounts[0].id,cat=n=>(d.categories.find(c=>c.name===n)||d.categories.find(c=>c.kind==='expense'&&!c.parent_id)).id;let i=0;
 const tx=(date,kind,amt,desc,c)=>d.transactions.push({id:'t'+(++i),user_id:'user-1',kind,account_id:a,amount:amt,amount_base:amt,rate:1,date,description:desc,category_id:c?cat(c):null,is_refund:false,is_adjustment:false,deleted_at:null,created_at:date+'T1'+(i%9)+':00:00Z'});
 tx('2026-11-30','income',1500,'University stipend','Salary');
 [['2026-12-01',100,'Laser session','Health'],['2026-12-01',24,'Taxi for laser','Transport'],['2026-12-02',2,'Tea','Food'],['2026-12-03',6,'Sample Olive Cafe','Food'],['2026-12-04',4,'Washing machine','Housing'],['2026-12-05',18.75,'Lunch with friends','Food'],['2026-12-06',9,'Al Majles Afghani','Food'],['2026-12-07',12,'Careem','Transport']].forEach(x=>tx(x[0],'expense',x[1],x[2],x[3]));
 for(let m=6;m<=11;m++){const mm=String(m).padStart(2,'0');tx('2026-'+mm+'-03','expense',300+m*40,'Groceries','Food');tx('2026-'+mm+'-12','expense',120+m*9,'Metro','Transport');tx('2026-'+mm+'-01','income',1500,'University stipend','Salary')}
 d.settings[0].allowance={'2026-12':900};
 d.funds.push({id:'f1',user_id:'user-1',name:'Saving fund',kind:'normal',target_amount:3000,target_date:null,archived:false,sort:0,created_at:'2026-11-01T00:00:00Z'});d.fund_moves.push({id:'m1',user_id:'user-1',fund_id:'f1',kind:'in',amount:600,date:'2026-12-01',note:null,created_at:'2026-12-01T10:00:00Z'});
 d.investments=d.investments||[];const iv=(id,name,type,q,bp,cp,pf)=>d.investments.push({id,user_id:'user-1',name,type,quantity:q,buy_price:bp,fees:0,buy_date:'2025-06-01',current_price:cp,status:'open',platform:pf,price_updated_at:new Date().toISOString(),created_at:'2025-06-01T00:00:00Z'});
 iv('i1','MBF','mutual_fund',433.15,0.3364,0.3691,'Meezan Bank');iv('i2','MIF','mutual_fund',72.91,1.9986,2.1513,'Meezan Bank');iv('i3','Apple- USA','stock',1.04,913.46,1266.65,'Sarwa');
 d.loans=d.loans||[];d.loan_payments=d.loan_payments||[];d.loans.push({id:'l1',user_id:'user-1',direction:'lent',person:'Adeel Amjad',amount:1200,date:'2026-11-30',due_date:null,note:null,created_at:'2026-11-30T00:00:00Z'});
});
await p.evaluate(()=>{try{localStorage.setItem('fcc_name_user-1','Khalifa Iqbal')}catch(e){}});await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(900);
// Visual check: node tests/vis.js <tag>  (LOOK=white for the White look). Saves screens to /tmp/vis/<tag>/
const out='/tmp/vis/'+tag+'/';fs.mkdirSync(out,{recursive:true});
await p.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'});
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
await E("S.loans=S.loans.concat([{id:'l9',user_id:'user-1',direction:'lent',person:'Adeel Amjad',amount:26,date:'2026-12-01',note:'Taxi',created_at:'2026-12-01T00:00:00Z'},{id:'l8',user_id:'user-1',direction:'amana',person:'Hamza',amount:500,date:'2026-11-20',note:'',created_at:'2026-11-20T00:00:00Z'},{id:'l7',user_id:'user-1',direction:'borrowed',person:'Sohail',amount:100,date:'2026-11-25',note:'',created_at:'2026-11-25T00:00:00Z'}]);S.lpay=S.lpay.concat([{id:'lp1',loan_id:'l1',amount:20,date:'2026-12-05',transaction_id:null}]);render()");
let n=0;const shot=async(name)=>{await p.waitForTimeout(250);await p.screenshot({path:out+String(++n).padStart(2,'0')+'-'+name+'.png',fullPage:true})};
const go=async v=>{await p.evaluate(v=>{const b=document.querySelector('.tabbar [data-go='+v+']');b&&b.click()},v);await p.waitForTimeout(250)};
const close=async()=>{await p.evaluate(()=>{const c=document.querySelector('#sheet [data-act=close]');if(c)c.click();else{const s=document.getElementById('scrim');if(s)s.hidden=true}});await p.waitForTimeout(200)};
await go('home');await shot('home');
await go('activity');await shot('activity');
await go('plan');for(const t of ['funds','budgets','bills','split']){await p.click('[data-act=ptab][data-v='+t+']');await shot('plan-'+t)}
await go('wealth');for(const t of ['networth','accounts','investments','loans']){await p.click('[data-act=wtab][data-v='+t+']');await shot('wealth-'+t)}
await p.click('.gv-in .prow2, .card .prow2');await shot('person');
await p.click('[data-act=person-pays]').catch(()=>{});await shot('person-pays');await close();
await p.click('[data-act=loan-add]');await shot('form-loan');await close();
await p.click('[data-act=wtab][data-v=investments]');await p.click('[data-act=inv-add]');await shot('form-inv');await close();
await p.click('.tabbar .plus');await shot('form-expense');await p.click('[data-act=form-kind][data-v=income]');await shot('form-income');await p.click('[data-act=form-kind][data-v=transfer]');await shot('form-transfer');await close();
await p.click('.avabtn');await shot('settings');
await p.click('[data-go=reports]').catch(()=>{});await go('home');await p.click('.repbtn').catch(()=>{});await shot('reports');
await go('home');await E("S.settings.pin_hash='x';lockNow()");await shot('pin');
console.log('saved',n,p.errs.join('|')||'ok');await b.close()})();
