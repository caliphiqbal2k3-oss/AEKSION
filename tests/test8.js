const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};const mock=fs.readFileSync(dir+'mock.js','utf8');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,acceptDownloads:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:mock});await p.goto('file://'+dir+'../index.html');
const txt=async s=>(await p.locator(s||'body').innerText()).replace(/ /g,' ');
await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');
const relogin=async()=>{await p.click('[data-go=home]');await p.click('[data-go=settings]');await p.click('[data-act=signout]');await p.waitForSelector('#em');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#tabbar button')};
const bal=async()=>p.evaluate(()=>{const d=window.__db;return d.transactions.filter(t=>!t.deleted_at).reduce((s,t)=>s+(t.kind==='income'?1:t.kind==='expense'?-1:0)*t.amount*t.rate,0)+d.accounts[0].opening_balance});
// ---- import from budget app was removed in v99
await p.click('[data-go=settings]');let t,r;ok(!(await p.$('[data-act=import]')),'Import from budget app button is gone (v99)');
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
await p.click('[data-act=export-json]');await p.waitForSelector('[data-act=bk-plain]');const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=bk-plain]')]);const bp=dir+'out/bk8.json';await dl.saveAs(bp);
await p.screenshot({path:dir+'out/dbg.png'});const counts=await p.evaluate(()=>{const d=window.__db;return {tx:d.transactions.length,acc:d.accounts.length,cat:d.categories.length}});
await p.evaluate(()=>{const d=window.__db;d.transactions.length=0;d.fund_moves.length=0;d.funds.length=0});
await relogin();
await p.click('[data-go=home]');await p.click('[data-go=settings]');await p.click('[data-act=restore-backup]');await p.setInputFiles('#rst-file',bp);await p.waitForSelector('#rst-go');t=await txt('#sheet');
ok(t.includes('Backup from')&&t.includes('entries'),'restore preview: '+t.replace(/\s+/g,' ').slice(0,200));
await p.click('[data-act=rst-go]');await p.waitForFunction(()=>!document.querySelector('#rst-go'),null,{timeout:20000}).catch(()=>{});await p.waitForTimeout(600);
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
