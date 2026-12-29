const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';fs.mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
async function boot(flag){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});if(flag)await p.addInitScript({content:flag});await p.addInitScript({content:mock});
 await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
 const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
 await p.evaluate(()=>{const base={user_id:'user-1',currency:'AED',fees:0,price_updated_at:new Date().toISOString(),status:'open',sold_date:null,sold_price:null,sale_fees:0,notes:null,created_at:'2026-10-01T00:00:00Z',platform:null};
  window.__db.investments.push(Object.assign({},base,{id:'i1',name:'Apple',type:'stock',quantity:1.4,buy_price:100,buy_date:'2026-10-01',current_price:120}),Object.assign({},base,{id:'i2',name:'Growth',type:'fund',quantity:10,buy_price:50,buy_date:'2026-10-01',current_price:55}))});
 await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(500);return p}
const open=async(p,name)=>{await p.click('[data-go=wealth]');await p.waitForTimeout(200);await p.click('[data-act=wtab][data-v=investments]');await p.waitForTimeout(200);await p.click('[data-act=inv]:has-text("'+name+'")');await p.waitForTimeout(250)};
const sh=p=>p.evaluate(()=>document.querySelector('#sheet').innerText);
const buy=async(p,q,pr,acct)=>{await p.click('[data-act=inv-more]');await p.waitForSelector('#bm-qty');await p.click('#sheet [data-act=pr-c][data-v=AED]');await p.fill('#bm-qty',q);await p.fill('#bm-price',pr);await p.fill('#bm-now',pr);await p.selectOption('#bm-acct',acct?{index:1}:{index:0});await p.click('[data-act=bm-save]');await p.waitForTimeout(450)};
// A. table missing
let p=await boot('window.__noPurch=true;');
await open(p,'Apple');
ok(/each purchase \(one setup step\)/i.test(await sh(p)),'no table -> setup button on the holding');
await p.screenshot({path:dir+'out/v45-setup-button.png'});
await p.click('[data-act=purch-setup]');await p.waitForTimeout(200);
ok(/Copy setup script/.test(await sh(p)),'setup sheet with Copy button');
await p.screenshot({path:dir+'out/v45-setup.png'});
await p.click('[data-act=purch-retry]');await p.waitForTimeout(500);
ok(/Not found yet/.test(await sh(p)),'"I did it" with no table -> not found message');
await p.click('[data-act=close]');
await p.click('[data-go=wealth]');await p.waitForTimeout(150);await p.click('[data-act=wtab][data-v=investments]');await p.click('[data-act=inv-add]');await p.waitForSelector('#i-type');
ok(await p.evaluate(()=>![...document.querySelectorAll('#i-type option')].some(o=>o.value==='fund')),'no table -> no Mutual fund option yet');
await p.click('[data-act=close]');
await open(p,'Apple');await buy(p,'0.6','140');
let inv=await p.evaluate(()=>window.__db.investments.find(i=>i.id==='i1'));ok(inv.quantity===2,'Buy more still works without the table: qty '+inv.quantity);
ok((await p.evaluate(()=>window.__db.investment_purchases.length))===0,'no purchase rows written without the table');
// B. table present
p=await boot();
await open(p,'Apple');
ok(/Purchases · 1/i.test(await sh(p))&&!/setup step/i.test(await sh(p)),'table ready, no extra purchases yet -> small one-line card, no setup button');
await buy(p,'0.6','140',true);
await open(p,'Apple');
await p.click('[data-act=purch-tog]');await p.waitForTimeout(200);
let t=await sh(p);
ok(/Purchases/i.test(t)&&/1\.4 units/.test(t)&&/0\.6 units/.test(t),'list shows the old part (1.4) and the new purchase (0.6): '+t.replace(/\s+/g,' ').slice(t.search(/Purchases/i),t.search(/Purchases/i)+170));
await p.evaluate(()=>{const s=document.querySelector('#sheet');s.scrollTop=s.scrollHeight});await p.waitForTimeout(150);
await p.screenshot({path:dir+'out/v45-purchases.png'});
await buy_more_again(p);
async function buy_more_again(p){await p.click('[data-act=close]');await open(p,'Apple');await buy(p,'1','200')}
await open(p,'Apple');
ok((await p.evaluate(()=>window.__db.investment_purchases.length))===2,'two purchase rows saved');
// undo the 0.6 purchase (with payment)
const pid=await p.evaluate(()=>window.__db.investment_purchases.find(x=>x.quantity===0.6).id);
await p.click('[data-act=purch-undo][data-id="'+pid+'"]');await p.waitForTimeout(200);
ok(/Undo this purchase/.test(await sh(p))&&/payment taken from your account/i.test(await sh(p)),'undo asks first');
await p.screenshot({path:dir+'out/v45-undo.png'});
await p.click('[data-act=purch-undo-do]');await p.waitForTimeout(500);
inv=await p.evaluate(()=>window.__db.investments.find(i=>i.id==='i1'));
ok(Math.abs(inv.quantity-2.4)<1e-9&&Math.abs(inv.buy_price-(1.4*100+1*200)/2.4)<1e-4,'undo: qty 2.4, average back to '+inv.buy_price);
ok((await p.evaluate(()=>window.__db.investment_purchases.length))===1,'purchase row removed');
ok(await p.evaluate(()=>window.__db.transactions.filter(x=>x.investment_id==='i1').every(x=>x.deleted_at)),'its payment removed from the account');
// undo the last one -> back to original
const pid2=await p.evaluate(()=>window.__db.investment_purchases[0].id);
await open(p,'Apple');const tg=await p.$('[data-act=purch-tog]');if(tg&&!(await p.$('[data-act=purch-undo]')))await tg.click();await p.click('[data-act=purch-undo][data-id="'+pid2+'"]');await p.click('[data-act=purch-undo-do]');await p.waitForTimeout(500);
inv=await p.evaluate(()=>window.__db.investments.find(i=>i.id==='i1'));
ok(Math.abs(inv.quantity-1.4)<1e-9&&Math.abs(inv.buy_price-100)<1e-4,'all undone: back to 1.4 at 100: '+inv.quantity+' / '+inv.buy_price);
// fund
await open(p,'Growth');
ok(/invest more/i.test(await sh(p)),'fund type -> Invest more');
await p.click('[data-act=close]');
await p.click('[data-go=wealth]');await p.waitForTimeout(150);await p.click('[data-act=wtab][data-v=investments]');await p.click('[data-act=inv-add]');await p.waitForSelector('#i-type');
ok(await p.evaluate(()=>[...document.querySelectorAll('#i-type option')].some(o=>o.value==='fund'&&/Mutual fund/.test(o.textContent))),'Mutual fund option available');
await p.selectOption('#i-type','fund');await p.fill('#i-name','New fund');await p.fill('#i-qty','4');await p.fill('#i-bp','25');await p.click('[data-act=inv-save]');await p.waitForTimeout(500);
ok((await p.evaluate(()=>window.__db.investments.find(i=>i.name==='New fund')))?.type==='fund','Mutual fund saved');
await p.screenshot({path:dir+'out/v45-fund-list.png'});
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
