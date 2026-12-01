const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1280,height:800},colorScheme:'dark'});const p=await ctx.newPage();
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const mon=new Date().toISOString().slice(0,7);await p.evaluate(m=>{window.__db.settings[0].allowance={[m]:500};const d=window.__db;d.transactions.push({id:'z1',user_id:'user-1',kind:'expense',amount:900,account_id:d.accounts[0].id,category_id:d.categories.filter(x=>!x.parent_id)[0].id,date:new Date().toISOString().slice(0,10),description:'t',rate:1,amount_base:900,deleted_at:null,is_refund:false,is_adjustment:false,created_at:new Date().toISOString()})},mon);
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);
await p.screenshot({path:dir+'out/v51-lap-home.png'});await b.close()})();
