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
const H=await p.evaluate(()=>document.documentElement.scrollHeight);let k=0;
for(let y=0;y<Math.min(H,4200);y+=760){await p.evaluate(y=>window.scrollTo(0,y),y);await p.waitForTimeout(150);await p.screenshot({path:dir+'out/'+tag+'-home'+(k++)+'.png'})}
for(const v of ['activity','plan','wealth']){await p.evaluate(()=>window.scrollTo(0,0));await p.click('[data-go='+v+']');await p.waitForTimeout(500);await p.screenshot({path:dir+'out/'+tag+'-'+v+'.png'})}
await p.click('[data-go=wealth]');await p.waitForTimeout(300);for(const t of ['investments','loans']){await p.click('[data-act=wtab][data-v='+t+']');await p.waitForTimeout(500);await p.screenshot({path:dir+'out/'+tag+'-w-'+t+'.png'});await p.evaluate(()=>scrollTo(0,700));await p.waitForTimeout(200);await p.screenshot({path:dir+'out/'+tag+'-w-'+t+'2.png'});await p.evaluate(()=>scrollTo(0,0))}
console.log('errors:',p.errs.join(';')||'none','height',H);await b.close()})();
