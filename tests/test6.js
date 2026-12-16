const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};const mock=fs.readFileSync(dir+'mock.js','utf8');
const iso=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('en-CA')};
async function mk(b){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:mock});await p.goto('file://'+dir+'../index.html');
 p.txt=async s=>(await p.locator(s||'body').innerText()).replace(/ /g,' ');return p}
async function setup(p,bal){await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open',String(bal));await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]')}
(async()=>{const b=await chromium.launch();let p=await mk(b);await setup(p,10000);
 const bal=async()=>{await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=accounts]');return await p.txt()};
 const bills=async()=>{await p.click('[data-go=plan]');await p.click('[data-act=ptab][data-v=bills]')};
 const add=async(o)=>{await bills();await p.click('[data-act=rec-add]');await p.fill('#rc-name',o.name);await p.fill('#rc-amt',String(o.amt));await p.evaluate(c=>{const sel=document.querySelector('#rc-cat');const op=[...sel.options].find(x=>x.textContent.trim()===c||x.textContent.trim().endsWith('› '+c));sel.value=op.value},o.cat);if(o.freq)await p.selectOption('#rc-freq',o.freq);await p.fill('#rc-next',o.next);if(o.auto===false)await p.selectOption('#rc-auto','0');if(o.sub)await p.check('#rc-sub');await p.click('[data-act=recur-save]');await p.waitForTimeout(700)};
 // auto income due today
 await add({name:'Salary',amt:5000,cat:'Salary',next:iso(0)});
 ok((await bal()).includes('AED 15,000.00'),'salary due today is added automatically');
 let r=await p.evaluate(()=>({n:window.__db.transactions.filter(t=>t.recurring_id).length,next:window.__db.recurring[0].next_date}));ok(r.n===1&&r.next>iso(27),'one entry added and next date moved a month ahead: '+r.next);
 // missed months catch up
 await add({name:'Rent',amt:2000,cat:'Housing',next:iso(-65)});
 r=await p.evaluate(()=>window.__db.transactions.filter(t=>t.description==='Rent').map(t=>t.date));ok(r.length===3,'3 missed rent payments caught up: '+r.join(','));
 ok((await bal()).includes('AED 9,000.00'),'balance 15,000 − 6,000 = 9,000');
 // reload: no duplicates
 await p.click('[data-go=settings]');await p.click('[data-act=signout]');await p.waitForTimeout(300);console.log('ERRS',p.errs.join('|'),(await p.txt()).slice(0,150).replace(/\n/g,' '));await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#tabbar button');await p.waitForTimeout(1200);
 ok((await p.evaluate(()=>window.__db.transactions.filter(t=>t.recurring_id).length))===4,'reopening the app adds nothing twice');
 // reminder item
 await add({name:'Netflix',amt:50,cat:'Entertainment › Subscriptions',next:iso(0),auto:false,sub:true});
 await bills();let t=await p.txt();ok(t.toLowerCase().includes('due now')&&t.includes('Netflix'),'non-automatic bill appears under Due now');
 ok((await bal()).includes('AED 9,000.00'),'reminder items are not added by themselves');
 const due=await p.evaluate(()=>{const m=new Date().toLocaleDateString('en-CA').slice(0,7);return window.__db.recurring.filter(r=>r.kind!=='income'&&String(r.next_date).slice(0,7)===m).reduce((s,r)=>s+(+r.amount),0)});
 await p.click('[data-go=home]');await p.click('[data-act=hero-info]');t=await p.txt('.hero')+' '+await p.txt('.wl-notes');await p.click('#sheet [data-act=close]');ok(t.includes('AED 9,000')&&t.includes('Bills still due this month')&&t.includes('AED '+due.toLocaleString('en-US')),'cash in hand shows bills still due separately: '+t.replace(/\s+/g,' '));
 t=await p.txt();ok(t.includes('Netflix'),'Home lists it under Coming up');
 await bills();await p.click('[data-act=rec-post]');await p.waitForTimeout(300);ok((await bal()).includes('AED 8,950.00'),'"I paid it" adds the expense');
 ok(!(await (async()=>{await bills();return (await p.txt()).toLowerCase().includes('due now')})()),'Due now clears after paying');
 // skip
 await add({name:'Gym',amt:200,cat:'Healthcare',next:iso(0),auto:false});await bills();await p.click('[data-act=rec-skip]');await p.waitForTimeout(300);
 ok((await bal()).includes('AED 8,950.00'),'skip adds nothing');
 // subscriptions totals
 await add({name:'Cloud',amt:1200,cat:'Entertainment › Subscriptions',freq:'yearly',next:iso(40),sub:true});
 await bills();t=await p.txt();ok(t.includes('AED 150')&&t.includes('AED 1,800'),'subscriptions per month 50 + 100 = 150, per year 1,800: '+(t.match(/PER MONTH[\s\S]{0,40}/i)||[''])[0].replace(/\s+/g,' '));
 // pause + delete keeps entries
 await p.click('[data-act=rec-open]:has-text("Cloud")');await p.click('[data-act=rec-toggle]');await p.waitForTimeout(300);
 ok((await p.evaluate(()=>window.__db.recurring.find(x=>x.description==='Cloud').active))===false,'pause works');
 const before=await p.evaluate(()=>window.__db.transactions.length);
 await bills();await p.click('[data-act=rec-open]:has-text("Rent")');await p.click('[data-act=rec-del]');await p.click('[data-act=rec-del]');await p.waitForTimeout(300);
 ok((await p.evaluate(()=>window.__db.transactions.length))===before&&(await p.evaluate(()=>window.__db.recurring.filter(x=>x.description==='Rent').length))===0,'deleting a bill keeps entries already added');
 await bills();await p.screenshot({path:dir+'out/shot-bills.png'});
 ok(!(await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)),'no horizontal scroll');
 console.log(p.errs.length?p.errs.join('\n'):'no page errors');await p.context().close();
 // cover from fund
 p=await mk(b);await setup(p,1000);
 await p.click('[data-go=plan]');await p.click('[data-act=fund-add]');await p.fill('#fe-name','Travel');await p.click('[data-act=fund-save]');await p.waitForTimeout(200);
 await p.click('[data-act=fund]:has-text("Travel")');await p.click('[data-act=fm][data-v=in]');await p.fill('#fm-amt','800');await p.click('[data-act=fm-save]');await p.waitForTimeout(200);await p.click('[data-act=close]');
 await p.click('.plus');await p.fill('#f-amount','300');await p.click('[data-act=pick-cat]:has-text("Food")');await p.click('#f-save');await p.waitForTimeout(250);
 await p.waitForSelector('#cv-amt');ok(true,'overspend opens the cover prompt');
 await p.waitForTimeout(150);ok((await p.inputValue('#cv-amt'))==='100','shortfall 100 prefilled');await p.click('[data-act=cover-save]');await p.waitForTimeout(250);
 const fm=await p.evaluate(()=>window.__db.fund_moves.map(m=>m.kind+m.amount+(m.note||'')));ok(fm.includes('out100Covered overspending'),'100 taken from the chosen fund: '+fm);
 await p.click('[data-go=home]');ok((await p.txt('.hero')).includes('AED 0'),'safe to spend back to 0');
 console.log(p.errs.length?p.errs.join('\n'):'no page errors');console.log(fails?fails+' FAILED':'ALL PASSED');await b.close()})().catch(e=>{console.error('CRASH',e.message.split('\n').slice(0,6).join('\n'));process.exit(1)});
