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

const txt=p=>p.evaluate(()=>document.body.innerText);
const sheet=p=>p.evaluate(()=>document.getElementById('sheet').innerText);
const mk=(id,dir,person,amount,date,due)=>({id,user_id:'user-1',direction:dir,person,amount,date,due_date:due||null,note:null,created_at:date+'T10:00:00Z'});
const p=await boot('light');
await p.evaluate(([a,b,c,d,e,f,g,h,i])=>{const L=window.__db.loans;L.push(a,b,c,d,e,f,g,h,i)},[
 mk('a1','lent','Awais Ahmad',1200,'2026-11-01','2027-02-28'),mk('a2','lent','Awais Ahmad',218,'2026-11-10'),mk('a3','lent','Awais Ahamd',28,'2026-11-20'),
 mk('s1','lent','Sara',100,'2026-11-05'),
 mk('b1','borrowed','Bilal',400,'2026-11-02'),mk('b2','borrowed','Bilal',100,'2026-11-03'),
 mk('z1','lent','Zed',50,'2026-10-01'),mk('z2','lent','Zed',70,'2026-10-02'),mk('o1','lent','Old',10,'2026-09-01')]);
await p.evaluate(()=>{window.__db.loan_payments.push({id:'pz1',user_id:'user-1',loan_id:'z1',amount:50,date:'2026-10-05',transaction_id:null,created_at:'2026-10-05T10:00:00Z'},{id:'pz2',user_id:'user-1',loan_id:'z2',amount:70,date:'2026-10-06',transaction_id:null,created_at:'2026-10-06T10:00:00Z'},{id:'po1',user_id:'user-1',loan_id:'o1',amount:10,date:'2026-09-05',transaction_id:null,created_at:'2026-09-05T10:00:00Z'})});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(600);
await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=loans]');await p.waitForTimeout(300);
let t=await txt(p);
const rows=await p.evaluate(()=>[...document.querySelectorAll('.card .row, .card .prow2')].map(r=>r.innerText.replace(/\s+/g,' ').trim()));
ok(rows.some(r=>/Awais Ahmad/.test(r)&&/2 loans/.test(r)&&/1,418/.test(r)),'three-loan person shows ONE line with 2 loans and total 1,418 -> '+rows.join(' | '));
ok(rows.some(r=>/Awais Ahamd/.test(r)&&/28/.test(r)),'the misspelled name stays a separate single loan');
ok(rows.some(r=>/Bilal/.test(r)&&/2 loans/.test(r)&&/500/.test(r)),'borrowed side groups too: Bilal 2 loans 500');
ok(rows.filter(r=>/^Zed/.test(r)).length===1&&rows.some(r=>/^Zed 2 loans/.test(r)&&/Paid/.test(r)),'finished loans of one person are one line');
ok(rows.some(r=>/^Old/.test(r)&&/Paid/.test(r)),'single finished loan stays as before');
await p.screenshot({path:dir+'out/v38-loans.png'});
// person screen
await p.click('[data-act=person][data-key="awais ahmad"]');await p.waitForTimeout(300);
let s=await sheet(p);
ok(/Awais Ahmad/.test(s)&&/1,418\.00/.test(s)&&/2 loans/.test(s)&&/1,418\.00 in total/.test(s.replace(/AED /g,''))&&/Add another loan/.test(s)&&/Rename person/.test(s),'person screen: name, total, count, buttons -> '+s.replace(/\s+/g,' ').slice(0,260));
const lrows=await p.evaluate(()=>[...document.querySelectorAll('#sheet .row')].map(r=>r.innerText.replace(/\s+/g,' ').trim()));
ok(lrows.length===2&&/1,200\.00/.test(lrows[1]+lrows[0])&&/218\.00/.test(lrows[0]+lrows[1]),'both loans listed with their own amounts -> '+lrows.join(' | '));
await p.screenshot({path:dir+'out/v38-person.png'});
// open one loan, there is a way back to the person
await p.click('#sheet .row[data-act=loan]');await p.waitForTimeout(300);
ok(/All of Awais Ahmad's loans/.test(await sheet(p)),'loan screen offers a way back to the person');
await p.click('#sheet [data-act=person]');await p.waitForTimeout(300);
// add another loan: name prefilled and locked
await p.click('[data-act=person-add]');await p.waitForSelector('#l-person');
ok(await p.evaluate(()=>{const i=document.querySelector('#l-person');return i.value==='Awais Ahmad'&&i.readOnly&&!document.querySelector('#l-chips')}),'add another loan: name filled in and locked');
ok(await p.evaluate(()=>document.querySelector('[data-act=l-dir][data-v=lent]').getAttribute('aria-pressed')==='true'),'direction is "I lent"');
await p.fill('#l-amt','100');await p.click('[data-act=loan-save]');await p.waitForTimeout(700);
ok(await p.evaluate(()=>window.__db.loans.filter(l=>l.person==='Awais Ahmad').length===3),'third loan saved under the exact same name');
// tap-a-name on the normal form
await p.click('[data-act=loan-add]');await p.waitForSelector('#l-chips .chip');
const chips=await p.evaluate(()=>[...document.querySelectorAll('#l-chips .chip')].map(c=>c.textContent));
ok(chips.includes('Awais Ahmad')&&chips.includes('Sara')&&!chips.includes('Bilal'),'chips list people I lent to (not people I borrowed from) -> '+chips.join(','));
await p.click('#l-chips .chip:has-text("Sara")');ok(await p.evaluate(()=>document.querySelector('#l-person').value==='Sara'),'tapping a name fills it in');
await p.click('[data-act=l-dir][data-v=borrowed]');await p.waitForTimeout(150);
const chips2=await p.evaluate(()=>[...document.querySelectorAll('#l-chips .chip')].map(c=>c.textContent));
ok(chips2.includes('Bilal')&&!chips2.includes('Sara'),'chips switch to people I borrowed from -> '+chips2.join(','));
await p.click('[data-act=l-dir][data-v=lent]');
// typed in lower case -> uses the existing spelling
await p.fill('#l-person','awais   ahmad');await p.fill('#l-amt','10');await p.click('[data-act=loan-save]');await p.waitForTimeout(700);
ok(await p.evaluate(()=>window.__db.loans.filter(l=>l.person==='Awais Ahmad').length===4&&!window.__db.loans.some(l=>/^awais\s+ahmad$/i.test(l.person)&&l.person!=='Awais Ahmad')),'typing the name in other letters/spaces still joins the same person');
// rename the typo person (single loan) from its loan screen
await p.click('[data-act=loan]:has-text("Awais Ahamd")');await p.waitForTimeout(300);
await p.click('#sheet [data-act=person-rename]');await p.waitForSelector('#rn-name');
await p.fill('#rn-name','Awais Ahmad');await p.click('[data-act=rename-save]');await p.waitForTimeout(300);
ok(/already a person called/.test(await p.evaluate(()=>document.querySelector('#rn-err').textContent)),'renaming into an existing name asks to confirm first');
ok(await p.evaluate(()=>window.__db.loans.some(l=>l.person==='Awais Ahamd')),'nothing changed before confirming');
await p.screenshot({path:dir+'out/v38-rename.png'});
await p.click('[data-act=rename-save]');await p.waitForTimeout(800);
ok(await p.evaluate(()=>!window.__db.loans.some(l=>l.person==='Awais Ahamd')&&window.__db.loans.filter(l=>l.person==='Awais Ahmad').length===5),'confirmed: the typo loan joined Awais Ahmad (5 loans)');
s=await sheet(p);ok(/Awais Ahmad/.test(s)&&/5 loans/.test(s)&&/1,446\.00|1,556\.00/.test(s),'person screen now shows all loans together -> '+s.replace(/\s+/g,' ').slice(0,200));
ok(await p.evaluate(()=>window.__db.loans.every(l=>l.amount>0)&&window.__db.loan_payments.length===3),'amounts and payments untouched by the rename');
// rename a whole person to a new name
await p.click('[data-act=person-rename]');await p.fill('#rn-name','Awais A.');await p.click('[data-act=rename-save]');await p.waitForTimeout(800);
ok(await p.evaluate(()=>window.__db.loans.filter(l=>l.person==='Awais A.').length===5),'renamed to a brand new name on all 5 loans');
await p.click('#sheet [data-act=close]');await p.waitForTimeout(200);
// home card groups
await p.click('[data-go=home]');await p.waitForTimeout(400);
const home=await p.evaluate(()=>{const c=[...document.querySelectorAll('.card')].find(x=>/money lent and owed/i.test(x.innerText));return c?[...c.querySelectorAll('.row')].map(r=>r.innerText.replace(/\s+/g,' ').trim()):[]});
ok(home.filter(r=>/Awais A\./.test(r)).length===1&&home.some(r=>/5 loans/.test(r)),'home card also shows one line per person -> '+home.join(' | '));
await p.screenshot({path:dir+'out/v38-home.png'});
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
