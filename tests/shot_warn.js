const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();const files=[];
for(const [nm,al] of [['ontrack',1000],['slow',100],['over',20]]){
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true}});const p=await ctx.newPage();
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','15191.35');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate((al)=>{const d=window.__db,a=d.accounts[0].id,c=d.categories.filter(x=>!x.parent_id&&x.kind==='expense')[0].id;d.transactions.push({id:'z1',user_id:'user-1',kind:'expense',amount:30,account_id:a,category_id:c,date:new Date().toLocaleDateString('en-CA'),description:'Lunch',rate:1,amount_base:30,deleted_at:null,is_refund:false,is_adjustment:false,created_at:new Date().toISOString()});d.settings[0].allowance={[new Date().toLocaleDateString('en-CA').slice(0,7)]:al}},al);
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(700);
const f=dir+'out/warn-'+nm+'.png';await (await p.$('.card.allow')).screenshot({path:f});files.push(f);await ctx.close()}
await b.close();console.log(files.join(' '))})();
