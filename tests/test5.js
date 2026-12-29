const __three=async p=>p.evaluate(()=>{const m=window.__testHooks.ms(),f=n=>Math.round(n).toLocaleString('en-US');return 'Income (AED) '+f(m.income)+' Spent '+f(m.spent)+' Left '+f(m.net)});
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};const mock=fs.readFileSync(dir+'mock.js','utf8');
const iso=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('en-CA')};
async function mk(b,pre){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());if(pre)await p.addInitScript({content:pre});await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});await p.goto('file://'+dir+'../index.html');
 p.txt=async s=>(await p.locator(s||'body').innerText()).replace(/ /g,' ');return p}
async function setup(p,bal){await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open',String(bal));await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]')}
(async()=>{const b=await chromium.launch();
 // missing tables
 let p=await mk(b,'window.__noLoans=true;');await setup(p,5000);
 ok(true,'app starts even when the loan tables do not exist yet');
 await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=loans]');ok((await p.txt()).toLowerCase().includes('one setup step'),'setup instructions shown');
 await p.evaluate(()=>{window.__copied=null;navigator.clipboard.writeText=t=>{window.__copied=t;return Promise.resolve()}});await p.click('[data-act=copy-sql]');await p.waitForTimeout(150);
 const cp=await p.evaluate(()=>window.__copied);ok(cp&&cp.includes('create table public.loans')&&cp.includes('alter table public.transactions add column loan_id'),'copy button copies the setup script');
 await p.evaluate(()=>{window.__noLoans=false});await p.click('[data-act=retry]');await p.waitForSelector('#tabbar button');await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=loans]');ok((await p.txt()).includes('Add a loan'),'after setup, loans screen works');
 const bal=async()=>{await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=accounts]');return await p.txt()};
 const nw=async()=>{await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=networth]');return (await p.txt('.hero')).replace(/\s+/g,' ')};
 const loansTab=async()=>{await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=loans]')};
 // lend
 await loansTab();await p.click('[data-act=loan-add]');await p.fill('#l-person','Ahmed');await p.fill('#l-amt','500');await p.fill('#l-due',iso(2));await p.click('[data-act=loan-save]');await p.waitForTimeout(250);
 ok((await bal()).includes('AED 4,500.00'),'lending 500 takes it from the account');
 ok((await nw()).includes('AED 5,000'),'net worth unchanged by lending: '+await nw());
 await p.click('[data-go=home]');let k=await __three(p);ok(/Spent\s+0/.test(k),'lending is not spending');
 let t=await p.txt();ok(t.includes('Ahmed')&&t.includes('owes you')&&t.includes('Due in 2 days'),'home shows Ahmed owes you, due in 2 days');
 // partial payment
 await p.click('[data-act=loan]:has-text("Ahmed")');await p.click('[data-act=loan-pay]');await p.fill('#lp-amt','200');await p.click('[data-act=pay-save]');await p.waitForTimeout(250);
 ok((await txt2()).includes('AED 300.00'),'300 still owed after paying 200');
 async function txt2(){return await p.txt('#sheet')}
 await p.click('[data-act=close]');ok((await bal()).includes('AED 4,700.00'),'repayment returns 200 to the account');
 await p.click('[data-go=home]');k=await __three(p);ok(/Income \(AED\)\s+0/.test(k),'repayment is not income: '+k.replace(/\s+/g,' '));
 // overpay
 await loansTab();await p.click('[data-act=loan]:has-text("Ahmed")');await p.click('[data-act=loan-pay]');await p.fill('#lp-amt','400');await p.click('[data-act=pay-save]');await p.waitForTimeout(150);ok((await p.txt('#lp-err')).includes('more than'),'cannot pay back more than owed');await p.click('[data-act=close]');
 // borrowed
 await loansTab();await p.click('[data-act=loan-add]');await p.click('[data-act=l-dir][data-v=borrowed]');await p.fill('#l-person','Ali');await p.fill('#l-amt','1000');await p.click('[data-act=loan-save]');await p.waitForTimeout(250);
 ok((await bal()).includes('AED 5,700.00'),'borrowing 1,000 adds to the account');
 ok((await nw()).includes('AED 5,000')&&(await nw()).includes('Debts AED 1,000'),'net worth: 5,700 + 300 owed to me − 1,000 I owe = 5,000');
 await p.click('[data-go=home]');k=await __three(p);ok(/Income \(AED\)\s+0/.test(k),'borrowing is not income');
 // already happened
 await loansTab();await p.click('[data-act=loan-add]');await p.fill('#l-person','Sara');await p.fill('#l-amt','200');await p.click('[data-act=l-mode][data-v=old]');ok(!(await p.isVisible('#l-acct')),'account hidden for old loans');await p.click('[data-act=loan-save]');await p.waitForTimeout(250);
 ok((await bal()).includes('AED 5,700.00'),'old loan does not change balances');
 // overdue
 await loansTab();await p.click('[data-act=loan-add]');await p.fill('#l-person','Omar');await p.fill('#l-amt','50');await p.fill('#l-date',iso(-10));await p.fill('#l-due',iso(-1));await p.click('[data-act=l-mode][data-v=old]');await p.click('[data-act=loan-save]');await p.waitForTimeout(250);
 await loansTab();ok((await p.txt()).includes('Overdue by 1 day'),'overdue shown');
 // finish Ahmed
 await p.click('[data-act=loan]:has-text("Ahmed")');await p.click('[data-act=loan-pay]');await p.click('[data-act=pay-save]');await p.waitForTimeout(250);ok((await p.txt('#sheet')).includes('fully paid'),'Ahmed fully paid');
 await p.click('[data-act=close]');await loansTab();ok((await p.txt()).toLowerCase().includes('finished'),'finished loans listed separately');
 // delete a payment
 await p.click('[data-act=loan]:has-text("Ahmed")');const before=await p.evaluate(()=>window.__db.transactions.filter(t=>t.loan_id).length);
 await p.click('[data-act=pay-del]');await p.click('[data-act=pay-del]');await p.waitForTimeout(300);
 const after=await p.evaluate(()=>window.__db.transactions.filter(t=>t.loan_id).length);ok(after===before-1,'deleting a payment removes its account entry');
 await p.click('[data-act=close]');
 // activity guard
 await p.click('[data-go=activity]');await p.click('[data-act=edit]:has-text("Lent to Ahmed")');ok((await p.txt('#toast')).includes('Loans'),'loan entries are changed from Loans');
 // delete loan
 await loansTab();await p.click('[data-act=loan]:has-text("Sara")');await p.click('[data-act=loan-del]');await p.click('[data-act=loan-del]');await p.waitForTimeout(250);
 ok((await p.evaluate(()=>window.__db.loans.filter(l=>l.person==='Sara').length))===0,'loan deleted');
 await p.screenshot({path:dir+'out/shot-loans.png'});
 console.log(p.errs.length?p.errs.join('\n'):'no page errors');await p.context().close();
 // overspend warning
 p=await mk(b);await setup(p,1000);
 await p.click('[data-go=plan]');await p.click('[data-act=fund-add]');await p.fill('#fe-name','Savings');await p.click('[data-act=fund-save]');await p.waitForTimeout(200);
 await p.click('[data-act=fund]:has-text("Savings")');await p.click('[data-act=fm][data-v=in]');await p.fill('#fm-amt','800');await p.click('[data-act=fm-save]');await p.waitForTimeout(200);await p.click('[data-act=close]');
 await p.click('.plus');await p.fill('#f-amount','150');await p.click('[data-act=pick-cat]:has-text("Food")');await p.click('#f-save');await p.waitForTimeout(250);
 ok(!(await p.txt('#toast')).includes('set aside'),'no warning when still inside free money (150 of 200)');
 await p.click('.plus');await p.fill('#f-amount','100');await p.click('[data-act=pick-cat]:has-text("Food")');await p.click('#f-save');await p.waitForTimeout(250);
 await p.waitForSelector('#cv-amt');const tt=await p.txt('#sheet');ok(tt.includes('cash in hand')&&tt.includes('below zero')&&tt.includes('50'),'cover prompt opens when cash in hand goes below zero: '+tt.replace(/\s+/g,' ').slice(0,160));await p.click('[data-act=close]');await p.waitForTimeout(150);await p.click('[data-go=home]');ok((await p.txt('.note.bad')).includes('below zero'),'red note stays on home after Not now');
 await p.click('[data-go=home]');ok((await p.txt('.hero')).includes('50'),'home shows negative cash in hand');await p.click('.plus');await p.fill('#f-amount','10');await p.click('[data-act=pick-cat]:has-text("Food")');await p.click('#f-save');await p.waitForTimeout(600);ok((await p.locator('#cv-amt').count())===0,'no new prompt while already below zero');
 console.log(p.errs.length?p.errs.join('\n'):'no page errors');
 console.log(fails?fails+' FAILED':'ALL PASSED');await b.close()})().catch(e=>{console.error('CRASH',e.message.split('\n').slice(0,6).join('\n'));process.exit(1)});
