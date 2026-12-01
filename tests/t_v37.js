const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
async function boot(sch,flag){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:sch||'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});if(flag)await p.addInitScript({content:flag});await p.addInitScript({content:mock});
 await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1600');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
 const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
 await p.evaluate(()=>{const d=window.__db;d.funds.push({id:'f1',user_id:'user-1',name:'Savings',kind:'savings',target_amount:5000,target_date:null,archived:false,sort:0,created_at:'2026-11-01T00:00:00Z'},{id:'f2',user_id:'user-1',name:'Travel',kind:'savings',target_amount:2000,target_date:null,archived:false,sort:1,created_at:'2026-11-01T00:00:00Z'});
  d.fund_moves.push({id:'m1',user_id:'user-1',fund_id:'f1',kind:'in',amount:1000,date:'2026-11-01',note:null,transfer_group:null,created_at:'2026-11-01T00:00:00Z'},{id:'m2',user_id:'user-1',fund_id:'f2',kind:'in',amount:300,date:'2026-11-01',note:null,transfer_group:null,created_at:'2026-11-01T00:00:00Z'})});
 await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);return p}
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC','base64');
const f1=(n)=>({name:n||'r.png',mimeType:'image/png',buffer:PNG});
const bal=p=>p.evaluate(()=>window.__testHooks.peek());
const txt=p=>p.evaluate(()=>document.body.innerText);
const p=await boot('dark');
const b0=await bal(p);
// lend 500: auto split cash 300 + Savings 200
await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=loans]');await p.click('[data-act=loan-add]');await p.waitForSelector('#l-src');
ok(await p.evaluate(()=>!!document.querySelector('#rc-pend')),'new loan form offers a photo field');
await p.fill('#l-person','Salman');await p.fill('#l-amt','500');
await p.setInputFiles('#rc-pend',[f1('sent.png')]);
await p.click('[data-act=loan-save]');await p.waitForFunction(()=>window.__db.loan_receipts.length>=1,null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(300);
let db=await p.evaluate(()=>({r:window.__db.loan_receipts,f:Object.keys(window.__files||{})}));
ok(db.r.length===1&&db.r[0].kind==='loan'&&db.r[0].parent_id===null&&db.f.length===1&&db.f[0].startsWith('user-1/'),'photo saved with the new loan (row + file in the user folder)');
await p.waitForSelector('.hlist .prow2[data-act=loan]');await p.click('.hlist .prow2[data-act=loan]');await p.waitForTimeout(300);
ok((await txt(p)).includes('500'),'loan sheet opens');
// add extra charge 26.5 with a photo
await p.click('[data-act=extra-add]');await p.waitForSelector('#x-amt');
ok((await txt(p)).includes('does not move any money'),'extra-charge form explains it moves no money');
await p.fill('#x-amt','26.5');await p.fill('#x-note','ADIB minimum balance fee');await p.setInputFiles('#rc-pend',[f1('fee.png')]);
const tx0=await p.evaluate(()=>[window.__db.transactions.length,window.__db.fund_moves.length]);
await p.click('[data-act=extra-save]');await p.waitForFunction(()=>window.__db.loan_receipts.some(r=>r.kind==='extra'),null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(500);
const tx1=await p.evaluate(()=>[window.__db.transactions.length,window.__db.fund_moves.length]);
ok(tx0[0]===tx1[0]&&tx0[1]===tx1[1],'extra charge creates no transaction and no fund move (nothing deducted twice)');
let t=await txt(p);ok(/526\.5/.test(t),'he now owes 526.50 -> '+(t.match(/[\d,]+\.50/g)||[]).join(','));
ok(t.includes('Includes extra charges of')&&t.includes('ADIB minimum balance fee'),'extra charge listed with its note');
db=await p.evaluate(()=>({x:window.__db.loan_extras,r:window.__db.loan_receipts}));
ok(db.x.length===1&&db.x[0].amount===26.5&&db.r.some(r=>r.kind==='extra'&&r.parent_id===db.x[0].id),'extra saved and its photo linked to it');
await p.screenshot({path:dir+'out/v37-loan.png',fullPage:false});
// receipts sheet for the loan: view, add, delete
await p.click('.btn[data-act=rcp][data-k=loan]');await p.waitForSelector('.rcp-th');await p.waitForTimeout(400);
ok(await p.evaluate(()=>!!document.querySelector('.rcp-th img')),'receipt thumbnail loads from private storage');
await p.screenshot({path:dir+'out/v37-receipts.png'});
await p.setInputFiles('#rc-add',[f1('b.png'),f1('c.png')]);await p.waitForTimeout(900);
ok(await p.evaluate(()=>document.querySelectorAll('.rcp-th').length===3),'two more photos added (3 total on the loan)');
await p.click('.rcp-th');await p.waitForSelector('#rcp-ov img');
await p.screenshot({path:dir+'out/v37-viewer.png'});
await p.click('[data-act=rcp-del]');await p.click('[data-act=rcp-del]');await p.waitForTimeout(600);
ok(await p.evaluate(()=>document.querySelectorAll('.rcp-th').length===2&&!document.querySelector('#rcp-ov')&&window.__db.loan_receipts.filter(r=>r.kind==='loan').length===2),'deleting a photo removes the row and closes the viewer');
ok(await p.evaluate(()=>Object.keys(window.__files).length===3),'deleted photo also removed from storage');
await p.click('#sheet [data-act=loan]');await p.waitForTimeout(300);
// partial payment 263.25 to the first account, same way
await p.click('[data-act=loan-pay]');await p.fill('#lp-amt','263.25');
ok(await p.evaluate(()=>!document.querySelector('#lp-dest-wrap').hidden),'partial payment asks where the money goes');
await p.setInputFiles('#rc-pend',[f1('pay1.png')]);
await p.click('[data-act=pay-save]');await p.waitForFunction(()=>window.__db.loan_receipts.some(r=>r.kind==='payment'),null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(500);
let m=await p.evaluate(()=>window.__db.fund_moves.filter(x=>x.kind==='in'&&x.transfer_group));
ok(m.length===1&&m[0].fund_id==='f1'&&m[0].amount===100,'half of 526.50 repaid -> 100 back to Savings (proportional) -> '+JSON.stringify(m.map(x=>x.amount)));
ok(await p.evaluate(()=>window.__db.loan_receipts.some(r=>r.kind==='payment')),'payment photo saved');
// pay the rest in full: dest select must show because extras exist
await p.click('[data-act=loan-pay]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>!document.querySelector('#lp-dest-wrap').hidden)&&(await txt(p)).includes('extra part goes to cash'),'full payment with extras still asks where it goes');
await p.click('[data-act=pay-save]');await p.waitForTimeout(900);
m=await p.evaluate(()=>window.__db.fund_moves.filter(x=>x.kind==='in'&&x.transfer_group));
const back=m.reduce((s,x)=>s+x.amount,0);
ok(back===200&&m.every(x=>x.fund_id==='f1'),'Savings got exactly its 200 back; the 26.5 extra went to cash (no fund move) -> '+back);
const b1=await bal(p);
ok(Math.abs(b1.f1-b0.f1)<0.001&&Math.abs(b1.f2-b0.f2)<0.001,'both funds are back to the start');
ok(Math.abs(b1.cash-(b0.cash+26.5))<0.001,'cash is up by the 26.5 extra he paid -> '+b0.cash+' to '+b1.cash);
t=await txt(p);ok(t.includes('fully paid'),'loan shows fully paid');
// cannot delete the extra while paid back more than the loan
await p.click('[data-act=extra-del]');await p.click('[data-act=extra-del]');await p.waitForTimeout(400);
ok(await p.evaluate(()=>window.__db.loan_extras.length===1),'extra charge cannot be deleted after it was paid');
// backup contains new tables
const bk=JSON.parse((await bal(p)).backup);ok(bk.loan_extras.length===1&&bk.loan_receipts.length>=3,'backup file includes extra charges and receipt records');
// delete payments then the extra -> photo and file removed
while(await p.$('[data-act=pay-del]')){await p.click('[data-act=pay-del]');await p.click('[data-act=pay-del]');await p.waitForTimeout(500)}
ok(await p.evaluate(()=>!window.__db.loan_receipts.some(r=>r.kind==='payment')&&Object.keys(window.__files).length===3),'deleting payments removes their photos');
await p.click('[data-act=extra-del]');await p.click('[data-act=extra-del]');await p.waitForTimeout(500);
ok(await p.evaluate(()=>window.__db.loan_extras.length===0&&!window.__db.loan_receipts.some(r=>r.kind==='extra')&&Object.keys(window.__files).length===2),'deleting the extra removes its photo too');
// delete loan removes the rest
await p.click('[data-act=loan-del]');await p.click('[data-act=loan-del]');await p.waitForTimeout(700);
ok(await p.evaluate(()=>window.__db.loans.length===0&&window.__db.loan_receipts.length===0&&Object.keys(window.__files).length===0),'deleting the loan removes all its photos and files');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
// photo storage missing: loan still saves, message shown
const p2=await boot('dark','window.__noBucket=true;');
await p2.click('[data-go=wealth]');await p2.click('[data-act=wtab][data-v=loans]');await p2.click('[data-act=loan-add]');await p2.waitForSelector('#l-src');
await p2.fill('#l-person','Ali');await p2.fill('#l-amt','100');await p2.setInputFiles('#rc-pend',[f1()]);await p2.click('[data-act=loan-save]');await p2.waitForFunction(()=>/photo was not added/.test(document.getElementById('toast').innerText),null,{timeout:8000}).catch(()=>{});
ok(await p2.evaluate(()=>window.__db.loans.length===1&&window.__db.loan_receipts.length===0),'loan saved even when the photo upload failed');
ok((await txt(p2)).includes('photo was not added'),'user told the photo was not added');
// setup not run yet: loans work, extras area shows the setup step
const p3=await boot('light','window.__noExtras=true;');
await p3.click('[data-go=wealth]');await p3.click('[data-act=wtab][data-v=loans]');await p3.click('[data-act=loan-add]');await p3.waitForSelector('#l-src');
ok(await p3.evaluate(()=>!document.querySelector('#rc-pend')),'no photo field before setup');
await p3.fill('#l-person','Omar');await p3.fill('#l-amt','100');await p3.click('[data-act=loan-save]');await p3.waitForSelector('.hlist .prow2[data-act=loan]');
await p3.click('.hlist .prow2[data-act=loan]');await p3.waitForTimeout(300);
ok(/extra charges and receipts/i.test(await txt(p3))&&await p3.evaluate(()=>!!document.querySelector('[data-act=copy-sql2]')),'extras show a setup step when tables are missing');
await p3.screenshot({path:dir+'out/v37-setup.png'});
ok(await p3.evaluate(()=>{const q=window.__testHooks.peek().sql;return q.includes('create table public.loan_extras')&&q.includes('storage.buckets')}),'setup script text included');
ok(p3.errs.length===0,'no page errors (setup case) '+p3.errs.join('|'));
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
