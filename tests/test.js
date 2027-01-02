const __three=async p=>p.evaluate(()=>{const m=window.__testHooks.ms(),f=n=>Math.round(n).toLocaleString('en-US');return 'Income (AED) '+f(m.income)+' Spent '+f(m.spent)+' Left '+f(m.net)});
const {chromium}=require('playwright');
const fs=require('fs');
const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'light'});
  const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
  await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());
  await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:fs.readFileSync(dir+'mock.js','utf8')});
  await p.goto('file://'+dir+'../index.html');
  const txt=async s=>(await p.locator(s||'body').innerText()).replace(/\u00a0/g,' ');
  // login
  ok((await txt()).includes('Sign in'),'login screen');
  await p.fill('#em','a@b.c');await p.fill('#pw','wrong');await p.click('#lbtn');await p.waitForTimeout(150);
  ok((await txt()).includes('not right'),'wrong password rejected');
  await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
  ok((await txt()).includes('Welcome'),'onboarding shown');
  // PKR needs rate
  await p.selectOption('#o-cur','PKR');ok(!(await p.$('#o-rate')),'no exchange rate asked for PKR');
  await p.selectOption('#o-cur','AED');
  await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');ok(await p.isVisible('[data-act=pin-later]'),'offers PIN right after first setup');await p.click('[data-act=pin-later]');
  let t=await txt();ok(t.includes('AED 5,000'),'home shows 5,000 safe to spend');
  const cats=await p.evaluate(()=>window.__db.categories.length);ok(cats>=30,'categories seeded: '+cats);
  // add expense
  await p.click('.plus');await p.waitForSelector('#f-amount');
  await p.fill('#f-amount','120.50');await p.click('[data-act=pick-cat]:has-text("Food")');
  await p.click('[data-act=pick-cat]:has-text("Groceries")');await p.fill('#f-desc','Carrefour');await p.click('#f-save');await p.waitForSelector('.toast');
  t=await txt();ok(t.includes('AED 4,879.50'),'balance after expense 4,879.50');
  // income
  await p.click('.plus');await p.click('[data-act=form-kind][data-v=income]');await p.fill('#f-amount','16500');await p.click('[data-act=pick-cat]:has-text("Salary")');await p.fill('#f-desc','Salary');await p.click('#f-save');await p.waitForTimeout(150);
  t=await txt();ok(t.includes('AED 21,379.50'),'balance after salary 21,379.50');
  // validation
  await p.click('.plus');await p.click('#f-save');ok((await txt('#f-err')).includes('amount'),'zero amount rejected');await p.click('[data-act=close]');
  // PKR account via accounts tab
  await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=accounts]');await p.click('[data-act=add-account]');await p.fill('#a-name','Pakistan cash');await p.selectOption('#a-cur','PKR');await p.fill('#a-open','100000');await p.click('[data-act=save-acc]');await p.waitForTimeout(200);
  t=await txt();ok(!t.includes('exchange rate'),'v137: PKR is kept separate, no rate asked');
  await p.click('[data-go=home]');await p.waitForTimeout(300);
  t=await txt();
  // v137: PKR is not converted: the AED total stays 21,379.50 and Pakistan money shows on its own line
  ok(t.includes('AED 21,379')&&t.includes('In Pakistan'),'total stays in AED, PKR shown on its own line');
  // PKR expense: kept separate (this old mock has no loans table, so mark the PKR setup step as done)
  await p.evaluate(()=>window.__testHooks.ev('S.pkOk=true'));
  await p.click('.plus');await p.selectOption('#f-acct',{label:'Pakistan cash (PKR)'});
  ok(!(await p.$('#f-rate')),'v137: no rate box for PKR');
  await p.click('#cntb [data-act=cnt-set][data-v=own]');/* v175: in the UAE it starts on AED */await p.fill('#f-amount','15000');await p.click('[data-act=pick-cat]:has-text("Shopping")');await p.fill('#f-desc','Gift');await p.click('#f-save');await p.waitForTimeout(200);
  const row=await p.evaluate(()=>window.__db.transactions.find(x=>x.description==='Gift'));
  ok(row&&row.amount_base===0&&row.rate===0,'v137: PKR expense kept out of AED (base 0): '+(row&&row.amount_base));
  // transfer AED->PKR cross currency
  await p.click('.plus');await p.click('[data-act=form-kind][data-v=transfer]');await p.selectOption('#f-acct',{label:'Main account (AED)'});await p.fill('#f-amount','1000');
  await p.selectOption('#f-to',{label:'Pakistan cash (PKR)'});await p.waitForSelector('#f-toamt');await p.fill('#f-toamt','77000');await p.click('#f-save');await p.waitForTimeout(200);
  const bal=await p.evaluate(()=>{const d=window.__db;return d.accounts.map(a=>a.name)});
  await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=accounts]');t=await txt();
  // AED: 5000-120.5+16500-1000=20379.5 ; PKR: 100000-15000+77000=162000
  ok(t.includes('AED 20,379.50'),'AED account after transfer');ok(t.includes('PKR 162,000'),'PKR account after transfer');
  // transfer not counted as spend
  await p.click('[data-go=home]');t=await txt();
  const home=await __three(p);ok(home.includes('16,500')&&home.includes('121'),'income 16,500, spent 121 (PKR not counted)—got '+home.replace(/\s+/g,' '));
  // refund reduces spend
  await p.click('.plus');await p.click('[data-act=form-kind][data-v=income]');await p.click('[data-act=form-refund][data-v=true]');await p.fill('#f-amount','20.50');
  await p.click('[data-act=pick-cat]:has-text("Food")');await p.fill('#f-desc','Return');await p.click('#f-save');await p.waitForTimeout(200);
  const h2=await __three(p);ok(h2.includes('16,500')&&h2.includes('100'),'refund: income unchanged, spent 100—got '+h2.replace(/\s+/g,' '));
  // reconcile
  await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=accounts]');await p.click('[data-act=acv]:has-text("Main account")');await p.click('[data-act=reconcile]');
  await p.fill('#c-real','20000');await p.dispatchEvent('#c-real','input');
  // app balance: 20379.5+20.5=20400 ; diff -400
  ok((await txt('#c-diff')).includes('400'),'reconcile shows difference 400: '+(await txt('#c-diff')));
  await p.click('#c-save');await p.waitForTimeout(200);
  const ad=await p.evaluate(()=>window.__db.transactions.find(x=>x.is_adjustment));ok(ad&&ad.kind==='expense'&&ad.amount===400,'adjustment expense 400 recorded');
  await p.click('[data-go=home]');const h3=await __three(p);ok(h3.includes('100'),'adjustment excluded from spending');
  t=await txt();ok(t.includes('AED 20,000')||t.includes('AED 41,'),'balances match bank after adjustment');
  // soft delete + undo + restore
  await p.click('[data-go=activity]');await p.click('[data-act=edit]:has-text("Carrefour")');await p.click('[data-act=del-tx]');await p.click('[data-act=del-tx]');await p.waitForSelector('#tact');
  ok(!(await txt('#txlist')).includes('Carrefour'),'deleted entry hidden');
  await p.click('#tact');await p.waitForTimeout(200);ok((await txt('#txlist')).includes('Carrefour'),'undo restores');
  // search
  await p.fill('#q','salary');ok(!(await txt('#txlist')).includes('Carrefour')&&(await txt('#txlist')).includes('Salary'),'search filters');await p.fill('#q','');
  // frequent chips after a repeat
  await p.click('.plus');await p.fill('#f-amount','30');await p.click('[data-act=pick-cat]:has-text("Food")');await p.fill('#f-desc','Carrefour');await p.click('#f-save');await p.waitForTimeout(150);
  await p.click('.plus');ok(await p.locator('.chip.quick').count()>0,'repeat chip appears for repeated entry');
  await p.fill('#f-desc','Carrefour');await p.dispatchEvent('#f-desc','change');
  ok(await p.locator('[data-act=pick-cat][aria-pressed=true]').count()>0,'category auto-suggested from description');await p.click('[data-act=close]');
  // PIN
  await p.click('[data-go=home]');await p.click('[data-go=settings]');await p.click('[data-act=pin-set]');await p.fill('#n-pin','1234');await p.fill('#n-pin2','1234');await p.click('[data-act=pin-save]');await p.waitForTimeout(500);
  await p.waitForFunction(()=>window.__db.settings[0].pin_hash&&document.querySelector('#scrim').hidden,null,{timeout:8000}).catch(()=>{});
  const hs=await p.evaluate(()=>window.__db.settings[0]);ok(hs.pin_hash&&hs.pin_hash!=='1234'&&hs.pin_salt,'PIN stored hashed');
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
  await p.evaluate(()=>{window.__realNow=Date.now;Date.now=()=>window.__realNow()+120000});
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
  await p.waitForTimeout(100);ok(await p.isVisible('#lock'),'locks after a minute away');
  for(const k of ['9','9','9','9','go'])await p.click('[data-pin="'+k+'"]');await p.waitForFunction(()=>/Wrong PIN/.test(document.querySelector('#lock').innerText),null,{timeout:8000}).catch(()=>{});ok((await txt('#lock')).includes('Wrong PIN'),'wrong PIN rejected');
  for(const k of ['1','2','3','4','go'])await p.click('[data-pin="'+k+'"]');await p.waitForFunction(()=>document.querySelector('#lock').hidden,null,{timeout:8000}).catch(()=>{});ok(!(await p.isVisible('#lock')),'correct PIN unlocks');
  // escaping
  await p.click('.plus');await p.fill('#f-amount','1');await p.fill('#f-desc','<img src=x onerror=window.__xss=1>');await p.click('[data-act=pick-cat]:has-text("Other")');await p.click('#f-save');await p.waitForTimeout(200);
  ok(!(await p.evaluate(()=>window.__xss)),'script in description is not executed');
  // save failure keeps the sheet
  await p.evaluate(()=>window.__fail=true);await p.click('.plus');await p.fill('#f-amount','5');await p.click('[data-act=pick-cat]:has-text("Food")');await p.click('#f-save');await p.waitForTimeout(150);
  await p.waitForTimeout(300);ok(/Saved on this phone/.test(await txt('#toast'))&&!(await p.isVisible('#sheet')),'a failed save from no connection is kept on the phone');await p.evaluate(()=>window.__fail=false);await p.evaluate(()=>window.__testHooks.ev("oqSet([]).then(function(){return oqApply(true)})"));
  // screenshots
  await p.click('[data-go=home]');await p.waitForTimeout(150);await p.screenshot({path:dir+'out/shot-home-light.png'});
  await p.click('.plus');await p.waitForTimeout(100);await p.screenshot({path:dir+'out/shot-add-light.png'});await p.click('[data-act=close]');
  await p.click('[data-go=activity]');await p.screenshot({path:dir+'out/shot-activity-light.png'});
  const ov=await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth);ok(!ov,'no horizontal scroll on phone');
  await p.emulateMedia({colorScheme:'dark'});await p.click('[data-go=home]');await p.waitForTimeout(150);await p.screenshot({path:dir+'out/shot-home-dark.png'});
  console.log(errs.length?errs.join('\n'):'no page errors');
  console.log(fails?fails+' FAILED':'ALL PASSED');await b.close();
})().catch(e=>{console.error('TEST CRASH',e.message);process.exit(1)});
