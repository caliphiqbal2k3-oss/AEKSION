// v150: optional Note on payment forms (Give back, Record payment), shown in history, payments screen, statement and sheet
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT,sh=n=>'/home/claude/shots/v150_'+n+'_'+LOOK+'.png';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-24T12:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-25.151','version');
await p.evaluate(()=>{window.__db.settings[0].allowance={'2026-12':1500}});
await E(`(async function(){await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:100000,sort:2,card_last4:'0768'}]);await loadAll();S.pkOk=true;render()})()`);await p.waitForTimeout(300);
const ubl=await E("S.accounts.find(a=>a.name==='UBL').id"),ae=await E("S.accounts.find(a=>a.name==='e& money').id");
await E("openLoanForm(null)");await p.waitForTimeout(200);await p.click('[data-act=l-dir][data-v=borrowed]');await p.waitForTimeout(100);
await p.selectOption('#l-acct',ubl);await p.waitForTimeout(150);await p.fill('#l-person','Muhammad Ishaq');await p.fill('#l-amt','20000');await p.check('#l-amana');await p.dispatchEvent('#l-amana','change');await p.waitForTimeout(100);
await p.click('[data-act=loan-save]');await p.waitForTimeout(700);
const lid=await E("S.loans.find(l=>l.person==='Muhammad Ishaq').id");
await E("openLoan('"+lid+"')");await p.waitForTimeout(300);await E("openLoanPay()");await p.waitForTimeout(300);
ok(!!(await p.$('#lp-note')),'Give back form has a Note box');ok((await p.$eval('#lp-acct',e=>e.value))===ubl,'PKR amana: Give back starts on UBL, where the money came in');
if(SHOT){await p.screenshot({path:sh('giveback')})}
await p.fill('#lp-amt','16000');await p.fill('#lp-note','Sent through Easypaisa for his mother');await p.click('[data-act=pay-save]');await p.waitForTimeout(800);
const dbg=await E("S.tx.filter(t=>t.loan_id==='"+lid+"').map(t=>t.description+'='+t.notes).join('|')");ok(/Sent through Easypaisa for his mother/.test(dbg),'note saved on the payment entry '+dbg+' '+(await p.textContent('#lp-err').catch(()=>'')));
ok((await p.textContent('#sheet')).includes('Sent through Easypaisa for his mother'),'note shows under the payment in the amana');
// note without an account is refused with a clear message
await E("openLoanPay()");await p.waitForTimeout(300);await p.fill('#lp-amt','100');await p.selectOption('#lp-acct','');await p.fill('#lp-note','x');await p.click('[data-act=pay-save]');await p.waitForTimeout(300);
ok(/Pick an account, or leave the note empty/.test(await p.textContent('#lp-err')),'note with "Do not change any account" asks for an account');
await E("closeSheet()");await p.waitForTimeout(300);
// person-level payment form
const key=await E("personGroups('amana').find(g=>g.name==='Muhammad Ishaq').key");
await E("openPersonPay('amana','"+key+"')");await p.waitForTimeout(300);ok(!!(await p.$('#pp-note')),'person payment form has a Note box');
await p.fill('#pp-amt','1000');await p.fill('#pp-note','Cash at home');await p.click('[data-act=pp-save]');await p.waitForTimeout(900);
ok((await E("S.tx.filter(t=>t.loan_id==='"+lid+"').map(t=>t.notes).filter(Boolean).join('|')"))==='Sent through Easypaisa for his mother|Cash at home','person payment note saved');
await E("openPersonPays('amana','"+key+"')");await p.waitForTimeout(300);let t=await p.textContent('#sheet');
ok(/Given back: Sent through Easypaisa/.test(t)&&/PKR\s?16,000/.test(t)&&!/Paid on my behalf/.test(t),'payments screen: Given back with the note, in PKR (not called paid on my behalf)');
const st=await E("JSON.stringify(personStatementData?personStatementData('amana','"+key+"','all'):null)").catch(()=>'n/a');
ok(!/"ded":true/.test(st||''),'statement does not treat noted payments as paid on my behalf');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
