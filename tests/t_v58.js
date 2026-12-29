const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true},colorScheme:'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-02T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db;const a=d.accounts[0].id;
 d.accounts.push({id:'acc2',user_id:'user-1',name:'Second bank',currency:'AED',kind:'bank',archived:false,opening_balance:3000,rate:1,created_at:'2026-01-01T00:00:00Z'});
 const ex=d.categories.filter(x=>!x.parent_id&&x.kind==='expense')[0].id,inc=d.categories.filter(x=>x.kind==='income');
 const sal=inc.find(c=>/^salary$/i.test(c.name))||inc[0];
 const mk=(id,kind,amt,date,desc,cat,acc,extra)=>d.transactions.push(Object.assign({id,user_id:'user-1',kind,amount:amt,account_id:acc||a,category_id:cat,date,description:desc,rate:1,amount_base:amt,deleted_at:null,is_refund:false,is_adjustment:false,created_at:date+'T09:00:00Z'},extra||{}));
 mk('t1','expense',100,'2026-12-01','Past spend',ex);mk('t2','expense',700,'2026-12-20','Future rent',ex);
 mk('t3','income',5000,'2026-12-01','Pay',sal.id);mk('t4','income',300,'2026-12-02','Side job',inc.find(c=>c.id!==sal.id)?inc.find(c=>c.id!==sal.id).id:sal.id);
 d.loans=d.loans||[];d.loan_payments=d.loan_payments||[];
 d.loans.push({id:'l1',user_id:'user-1',direction:'lent',person:'Harun',amount:1000,date:'2026-12-01',due_date:null,note:'Rent help',created_at:'2026-12-01T10:00:00Z'});
 mk('t5','expense',1000,'2026-12-01','Lent to Harun',null,'acc2',{is_adjustment:true,loan_id:'l1'});
 d.loan_payments.push({id:'p1',user_id:'user-1',loan_id:'l1',amount:200,date:'2026-12-02',created_at:'2026-12-02T10:00:00Z'});
 d.funds.push({id:'f1',user_id:'user-1',name:'Savings',kind:'savings',target_amount:5000,target_date:null,archived:false,sort:0,created_at:'2026-11-01T00:00:00Z'});d.salary_split=d.salary_split||[];d.salary_split.push({id:'r1',user_id:'user-1',fund_id:'f1',mode:'percent',value:10,active:true,sort:0,created_at:'2026-11-01T00:00:00Z'});});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
// 12: split prefill uses the Salary category
const pre=await p.evaluate(()=>{const f=document.querySelector('[data-act=add]');return null});
await p.click('[data-go=plan]');await p.waitForTimeout(300);
await p.click('[data-act=ptab][data-v=split]');await p.waitForTimeout(200);
// need a fund and a rule for the split sheet; open the sheet directly
const sp=await p.$('[data-act=split-open]');
if(sp){await sp.click();await p.waitForTimeout(300);const v=await p.inputValue('#sp-amt');ok(v==='5000'||v==='5000.00','split starts from the Salary entry, not the latest income ('+v+')');await p.click('[data-act=close]');await p.waitForTimeout(200)}else ok(false,'split button missing');
// 2: statement leaves out upcoming
await p.click('[data-go=activity]');await p.waitForTimeout(200);
await p.evaluate(()=>{const b=document.querySelector('[data-act=sm-open]');if(b)b.click()});await p.waitForTimeout(500);
let t=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));
if(!/Statement/.test(t)){await p.click('[data-go=home]');await p.waitForTimeout(300);await p.click('[data-act=sm-open]');await p.waitForTimeout(500);t=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '))}
ok(/SPENT(\s*·\s*[A-Z]{3})?\s*100\.00/i.test(t),'statement spent counts only past entries: '+(t.match(/SPENT(\s*·\s*[A-Z]{3})?\s*[\d,\.]+/i)||[''])[0]);
ok(/upcoming, not counted yet/i.test(t)&&/Future rent/.test(t),'future entry listed under Upcoming');
// 1 and 3: single loan sheet
await p.click('[data-go=wealth]');await p.waitForTimeout(300);
const lt=await p.$('[data-act=wtab][data-v=loans]');if(lt){await lt.click();await p.waitForTimeout(300)}
await p.click('[data-act=loan][data-id=l1]');await p.waitForTimeout(300);
ok(!!(await p.$('[data-act=person-stmt]')),'single-loan sheet has Send statement (PDF)');
await p.click('[data-act=loan-pay]');await p.waitForTimeout(300);
const sel=await p.inputValue('#lp-acct');ok(sel==='acc2','repayment starts on the account the loan left from ('+sel+')');
await p.click('[data-act=close]');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await ctx.close();await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
