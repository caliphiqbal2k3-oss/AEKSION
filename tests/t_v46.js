const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';fs.mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'light'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const base={user_id:'user-1',currency:'AED',fees:0,price_updated_at:new Date().toISOString(),status:'open',sold_date:null,sold_price:null,sale_fees:0,notes:null,created_at:'2026-10-01T00:00:00Z'};
 window.__db.investments.push(Object.assign({},base,{id:'i1',name:'Apple- USA',type:'stock',platform:'Sarwa',quantity:1.04,buy_price:913.46,buy_date:'2026-04-15',current_price:1313.46}),
 Object.assign({},base,{id:'i2',name:'MBF',type:'fund',platform:'Meezan Bank',quantity:433.15,buy_price:0.3367,fees:0,buy_date:'2025-05-27',current_price:0.3618}),
 Object.assign({},base,{id:'i4',name:'Loser',type:'stock',platform:'Sarwa',quantity:2,buy_price:100,buy_date:'2026-05-01',current_price:80}),Object.assign({},base,{id:'i3',name:'MIF',type:'fund',platform:'Meezan Bank',quantity:72.91,buy_price:2.0005,fees:3.5,buy_date:'2025-05-30',current_price:2.1})  )});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(500);
await p.click('[data-go=wealth]');await p.waitForTimeout(200);await p.click('[data-act=wtab][data-v=investments]');await p.waitForTimeout(250);
const t=await p.evaluate(()=>document.body.innerText);
ok(await p.evaluate(()=>{const r=[...document.querySelectorAll('[data-act=inv]')].find(x=>/Apple/.test(x.innerText));return !!r.querySelector('.putin svg')&&/950\s*AED\s*1,366/.test(r.innerText.replace(/\s+/g,' ').replace(/(\d) AED/,'$1 AED'))}),'Apple row: coin icon + 950 beside AED 1,366');
ok(await p.evaluate(()=>{const g=n=>[...document.querySelectorAll('[data-act=inv]')].find(x=>x.innerText.indexOf(n)===0);const col=n=>{const a=g(n).querySelector('.putin').nextElementSibling;return a.className};return col('Apple')==='pos'&&col('Loser')==='neg'}),'arrow is green (pos) for a gain and red (neg) for a loss');
ok(!/Put in AED/i.test(t),'no long text any more');
const mif=await p.evaluate(()=>{const r=[...document.querySelectorAll('[data-act=inv]')].find(x=>/MIF/.test(x.innerText));return r.innerText});
const cost=Math.round(72.91*2.0005+3.5);ok(new RegExp('\\b'+cost+'\\s+AED').test(mif),'MIF "put in" includes the fee: '+mif.replace(/\s+/g,' '));
await p.evaluate(()=>{const h=[...document.querySelectorAll('h2')].find(x=>/holdings/i.test(x.textContent));h&&h.scrollIntoView()});await p.waitForTimeout(150);
await p.screenshot({path:dir+'out/v46-holdings.png'});
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
