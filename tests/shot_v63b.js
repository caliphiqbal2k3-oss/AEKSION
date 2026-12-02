const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
await p.clock.install({time:new Date('2026-12-02T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db;d.loans=d.loans||[];d.loan_payments=d.loan_payments||[];
 d.loans.push({id:'a1',user_id:'user-1',person:'Hamad',direction:'borrowed',amount:1000,date:'2026-11-01',due_date:null,note:'[amana] kept for the trip',settled:false,created_at:'2026-11-01T08:00:00Z'},{id:'a2',user_id:'user-1',person:'Hamad',direction:'borrowed',amount:500,date:'2026-11-20',due_date:null,note:'[amana] extra for tickets',settled:false,created_at:'2026-11-20T08:00:00Z'});
 d.loan_payments.push({id:'q1',user_id:'user-1',loan_id:'a1',amount:400,date:'2026-11-15',created_at:'2026-11-15T09:00:00Z'},{id:'q2',user_id:'user-1',loan_id:'a2',amount:100,date:'2026-11-28',created_at:'2026-11-28T09:00:00Z'})});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
for(const [n,m,f] of [['owed','owed',''],['all','all',''],['date','date','2026-11-20']]){
 const u=await E("stmtPages(stmtData('hamad','amana','"+m+"'"+(f?",'"+f+"'":"")+"))[0].toDataURL('image/png')");fs.writeFileSync(dir+'out/v63-amana-'+n+'.png',Buffer.from(u.split(',')[1],'base64'))}
await E("openPerson('amana','hamad')");await p.waitForTimeout(300);await p.click('[data-act=person-stmt]');await p.waitForSelector('[data-act=stm-make]');await p.screenshot({path:dir+'out/v63-amana-choice.png'});
await b.close()})();
