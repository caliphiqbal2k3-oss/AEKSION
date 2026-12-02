const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-02T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db;d.loans=d.loans||[];d.loan_payments=d.loan_payments||[];
 const L=(id,person,dir,amt,date,note)=>({id,user_id:'user-1',person,direction:dir,amount:amt,date,due_date:null,note:note||'',settled:false,created_at:date+'T08:00:00Z'});
 d.loans.push(L('l1','Sami','lent',500,'2026-09-10','lunch'),L('l2','Sami','lent',300,'2026-11-20','taxi'),L('l3','Sami','lent',200,'2026-08-01','old, paid'),L('l4','Omar','borrowed',900,'2026-10-05','rent help'),L('l5','Hamad','borrowed',1000,'2026-11-01','[amana] trip'));
 const P=(id,loan,amt,date)=>({id,user_id:'user-1',loan_id:loan,amount:amt,date,created_at:date+'T09:00:00Z'});
 d.loan_payments.push(P('p1','l1',100,'2026-10-01'),P('p2','l1',50,'2026-11-25'),P('p3','l3',200,'2026-08-20'),P('p4','l4',300,'2026-11-10'),P('p5','l5',400,'2026-11-15'))});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
const d=async(dirn,key,mode,from)=>E("(function(){const g=personGroups('"+dirn+"')[0];const d=stmtData('"+key+"','"+dirn+"','"+mode+"'"+(from?",'"+from+"'":"")+");return {rows:d.rows.length,recv:d.recv,back:d.back,left:d.left,r0:d.rows[0]&&{op:d.rows[0].olderPay,np:d.rows[0].pays.length}}})()");
// lent: Sami
let a=await d('lent','sami','owed');ok(a.rows===2&&a.left===650,'lent still owed: 2 loans, 650 left '+JSON.stringify(a));
a=await d('lent','sami','all');ok(a.rows===3&&a.recv===1000&&a.back===350&&a.left===650,'lent everything: 3 loans, 1000 lent, 350 paid, 650 left '+JSON.stringify(a));
a=await d('lent','sami','date','2026-11-01');ok(a.rows===2&&a.r0.op===100&&a.r0.np===1,'lent from 1 Nov: older 100 added up, 1 later payment '+JSON.stringify(a));
a=await d('lent','sami','date','2026-12-01');ok(a.rows===0,'lent from 1 Dec: nothing');
// borrowed
a=await d('borrowed','omar','owed');ok(a.rows===1&&a.left===600,'borrowed still owed 600 '+JSON.stringify(a));
a=await d('borrowed','omar','all');ok(a.rows===1&&a.recv===900&&a.back===300,'borrowed everything');
// amana
a=await d('amana','hamad','all');ok(a.rows===1&&a.recv===1000&&a.back===400&&a.left===600,'amana everything');
// UI
await p.click('[data-go=wealth]');await p.waitForTimeout(300);const lt=await p.$('[data-act=wtab][data-v=loans]');if(lt){await lt.click();await p.waitForTimeout(300)}
for(const [key,dirn,label] of [['sami','lent','lent'],['omar','borrowed','borrowed'],['hamad','amana','held']]){
 await p.click('[data-act=person][data-key='+key+'],[data-act=loan][data-key='+key+']').catch(async()=>{await E("openPerson('"+dirn+"','"+key+"')")});await p.waitForTimeout(300);
 ok(!!(await p.$('[data-act=person-stmt]')),label+': statement button is there');
 await p.click('[data-act=person-stmt]');await p.waitForSelector('[data-act=stm-make]');
 const t=await p.evaluate(()=>document.querySelector('#sheet').innerText.replace(/\s+/g,' '));
 ok(/Still (owed|held)/.test(t)&&/Everything/.test(t)&&/From a date/.test(t),label+': three choices shown');
 await p.screenshot({path:dir+'out/v63-choice-'+label+'.png'});
 await p.click('[data-act=close]');await p.waitForTimeout(200);await E('closeSheet()');await p.waitForTimeout(200)}
// date needs a value
await E("openPerson('lent','sami')");await p.waitForTimeout(300);await p.click('[data-act=person-stmt]');await p.click('[data-act=stm-mode][data-v=date]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>!document.getElementById('stm-from-wrap').hidden),'date box appears');
await p.click('[data-act=stm-make]');ok(/Pick the start date/.test(await p.evaluate(()=>document.getElementById('stm-err').textContent)),'asks for a date');
await p.fill('#sm-from','2026-11-01');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=stm-make]')]);
const path=dir+'out/v63-from-date.pdf';await dl.saveAs(path);const buf=fs.readFileSync(path);ok(buf.slice(0,5).toString()==='%PDF-','PDF made for "from a date"');
// pictures of each page 1
for(const [dirn,key,mode,from,n] of [['lent','sami','all','','all-lent'],['lent','sami','date','2026-11-01','date-lent'],['borrowed','omar','all','','all-borrowed']]){
 const url=await E("stmtPages(stmtData('"+key+"','"+dirn+"','"+mode+"'"+(from?",'"+from+"'":"")+"))[0].toDataURL('image/png')");fs.writeFileSync(dir+'out/v63-'+n+'.png',Buffer.from(url.split(',')[1],'base64'))}
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
