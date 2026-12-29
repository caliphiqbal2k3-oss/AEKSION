const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';fs.mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{window.__db.investments.push({id:'i1',user_id:'user-1',name:'Apple',type:'stock',platform:'Broker',currency:'AED',quantity:1.4,buy_price:100,fees:0,buy_date:'2026-10-01',current_price:120,price_updated_at:new Date().toISOString(),status:'open',sold_date:null,sold_price:null,sale_fees:0,notes:null,created_at:'2026-10-01T00:00:00Z'},{id:'i2',user_id:'user-1',name:'Global Growth Fund',type:'other',platform:null,currency:'AED',quantity:10,buy_price:50,fees:0,buy_date:'2026-10-01',current_price:55,price_updated_at:new Date().toISOString(),status:'open',sold_date:null,sold_price:null,sale_fees:0,notes:null,created_at:'2026-10-01T00:00:00Z'})});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(500);
const open=async(name)=>{await p.click('[data-go=wealth]');await p.waitForTimeout(200);await p.click('[data-act=wtab][data-v=investments]');await p.waitForTimeout(200);await p.click('[data-act=inv]:has-text("'+name+'")');await p.waitForTimeout(250)};
const sh=()=>p.evaluate(()=>document.querySelector('#sheet').innerText);
await open('Apple');
ok(/buy more/i.test(await sh()),'Apple shows Buy more');
await p.screenshot({path:dir+'out/v44-holding.png'});
await p.click('[data-act=inv-more]');await p.waitForSelector('#bm-qty');await p.click('#sheet [data-act=pr-c][data-v=AED]');
await p.fill('#bm-qty','0.6');await p.fill('#bm-price','140');await p.fill('#bm-now','140');await p.waitForTimeout(200);
let t=await sh();ok(/hold 2/.test(t)&&/average price AED\s112\.00/i.test(t),'preview: 2 units, average 112.00: '+t.replace(/\s+/g,' ').slice(-170));
await p.screenshot({path:dir+'out/v44-buy-more.png'});
// pay from account
await p.selectOption('#bm-acct',{index:1});
await p.click('[data-act=bm-save]');await p.waitForTimeout(500);
const inv=await p.evaluate(()=>window.__db.investments.find(i=>i.id==='i1'));
ok(inv.quantity===2&&Math.abs(inv.buy_price-112)<1e-6,'saved qty 2, avg 112: '+inv.quantity+' / '+inv.buy_price);
ok(inv.current_price===140,'price today updated to 140');
const tx=await p.evaluate(()=>window.__db.transactions.filter(x=>x.investment_id==='i1'));
ok(tx.length===1&&tx[0].amount===84&&tx[0].kind==='expense'&&tx[0].is_adjustment===true,'payment recorded: '+JSON.stringify(tx.map(x=>[x.amount,x.description])));
// whole amount mode + fees, no account
await open('Apple');await p.click('[data-act=inv-more]');await p.waitForSelector('#bm-qty');await p.click('#sheet [data-act=pr-c][data-v=AED]');
await p.fill('#bm-qty','1');await p.click('[data-act=bm-mode][data-v=total]');await p.fill('#bm-price','200');await p.fill('#bm-fees','5');await p.waitForTimeout(200);
await p.selectOption('#bm-acct','');await p.click('[data-act=bm-save]');await p.waitForTimeout(500);
const i2=await p.evaluate(()=>window.__db.investments.find(i=>i.id==='i1'));
ok(i2.quantity===3&&Math.abs(i2.buy_price-(2*112+200)/3)<1e-4&&i2.fees===5,'whole amount: qty 3 avg '+i2.buy_price+' fees '+i2.fees);
ok((await p.evaluate(()=>window.__db.transactions.filter(x=>x.investment_id==='i1').length))===1,'no account chosen -> no new payment');
// validation
await open('Apple');await p.click('[data-act=inv-more]');await p.waitForSelector('#bm-qty');await p.click('#sheet [data-act=pr-c][data-v=AED]');await p.click('[data-act=bm-save]');await p.waitForTimeout(200);
ok(/how many units/i.test(await sh()),'empty quantity -> message');
await p.click('[data-act=close]');
// fund wording
await open('Global Growth');
t=await sh();ok(/invest more/i.test(t)&&!/buy more/i.test(t),'Fund shows Invest more');
await p.click('[data-act=inv-more]');await p.waitForSelector('#bm-qty');await p.click('#sheet [data-act=pr-c][data-v=AED]');
ok(/Invest more/.test(await sh()),'fund sheet titled Invest more');
await p.fill('#bm-qty','5');await p.fill('#bm-price','60');await p.waitForTimeout(150);
await p.screenshot({path:dir+'out/v44-invest-more.png'});
await p.click('[data-act=bm-save]');await p.waitForTimeout(400);
const f=await p.evaluate(()=>window.__db.investments.find(i=>i.id==='i2'));
ok(f.quantity===15&&Math.abs(f.buy_price-(10*50+5*60)/15)<1e-4,'fund: qty 15 avg '+f.buy_price);
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
