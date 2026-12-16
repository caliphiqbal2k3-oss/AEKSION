// v126: Import file sends every line through capture_line (same reader as the Shortcuts)
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;window.__cardsOn=true;'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
// a stand-in for the database reader: SMS purchase -> payment out; ref by Transaction ID; "Hey" -> ignored
await p.evaluate(()=>{const D=window.__db,u='user-1';D.capture_codes.push({user_id:u,code:'C1'});window.__calls=0;
 window.__rpc=async function(n,a){if(n==='capture_line')window.__calls++;if(n!=='capture_line')return {data:null,error:{message:'x'}};if(a.p_code!=='C1')return {data:null,error:{message:'bad code'}};
  const l=a.p_line,pr=l.split('|');let ref=l.slice(0,300),amt=+pr[1]||null,shop=pr[2]||'';
  if((pr[1]||'').trim()==='SMS'){const m=pr.slice(2).join('|');if(!/purchase|credited/i.test(m))return {data:'ignored',error:null};const t=m.match(/Transaction ID: ?(\d+)/);ref=t?'sms-txn-'+t[1]:'sms-'+m.length;amt=+(m.match(/AED ([0-9.]+)/)||[])[1];shop=(m.match(/ at (.+?) using /)||[])[1]||''}
  if(!D.captured_payments.some(c=>c.ref===ref))D.captured_payments.push({id:'r'+D.captured_payments.length,user_id:u,ref,amount:amt,merchant:shop,card:'e& money 3451',paid_at:new Date(pr[0]).toISOString(),created_at:new Date().toISOString(),status:'new',source:'sms',direction:'out',hint:'card'});
  return {data:'ok',error:null}}});
await E("sb.rpc=window.__rpc;capLoad()");await p.waitForTimeout(200);
const log=['2026-12-16T11:59:30+04:00|SMS|Dear KHALIFA, a purchase of AED 15.00 was successfully completed at BLUE OCEAN MEN SALON using your e& money card ending with 3451. You earned AED 0.15 cash rewards with this transaction. Transaction ID: 527549246',
 '2026-12-16T12:36:00+04:00|7.00|Dahayat Muwaileh|etisalat money','2026-12-16T13:00:00+04:00|SMS|Hey bro send me AED 50 tomorrow'].join('\n');
await p.evaluate(t=>window.__testHooks.ev("capImport(new File(["+JSON.stringify(t)+"],'log.txt'))"),log);await p.waitForTimeout(800);
let toast=await p.textContent('#toast');
ok(await p.evaluate(()=>window.__calls)===3,'every line goes through the reader');
ok(/2 new/.test(toast)&&/1 not payments/.test(toast),'counts new and skipped lines: '+toast);
let rows=await p.evaluate(()=>window.__db.captured_payments.map(c=>c.amount+' '+c.merchant));
ok(rows.includes('15 BLUE OCEAN MEN SALON'),'salon comes back as a 15.00 payment');
await p.evaluate(t=>window.__testHooks.ev("capImport(new File(["+JSON.stringify(t)+"],'log.txt'))"),log);await p.waitForTimeout(800);
toast=await p.textContent('#toast');
ok(/0 new, 2 already there/.test(toast)&&await p.evaluate(()=>window.__db.captured_payments.length)===2,'importing again adds nothing: '+toast);
// no code yet -> older way still works for Apple Pay lines
await p.evaluate(()=>{window.__db.capture_codes.length=0;window.__db.captured_payments.length=0});
await p.evaluate(()=>window.__testHooks.ev("capImport(new File(['2026-12-16T10:00:00+04:00|4.00|Tasty Olive Cafe|ADIB'],'payments.txt'))"));await p.waitForTimeout(600);
ok(/1 new/.test(await p.textContent('#toast')),'without a code the old import still works');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
