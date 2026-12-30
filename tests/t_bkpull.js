const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
for(const withServer of [false,true]){
const ctx=await b.newContext({viewport:{width:1280,height:800}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const day=new Date().toLocaleDateString('en-CA');
await p.evaluate(([w,day])=>{const d=window.__db,a=d.accounts[0].id,c=d.categories.filter(x=>!x.parent_id)[0].id;for(let i=0;i<12;i++)d.transactions.push({id:'q'+i,user_id:'user-1',kind:'expense',amount:5,account_id:a,category_id:c,date:day,description:'t',rate:1,amount_base:5,deleted_at:null,is_refund:false,is_adjustment:false,created_at:day+'T10:00:00Z'});
 d.push_prefs=d.push_prefs||[];d.push_prefs.push({id:'pp1',user_id:'user-1',tz:'Asia/Dubai',last_backup:w?day:null});try{localStorage.clear()}catch(e){}},[withServer,day]);
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(2000);
const has=await p.evaluate(()=>/Monthly backup/.test(document.body.innerText));
ok(withServer?!has:has,withServer?'banner clears when the server already has a backup from another device':'banner shows when no backup exists anywhere');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));await ctx.close()}
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
