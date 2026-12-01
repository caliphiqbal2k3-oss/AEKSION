const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();
for(const [name,vp] of [['phone',{width:390,height:844,deviceScaleFactor:2}],['lap',{width:1280,height:800}]]){
const ctx=await b.newContext({viewport:vp,colorScheme:'dark'});const p=await ctx.newPage();
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','15191.35');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db,a=d.accounts[0].id,c=d.categories.filter(x=>!x.parent_id)[0].id;d.transactions.push({id:'z1',user_id:'user-1',kind:'expense',amount:26.5,account_id:a,category_id:c,date:new Date().toISOString().slice(0,10),description:'t',rate:1,amount_base:26.5,deleted_at:null,is_refund:false,is_adjustment:false,created_at:new Date().toISOString()});d.settings[0].allowance={[new Date().toISOString().slice(0,7)]:500}});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);
await p.screenshot({path:dir+'out/v55-'+name+'-home.png'});
console.log(name,await p.evaluate(()=>[...document.querySelectorAll('.hero-num,.hero-sub b,.al-num,.hs b')].map(e=>e.innerText.replace(/\s+/g,' ')).join(' | ')));
await ctx.close()}
await b.close()})();
