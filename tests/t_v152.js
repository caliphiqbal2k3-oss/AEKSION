// v152: statement columns spaced, default details text, returns under Returned / Paid
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT,sh=n=>'/home/claude/shots/v152_'+n+'_'+LOOK+'.png';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-24T12:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-25.152','version');
await p.evaluate(()=>{window.__db.settings[0].allowance={'2026-12':1500}});
await E(`(async function(){await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:100000,sort:2,card_last4:'0768'}]);await loadAll();S.pkOk=true;render()})()`);await p.waitForTimeout(300);
const ubl=await E("S.accounts.find(a=>a.name==='UBL').id"),ae=await E("S.accounts.find(a=>a.name==='e& money').id");
const fs=require('fs');
const mkLoan=async(dir,person,amt,acct,amana)=>{await E("openLoanForm(null)");await p.waitForTimeout(200);if(dir==='borrowed'){await p.click('[data-act=l-dir][data-v=borrowed]');await p.waitForTimeout(100)}
  await p.selectOption('#l-acct',acct);await p.waitForTimeout(150);await p.fill('#l-person',person);await p.fill('#l-amt',String(amt));if(amana){await p.check('#l-amana');await p.dispatchEvent('#l-amana','change');await p.waitForTimeout(100)}
  await p.click('[data-act=loan-save]');await p.waitForTimeout(700)};
await mkLoan('borrowed','Muhammad Ishaq',46315,ubl,true);await mkLoan('lent','Salman Khan',5000,ubl);
const lid=await E("S.loans.find(l=>l.person==='Muhammad Ishaq').id");
for(const [a,n] of [[300,''],[2000,''],[16000,'Send to Dawood']]){await E("openLoan('"+lid+"')");await p.waitForTimeout(250);await E("openLoanPay()");await p.waitForTimeout(250);await p.fill('#lp-amt',String(a));if(n)await p.fill('#lp-note',n);await p.click('[data-act=pay-save]');await p.waitForTimeout(700)}
const sid=await E("S.loans.find(l=>l.person==='Salman Khan').id");await E("openLoan('"+sid+"')");await p.waitForTimeout(250);await E("openLoanPay()");await p.waitForTimeout(250);await p.fill('#lp-amt','1500');await p.fill('#lp-note','Cash');await p.click('[data-act=pay-save]');await p.waitForTimeout(700);
await E("closeSheet()");await p.waitForTimeout(300);
const ka=await E("personGroups('amana').find(g=>g.name==='Muhammad Ishaq').key"),kl=await E("personGroups('lent').find(g=>g.name==='Salman Khan').key");
const d=JSON.parse(await E("JSON.stringify(stmtData('"+ka+"','amana','all'))"));ok(d.left===28015,'amana still held 28,015');
for(const [k,dir,n] of [[ka,'amana','amana'],[kl,'lent','lent']]){const u=await E("stmtPages(stmtData('"+k+"','"+dir+"','all'))[0].toDataURL('image/png')");fs.writeFileSync('/home/claude/shots/v152_stmt_'+n+'.png',Buffer.from(u.split(',')[1],'base64'))}
ok(fs.existsSync('/home/claude/shots/v152_stmt_amana.png'),'statement drawn');
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
