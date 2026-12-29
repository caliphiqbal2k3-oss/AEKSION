const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
for(const [nm,vp] of [['laptop',{width:1280,height:800}],['phone',{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true}]]){
const ctx=await b.newContext({viewport:vp,colorScheme:'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','7.44');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db;d.investments=d.investments||[];d.investments.push({id:'iv1',user_id:'user-1',name:'Fund',type:'stock',quantity:1,current_price:1120,buy_price:1000,status:'open',fees:0,sale_fees:0,created_at:new Date().toISOString()});
 d.liabilities.push({id:'db1',user_id:'user-1',name:'Loan',balance:8779,min_payment:0,updated_at:new Date().toISOString(),created_at:new Date().toISOString()});
 const a=d.accounts[0].id,c=d.categories.filter(x=>!x.parent_id&&x.kind==='expense')[0].id;
 d.transactions.push({id:'big',user_id:'user-1',kind:'expense',amount:3320,account_id:a,category_id:c,date:new Date().toLocaleDateString('en-CA'),description:'x',rate:1,amount_base:3320,deleted_at:null,is_refund:false,is_adjustment:false,created_at:new Date().toISOString()})});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const s=document.querySelector('.nwhero .stack');if(!s)return null;const w=[...s.children].map(i=>parseFloat(i.style.width)||0);return {w,sum:w.reduce((a,x)=>a+x,0),lg:document.querySelector('.nwhero .legend').innerText}});
console.log(nm,JSON.stringify(r));
ok(r&&r.sum<=100.5&&r.w.filter(x=>x>0).length>=2,nm+': bar shows several pieces, not just one (sum '+(r&&r.sum)+')');
ok(r&&/below zero/i.test(r.lg),nm+': note that accounts are below zero');
await p.screenshot({path:dir+'out/v56-'+nm+'-nw.png'});
// 1 year tab
await p.click('[data-act=home-tab][data-v=year]');await p.waitForTimeout(250);
ok(await p.evaluate(()=>{const c=document.querySelector('.hseg').parentElement.querySelector('svg.chart');return !!c&&c.querySelectorAll('rect').length===24}),nm+': 1 year tab draws 12 months (24 bars)');
await p.screenshot({path:dir+'out/v56-'+nm+'-year.png'});
await p.click('[data-act=home-tab][data-v=six]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.querySelector('.hseg').parentElement.querySelectorAll('svg.chart rect').length===12),nm+': 6 months tab still 6 months');
ok(p.errs.length===0,nm+': no page errors '+p.errs.join('|'));await ctx.close()}
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
