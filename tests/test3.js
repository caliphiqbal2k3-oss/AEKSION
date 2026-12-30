const __three=async p=>p.evaluate(()=>{const m=window.__testHooks.ms(),f=n=>Math.round(n).toLocaleString('en-US');return 'Income (AED) '+f(m.income)+' Spent '+f(m.spent)+' Left '+f(m.net)});
const {chromium}=require('playwright');const fs=require('fs');
const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const mock=fs.readFileSync(dir+'mock.js','utf8');
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();const errs=[];
 p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());
 await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});await p.goto('file://'+dir+'../index.html');
 let t;const txt=async s=>(await p.locator(s||'body').innerText()).replace(/ /g,' ');
 const hero=async()=>(await txt('.hero')).replace(/\s+/g,' ');
 const sh=ms=>p.waitForTimeout(ms||150);
 const addTx=async(kind,amt,cat,desc,sub)=>{await p.click('.plus');if(kind!=='expense')await p.click('[data-act=form-kind][data-v='+kind+']');await p.fill('#f-amount',String(amt));await p.click('[data-act=pick-cat]:has-text("'+cat+'")');if(sub)await p.click('[data-act=pick-cat]:has-text("'+sub+'")');await p.fill('#f-desc',desc);await p.click('#f-save');await sh(250)};
 await p.fill('#em','a@b.c');await p.fill('#pw','good');ok(await p.locator('img.logo').count()===1,'logo on sign-in');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','10000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');
 ok((await p.locator('#tabbar button').count())===5,'five tabs');
 // ---- funds
 await p.click('[data-go=plan]');ok((await txt()).includes('No funds yet'),'empty funds state');
 await p.click('[data-act=fund-add]');await p.fill('#fe-name','Emergency');await p.click('[data-act=fe-kind][data-v=emergency]');ok(await p.isVisible('#fe-months'),'months field for emergency');await p.click('[data-act=fund-save]');await sh();
 await p.click('[data-act=fund-add]');await p.fill('#fe-name','Travel');await p.click('[data-act=fe-kind][data-v=goal]');await p.fill('#fe-target','3000');
 const d=new Date();d.setMonth(d.getMonth()+6);await p.fill('#fe-date',d.toLocaleDateString('en-CA'));await p.click('[data-act=fund-save]');await sh();
 ok((await p.evaluate(()=>window.__db.funds.length))===2,'two funds created');
 // add money
 await p.click('[data-act=fund][data-id]:has-text("Travel")');await p.click('[data-act=fm][data-v=in]');await p.fill('#fm-amt','500');await p.click('[data-act=fm-save]');await sh(250);
 t=await txt('#sheet');ok(t.includes('AED 500.00')&&t.includes('1 of')===false,'fund shows 500 after adding');
 ok((await txt('#sheet')).includes('needs')&&(await txt('#sheet')).includes('a month'),'monthly need shown for deadline: '+(await txt('#sheet')).match(/needs[^·\n]*/));
 await p.fill('#fm-amt','x').catch(()=>{});
 await p.click('[data-act=fm][data-v=in]');await p.fill('#fm-amt','99999');await p.click('[data-act=fm-save]');await sh();ok((await txt('#fm-err')).includes('more than your cash in hand'),'cannot set aside more than free money');await p.click('[data-act=close]');
 let txs=await p.evaluate(()=>window.__db.transactions.length);ok(txs===0,'funds did not create transactions');
 await p.click('[data-go=home]');ok((await hero()).includes('AED 9,500'),'safe to spend 9,500 after setting aside 500: '+await hero());
 await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=networth]');ok((await txt('.hero')).includes('AED 10,000'),'net worth unchanged by funds');
 // take out too much, move
 await p.click('[data-go=plan]');await p.click('[data-act=fund]:has-text("Travel")');await p.click('[data-act=fm][data-v=out]');await p.fill('#fm-amt','600');await p.click('[data-act=fm-save]');await sh();ok((await txt('#fm-err')).includes('only has'),'cannot take out more than the fund holds');await p.click('[data-act=close]');
 await p.click('[data-act=fund]:has-text("Travel")');await p.click('[data-act=fm][data-v=move]');await p.fill('#fm-amt','200');await p.click('[data-act=fm-save]');await sh(250);
 let bal=await p.evaluate(()=>{const f=window.__db.fund_moves;const s={};f.forEach(m=>s[m.fund_id]=(s[m.fund_id]||0)+(m.kind==='in'?m.amount:-m.amount));return Object.values(s).sort((a,b)=>a-b)});
 ok(JSON.stringify(bal)===JSON.stringify([200,300]),'move 200: balances 300 and 200 '+bal);
 const grp=await p.evaluate(()=>window.__db.fund_moves.filter(m=>m.transfer_group).length);ok(grp===2,'move recorded as a linked pair');
 await p.click('[data-act=close]');await p.click('[data-go=home]');ok((await hero()).includes('AED 9,500'),'moving between funds does not change safe to spend');
 // delete one half of a move removes both
 await p.click('[data-go=plan]');await p.click('[data-act=fund]:has-text("Emergency")');await p.click('[data-act=fmove-del]');await p.click('[data-act=fmove-del]');await sh(300);
 ok((await p.evaluate(()=>window.__db.fund_moves.length))===1,'deleting a move removes both halves');await p.click('[data-act=close]');
 // ---- salary split rules
 await p.click('[data-act=ptab][data-v=split]');ok((await txt()).includes('No rules yet'),'no rules yet');
 await p.click('[data-act=rule-add]');await p.selectOption('#r-fund',{label:'Emergency'});await p.fill('#r-val','20');await p.click('[data-act=rule-save]');await sh();
 await p.click('[data-act=rule-add]');await p.selectOption('#r-fund',{label:'Travel'});await p.selectOption('#r-mode','fixed');await p.fill('#r-val','300');await p.click('[data-act=rule-save]');await sh();
 t=await txt();ok(t.includes('20% of salary')&&t.includes('AED 300.00 fixed')&&t.includes('the rest stays free to spend'),'rules summary: '+t.match(/20% of[^\n]*/));
 await p.click('[data-act=rule-add]');await p.fill('#r-val','150');await p.selectOption('#r-mode','percent');await p.click('[data-act=rule-save]');ok((await txt('#r-err')).includes('100'),'percent over 100 rejected');await p.click('[data-act=close]');
 // salary income -> offered split
 await p.click('.plus');await p.click('[data-act=form-kind][data-v=income]');await p.fill('#f-amount','5000');await p.click('[data-act=pick-cat]:has-text("Salary")');await p.fill('#f-desc','Salary');await p.click('#f-save');await sh(250);
 ok(await p.isVisible('#tact')&&(await txt('#toast')).includes('Split salary'),'split offered after saving salary');
 await p.click('#tact');await sh();t=await txt('#sp-prev');ok(t.includes('AED 1,000.00')&&t.includes('AED 300.00')&&t.includes('AED 3,700.00'),'split preview 1,000 + 300, rest 3,700: '+t.replace(/\s+/g,' '));
 await p.click('[data-act=split-save]');await sh(300);
 const sm=await p.evaluate(()=>window.__db.fund_moves.filter(m=>m.note==='Salary split').map(m=>m.amount).sort((a,b)=>a-b));ok(JSON.stringify(sm)==='[300,1000]','split created two fund entries '+sm);
 await p.click('[data-go=home]');ok((await hero()).includes('AED 13,200'),'safe to spend: 15,000 − (500−200... funds 1,800): '+await hero());
 const inc=await __three(p);ok(/Income \(AED\)\s+5,000/.test(inc),'split is not extra income: '+inc.replace(/\s+/g,' '));
 await p.click('[data-go=plan]');await p.click('[data-act=ptab][data-v=split]');await p.click('[data-act=split-open]');await sh();ok((await txt('#sheet')).includes('already split'),'warns about splitting twice in a month');
 await p.fill('#sp-amt','99999');await p.click('[data-act=split-save]');await sh();ok((await txt('#sp-err')).includes('Add your salary first')||(await txt('#sp-err')).includes('free'),'cannot split more than you have');await p.click('[data-act=close]');
 // ---- budgets
 await p.click('[data-act=ptab][data-v=budgets]');ok((await txt()).includes('No budgets yet'),'no budgets yet');
 await p.click('[data-act=bud-add]');await p.selectOption('#b-cat',{label:'Food'});await p.fill('#b-lim','1000');await p.click('[data-act=bud-save]');await sh();
 await addTx('expense',700,'Food','Shop','Groceries');
 ok(!(await txt('#toast')).includes('budget'),'no alert at 70%');
 await addTx('expense',150,'Food','Shop2','Groceries');
 ok((await txt('#toast')).includes('85% of its budget'),'warning at 85%: '+await txt('#toast'));
 await addTx('expense',200,'Food','Shop3','Groceries');
 ok((await txt('#toast')).includes('over budget by AED 50'),'over-budget alert: '+await txt('#toast'));
 await p.click('[data-go=home]');ok((await txt('#budalert')).includes('over budget by AED 50'),'home alert');
 await p.click('[data-go=plan]');await p.click('[data-act=ptab][data-v=budgets]');t=await txt();ok(t.includes('Over by AED 50.00')&&t.includes('AED 1,050.00 / AED 1,000.00'),'budget page shows overspend');
 // refund reduces
 await p.click('.plus');await p.click('[data-act=form-kind][data-v=income]');await p.click('[data-act=form-refund][data-v=true]');await p.fill('#f-amount','100');await p.click('[data-act=pick-cat]:has-text("Food")');await p.fill('#f-desc','Return');await p.click('#f-save');await sh(250);
 await p.click('[data-go=plan]');await p.click('[data-act=ptab][data-v=budgets]');ok((await txt()).includes('AED 950.00 / AED 1,000.00'),'refund lowers budget spend');
 await p.click('[data-act=bud]:has-text("Food")');await p.click('[data-act=bud-del]');await sh();ok((await p.evaluate(()=>window.__db.budgets.length))===0,'budget removed');
 // ---- emergency months
 await p.screenshot({path:dir+'out/dbg.png'});console.log('HTML',(await p.evaluate(()=>document.querySelector('.pagehead')&&document.querySelector('.pagehead').outerHTML)));await p.click('[data-go=settings]');await p.click('[data-act=cats]');await sh();
 await p.click('[data-act=cat-ess]:near(:text("Food"))').catch(()=>{});await p.click('[data-act=close]');
 const essId=await p.evaluate(()=>{const c=window.__db.categories.find(x=>x.name==='Food'&&!x.parent_id);return c&&c.id});
 await p.evaluate(id=>{const c=window.__db.categories.find(x=>x.id===id);c.essential=true},essId);
 // last month spending 1,200 of Food
 await p.evaluate(id=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);const acct=window.__db.accounts[0].id;window.__db.transactions.push({id:'old1',user_id:'user-1',kind:'expense',account_id:acct,category_id:window.__db.categories.find(x=>x.parent_id===id).id,date:d.toLocaleDateString('en-CA'),amount:1200,rate:1,amount_base:1200,description:'old',is_refund:false,is_adjustment:false,deleted_at:null,created_at:new Date().toISOString(),to_account_id:null})},essId);
 await p.click('[data-act=signout]');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#tabbar button');await sh();
 await p.click('[data-go=home]');
 await p.click('[data-go=plan]');await p.click('[data-act=ptab][data-v=funds]');t=await txt('#emcard');
 // essentials last month 1200; emergency fund holds 1,000 -> 0.8 of 6 months
 ok(t.includes('0.8')&&t.includes('goal 6')&&t.includes('1,200'),'emergency fund months covered: '+t.replace(/\s+/g,' '));
 await p.click('[data-go=home]');ok((await txt()).includes('EMERGENCY FUND')||(await txt()).includes('Emergency fund'),'emergency card on home');
 await p.click('[data-go=plan]');await p.screenshot({path:dir+'out/shot-plan-light.png'});
 await p.click('[data-act=ptab][data-v=budgets]');await p.screenshot({path:dir+'out/shot-bud-light.png'});
 await p.click('[data-act=ptab][data-v=split]');await p.screenshot({path:dir+'out/shot-split-light.png'});
 await p.click('[data-go=home]');await p.screenshot({path:dir+'out/shot-home3-light.png'});
 await p.emulateMedia({colorScheme:'dark'});await p.click('[data-go=plan]');await p.click('[data-act=ptab][data-v=funds]');await p.screenshot({path:dir+'out/shot-plan-dark.png'});
 ok(!(await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)),'no horizontal scroll');
 console.log(errs.length?errs.join('\n'):'no page errors');console.log(fails?fails+' FAILED':'ALL PASSED');await b.close();
})().catch(e=>{console.error('TEST CRASH',e.message.split('\n').slice(0,6).join('\n'));process.exit(1)});
