const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
for(const [nm,vp] of [['laptop',{width:1280,height:800,acceptDownloads:true}],['phone',{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true,acceptDownloads:true}]]){
const ctx=await b.newContext({...vp,colorScheme:'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db;d.loans=d.loans||[];d.loan_payments=d.loan_payments||[];
 const mk=(i,amt,date,note,person)=>d.loans.push({id:'l'+i,user_id:'user-1',direction:'lent',person:person||'Sami',amount:amt,date,due_date:null,note,created_at:date+'T10:00:00Z'});
 mk(1,2000,'2026-11-01','Dinner at Al Fanar for the group');mk(2,150,'2026-11-05','عشاء مطعم');mk(3,500,'2026-10-01','Old paid thing');
 for(let i=0;i<40;i++)mk(10+i,35+i,'2026-11-'+String(6+(i%20)).padStart(2,'0'),'Lunch '+(i+1)+' with a longer note to test wrapping across the line');
 d.loan_payments.push({id:'p1',user_id:'user-1',loan_id:'l1',amount:800,date:'2026-11-20',created_at:'2026-11-20T10:00:00Z'},{id:'p2',user_id:'user-1',loan_id:'l3',amount:500,date:'2026-10-20',created_at:'2026-10-20T10:00:00Z'})});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
await p.click('[data-go=wealth]');await p.waitForTimeout(300);
const lt=await p.$('[data-act=wtab][data-v=loans]');if(lt){await lt.click();await p.waitForTimeout(300)}
const row=await p.$('[data-act=person][data-key=sami]');ok(!!row,nm+': person row found');
await row.click();await p.waitForSelector('[data-act=person-stmt]');
ok(true,nm+': Send statement button is there');
await p.screenshot({path:dir+'out/v57-'+nm+'-person.png'});
await p.click('[data-act=person-stmt]');await p.waitForSelector('[data-act=stm-make]');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=stm-make]')]);
const path=dir+'out/v57-'+nm+'.pdf';await dl.saveAs(path);const buf=fs.readFileSync(path);
ok(buf.slice(0,5).toString()==='%PDF-'&&buf.slice(-6).toString().includes('%%EOF'),nm+': file is a PDF ('+buf.length+' bytes)');
const pages=(buf.toString('latin1').match(/\/Type \/Page /g)||[]).length;ok(pages>=2,nm+': more than one page for a long list ('+pages+')');
ok(/Statement - Sami/.test(dl.suggestedFilename()),nm+': file name '+dl.suggestedFilename());
ok(p.errs.length===0,nm+': no page errors '+p.errs.join('|'));await ctx.close()}
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
