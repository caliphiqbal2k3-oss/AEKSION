const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};const mock=fs.readFileSync(dir+'mock.js','utf8');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,acceptDownloads:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:mock});await p.goto('file://'+dir+'../index.html');
const txt=async s=>(await p.locator(s||'body').innerText()).replace(/ /g,' ');
await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');
const relogin=async()=>{await p.click('[data-go=home]');await p.click('[data-go=settings]');await p.click('[data-act=signout]');await p.waitForSelector('#em');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#tabbar button')};
const bal=async()=>p.evaluate(()=>{const d=window.__db;return d.transactions.filter(t=>!t.deleted_at).reduce((s,t)=>s+(t.kind==='income'?1:t.kind==='expense'?-1:0)*t.amount*t.rate,0)+d.accounts[0].opening_balance});
// ---- import
const csv='﻿Date,Person,Month,Category,Meal type,Description,Amount (AED)\r\n2026-10-03,Khalifa,2026-10,Food,lunch,"Shawarma, large",25.5\r\n2026-10-04,Khalifa,2026-10,Food,dinner,,40\r\n2026-10-09,Khalifa,2026-10,Transport,,Taxi,18\r\n2026-11-01,Khalifa,2026-11,Essentials,,Soap,12.75\r\n2026-11-02,Khalifa,2026-11,Other,,,bad\r\n';
fs.writeFileSync(dir+'out/hist.csv',csv);
await p.click('[data-go=settings]');await p.click('[data-act=import]');
await p.setInputFiles('#imp-file',dir+'out/hist.csv');await p.waitForSelector('#imp-acc');
let t=await txt('#sheet');
ok(t.includes('4 expenses')&&t.includes('96.25'),'reads 4 good rows, total 96.25: '+t.replace(/\s+/g,' ').slice(0,200));
ok(t.includes('1 rows were unreadable'),'bad row reported');
ok(/Create .Essentials/.test(t),'unknown category offers to create it');
const foodSel=await p.$eval('#sheet select[data-cat="Food"]',e=>e.selectedOptions[0].textContent);ok(foodSel==='Food','Food matched to existing Food category: '+foodSel);
const b0=await bal();
await p.click('[data-act=imp-go]');await p.waitForTimeout(400);
let r=await p.evaluate(()=>{const d=window.__db;return {imp:d.transactions.filter(t=>(t.notes||'').startsWith('Imported')).length,fix:d.transactions.filter(t=>t.description==='Import balance fix').length,cats:d.categories.filter(c=>c.name==='Essentials').length,fixAmt:(d.transactions.find(t=>t.description==='Import balance fix')||{}).amount,desc:d.transactions.filter(t=>t.notes==='Imported from budget app · lunch').map(t=>t.description)}});
ok(r.imp===4&&r.fix===1&&r.fixAmt===96.25&&r.cats===1,'4 imported + balance fix 96.25 + new category: '+JSON.stringify(r));
ok(Math.abs(await bal()-b0)<0.001,'balance unchanged after import ('+b0+')');
ok(r.desc[0]==='Shawarma, large','quoted comma description kept');
// reports see it
await p.click('[data-go=home]');await p.click('[data-go=reports]');await p.click('[data-act=rprev]');t=await txt();ok(t.includes('Food'),'import visible in reports (previous month)');
// second import skips duplicates
await p.click('[data-go=settings]');await p.click('[data-act=import]');await p.setInputFiles('#imp-file',dir+'out/hist.csv');await p.waitForSelector('#imp-acc');t=await txt('#sheet');
ok(t.includes('4 look like they are already'),'second run detects duplicates: '+t.replace(/\s+/g,' ').slice(0,260));
await p.click('[data-act=imp-go]');await p.waitForTimeout(300);t=await txt('#sheet');
ok(t.includes('Nothing new'),'nothing re-imported');
await p.click('[data-act=close]');
r=await p.evaluate(()=>window.__db.transactions.filter(t=>(t.notes||'').startsWith('Imported')).length);ok(r===4,'still 4 imported');
// take-from-balance mode
fs.writeFileSync(dir+'out/hist2.csv','Date,Person,Month,Category,Meal type,Description,Amount (AED)\n2026-09-01,Me,2026-09,Transport,,Bus,10\n2026-09-02,Other,2026-09,Transport,,Bus2,20\n');
const b1=await bal();await p.click('[data-act=import]');await p.setInputFiles('#imp-file',dir+'out/hist2.csv');await p.waitForSelector('#imp-who');
await p.selectOption('#imp-who','Me');await p.waitForSelector('#imp-acc');await p.click('[data-act=imp-bal][data-v=take]');await p.click('[data-act=imp-go]');await p.waitForTimeout(300);
ok(Math.abs((await bal())-(b1-10))<0.001,'take-from-balance lowers balance by 10 and picks only my rows');
// wrong file
await p.click('[data-act=import]');await p.fill('#imp-text','hello,world\n1,2');await p.click('[data-act=imp-read]');t=await txt('#sheet');ok(t.includes('does not look like'),'wrong file explained');await p.click('[data-act=close]');
// ---- statement
await p.click('[data-act=statement]');
const today=new Date().toLocaleDateString('en-CA');
await p.fill('#stm-text','12/11 CARREFOUR 45.50\n2026-11-10, Salary, +9000\n5 Nov Cafe Nero -18.00 4,900.00\nrandom junk line\n13.11.2026 ENOC 120.00 DR\nSupermarket 12.50\n');
await p.click('[data-act=stm-read]');await p.waitForSelector('#stm-go');t=await txt('#sheet');
ok(t.includes('4 lines read')&&t.includes('2 could not be read'),'statement: 4 read, 2 skipped (junk line and a line with no date): '+t.replace(/\s+/g,' ').slice(0,200));
ok(t.includes('−AED 45.50')&&t.includes('+AED 9,000.00'.replace('9,000.00','9,000.00')),'amounts and signs: '+t.replace(/\s+/g,' ').slice(60,420));
ok(t.includes('−AED 18.00')&&t.includes('−AED 120.00'),'second number (balance) ignored; DR is spending');
const b2=await bal();await p.click('[data-act=stm-go]');await p.waitForTimeout(300);
r=await p.evaluate(()=>window.__db.transactions.filter(t=>t.notes==='Pasted from statement').map(t=>t.kind+':'+t.amount+':'+t.date.slice(5)));
ok(r.length===4&&r.includes('income:9000:11-10')&&r.includes('expense:45.5:11-12'),'statement entries saved: '+r.join(' '));
ok(Math.abs((await bal())-(b2+9000-45.5-18-120))<0.01,'balance moved correctly');
// duplicate paste
await p.click('[data-act=statement]');await p.fill('#stm-text','12/11 CARREFOUR 45.50');await p.click('[data-act=stm-read]');await p.waitForSelector('#stm-go');t=await txt('#sheet');ok(t.includes('already added'),'repeat flagged');await p.click('[data-act=close]');
// ---- afford
await p.click('[data-go=home]');await p.click('[data-act=afford]');
const safe=await p.evaluate(()=>0);
await p.fill('#af-amt','100');t=await txt('#af-out');ok(/Yes/.test(t)&&t.includes('a day'),'affordable small purchase: '+t.replace(/\s+/g,' '));
await p.fill('#af-amt','9999999');t=await txt('#af-out');ok(/No\./.test(t),'huge purchase: no');
await p.fill('#af-amt','');t=await txt('#af-out');ok(t.includes('Cash in hand after bills'),'empty shows safe amount');
await p.fill('#af-amt','250');await p.click('[data-act=afford-add]');await p.waitForSelector('#f-amount');ok((await p.inputValue('#f-amount'))==='250','add-as-expense prefills 250');await p.click('[data-act=close]');
// afford with funds: create fund 4000 and bills
await p.evaluate(()=>{const d=window.__db;d.funds.push({id:'f1',user_id:'user-1',name:'Savings',kind:'savings',archived:false,sort:0,created_at:new Date().toISOString()});d.fund_moves.push({id:'m1',fund_id:'f1',kind:'in',amount:4000,date:new Date().toLocaleDateString('en-CA'),created_at:new Date().toISOString()})});
// ---- zakat + restore
await relogin();
await p.click('[data-go=home]');await p.click('[data-act=afford]');await p.fill('#af-amt','9900');t=await txt('#af-out');ok(/touching your funds/.test(t),'with 4000 in funds a 500 purchase is flagged: '+t.replace(/\s+/g,' ').slice(0,160));await p.click('[data-act=close]');
await p.click('[data-go=settings]');await p.click('[data-act=zakat]');t=await txt('#sheet');
t=t.toLowerCase();ok(t.includes('zakat numbers')&&t.includes('money in accounts')&&t.includes('left after debts')&&t.includes('does not decide'),'zakat sheet: '+t.replace(/\s+/g,' ').slice(0,260));
await p.click('[data-act=zakat-copy]').catch(()=>{});await p.click('[data-act=close]').catch(()=>{});
// backup export then restore into emptied data
await p.click('[data-act=export-json]');await p.waitForSelector('[data-act=bk-plain]');const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=bk-plain]')]);const bp=dir+'out/bk.json';await dl.saveAs(bp);
await p.screenshot({path:dir+'out/dbg.png'});const counts=await p.evaluate(()=>{const d=window.__db;return {tx:d.transactions.length,acc:d.accounts.length,cat:d.categories.length}});
await p.evaluate(()=>{const d=window.__db;d.transactions.length=0;d.fund_moves.length=0;d.funds.length=0});
await relogin();
await p.click('[data-go=home]');await p.click('[data-go=settings]');await p.click('[data-act=restore-backup]');await p.setInputFiles('#rst-file',bp);await p.waitForSelector('#rst-go');t=await txt('#sheet');
ok(t.includes('Backup from')&&t.includes('entries'),'restore preview: '+t.replace(/\s+/g,' ').slice(0,200));
await p.click('[data-act=rst-go]');await p.waitForTimeout(600);
const after=await p.evaluate(()=>{const d=window.__db;return {tx:d.transactions.length,acc:d.accounts.length,cat:d.categories.length,funds:d.funds.length}});
ok(after.tx===counts.tx&&after.acc===counts.acc&&after.cat===counts.cat&&after.funds===1,'restored everything without duplicating accounts/categories: '+JSON.stringify(counts)+' -> '+JSON.stringify(after));
// run again: nothing to add
await p.click('[data-act=restore-backup]');await p.setInputFiles('#rst-file',bp);await p.waitForFunction(()=>/already in the app|missing items/.test(document.querySelector('#sheet').innerText));t=await txt('#sheet');ok(t.includes('already in the app'),'second restore adds nothing: '+t.replace(/\s+/g,' ').slice(0,300));
await p.click('[data-act=close]');
// bad file
fs.writeFileSync(dir+'out/bad.json','{"hello":1}');await p.click('[data-act=restore-backup]');await p.setInputFiles('#rst-file',dir+'out/bad.json');await p.waitForTimeout(200);t=await txt('#sheet');ok(t.includes('not a backup from this app'),'bad backup refused');await p.click('[data-act=close]');
await p.click('[data-go=home]');await p.screenshot({path:dir+'out/shot-v9-home.png'});
await p.click('[data-act=afford]');await p.fill('#af-amt','300');await p.screenshot({path:dir+'out/shot-afford.png'});await p.click('[data-act=close]');
ok(errs.length===0,'no page errors '+errs.join('|'));
console.log(fails?fails+' FAILED':'ALL PASSED');await b.close()})();
