const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
let posts=[],fail=false;
await p.route(/script\.google\.com/,async r=>{const d=JSON.parse(r.request().postData()||'{}');posts.push(d);if(fail)return r.fulfill({status:500,body:'err'});
  await r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'application/json'},body:JSON.stringify({ok:true,files:(d.files||[]).map(f=>f.name),v:4})})});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E("APP_VERSION")==='2026-12-09.102','version 102');
await E("gsSave({url:'https://script.google.com/macros/s/AKfyTEST/exec',hash:'',fh:{}})");
const keys=()=>posts[posts.length-1].files.map(f=>f.key).join(',');
posts=[];await E("gsSend(true)");ok(posts.length===1&&posts[0].files.length>=4,'first send: every spreadsheet ('+keys()+')');
const all=posts[0].files.length;
posts=[];await E("gsSend(true)");ok(posts.length===0,'nothing changed: nothing sent');ok((await E("gsStatus()")).length>0,'status still fine');
// add an expense in 2026
await E("S.tx.push({id:'x1',kind:'expense',account_id:S.accounts[0].id,amount:12,amount_base:12,rate:1,date:'2026-12-08',description:'Tea',category_id:S.cats.find(c=>c.kind==='expense').id,deleted_at:null,created_at:new Date().toISOString()})");
posts=[];await E("gsSend(false)");ok(posts.length===1&&posts[0].files.length===1&&/2026/.test(posts[0].files[0].name),'one expense: only the 2026 sheet is sent ('+(posts[0]?posts[0].files.map(f=>f.name).join(','):'none')+')');
// a failed send is retried
await E("S.tx.push({id:'x2',kind:'expense',account_id:S.accounts[0].id,amount:5,amount_base:5,rate:1,date:'2026-12-08',description:'Bus',category_id:S.cats.find(c=>c.kind==='expense').id,deleted_at:null,created_at:new Date().toISOString()})");
fail=true;posts=[];await E("gsSend(false)");ok(posts.length===1,'send tried while the sheet server is failing');ok(/failed/i.test(await E("gsStatus()")),'failure shows in the status');
fail=false;posts=[];await E("gsSend(false)");ok(posts.length===1&&posts[0].files.length===1&&/2026/.test(posts[0].files[0].name),'after the failure, the same sheet is sent again');
posts=[];await E("gsSend(true)");ok(posts.length===0,'then up to date again');
// a loan changes only the people sheets, not the year sheet
await E("S.loans.push({id:'ln9',direction:'lent',person:'Test Friend',amount:100,date:'2026-12-08',created_at:new Date().toISOString()})");
posts=[];await E("gsSend(false)");ok(posts.length===1&&!posts[0].files.some(f=>/2026/.test(f.name)),'a new loan does not resend the 2026 sheet ('+(posts[0]?posts[0].files.map(f=>f.name).join(','):'none')+')');
// resend all
await E("openGSheet()");await p.waitForSelector('[data-act=gs-all]',{state:'attached'});posts=[];await E("ACT['gs-all'](document.createElement('button'))");await p.waitForTimeout(300);const nowAll=await E('gsData().files.length');ok(posts.length===1&&posts[0].files.length===nowAll&&nowAll===all+1,'Resend all sheets sends every spreadsheet ('+(posts[0]?posts[0].files.length:0)+' of '+nowAll+')');
ok(errs.length===0,'no page errors '+errs.join(';'));await b.close();process.exit(fails?1:0)})();
