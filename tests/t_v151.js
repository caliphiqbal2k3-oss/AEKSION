// v151: full walk-through of PKR loans, borrowing and amana (buttons, statement, paid on my behalf, rename, Home and Loans totals) in both modes
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT,sh=n=>'/home/claude/shots/v151_'+n+'_'+LOOK+'.png';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-24T12:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};window.__capOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','e& money');await p.fill('#o-open','300');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
ok(await E('APP_VERSION')==='2026-12-31.187','version');
await p.evaluate(()=>{window.__db.settings[0].allowance={'2026-12':1500}});
await E(`(async function(){await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:100000,sort:2,card_last4:'5568'}]);await loadAll();S.pkOk=true;render()})()`);await p.waitForTimeout(300);
const ubl=await E("S.accounts.find(a=>a.name==='UBL').id"),ae=await E("S.accounts.find(a=>a.name==='e& money').id");
const mkLoan=async(dir,person,amt,acct,amana)=>{await E("openLoanForm(null)");await p.waitForTimeout(200);if(dir==='borrowed'){await p.click('[data-act=l-dir][data-v=borrowed]');await p.waitForTimeout(100)}
  await p.selectOption('#l-acct',acct);await p.waitForTimeout(150);await p.fill('#l-person',person);await p.fill('#l-amt',String(amt));if(amana){await p.check('#l-amana');await p.dispatchEvent('#l-amana','change');await p.waitForTimeout(100)}
  await p.click('[data-act=loan-save]');await p.waitForTimeout(700)};
await mkLoan('lent','Sohail Khan',5000,ubl);await mkLoan('borrowed','Mansoor Ilyas',46315,ubl,true);await mkLoan('borrowed','Adeel',3000,ubl);await mkLoan('lent','Sohail Khan',100,ae);
await E("closeSheet()");await p.waitForTimeout(300);
const L=async n=>await E("JSON.stringify(S.loans.filter(l=>"+n+").map(l=>({id:l.id,c:lcur(l),a:+l.amount})))");
const sp=JSON.parse(await L("l.person==='Sohail Khan'&&lcur(l)==='PKR'"))[0],sa=JSON.parse(await L("l.person==='Sohail Khan'&&lcur(l)==='AED'"))[0],am=JSON.parse(await L("l.person==='Mansoor Ilyas'"))[0],aw=JSON.parse(await L("l.person==='Adeel'"))[0];
ok(sp&&sp.c==='PKR'&&sa&&sa.c==='AED'&&am.c==='PKR'&&aw.c==='PKR','loans saved in the right currency');
const noAed=t=>!/AED|\u20C3/.test(t);
for(const [x,nm,wantPfm] of [[sp,'PKR lent',true],[am,'PKR amana',false],[aw,'PKR borrowed',true]]){await E("openLoan('"+x.id+"')");await p.waitForTimeout(300);const t=await p.textContent('#sheet');
  ok(!!(await p.$('#sheet [data-act=person-stmt]')),nm+': Send statement (PDF) is there');ok(!!(await p.$(nm==='PKR lent'?'#sheet [data-act=person]':'#sheet [data-act=person-add]')),nm+': Add another loan, or All loans when there are more');
  ok(!!(await p.$('#sheet [data-act=pfm]'))===wantPfm,nm+': paid on my behalf button '+(wantPfm?'there':'not for amana'));ok(noAed(t),nm+': no AED on the screen');
  await p.click('#sheet [data-act=person-stmt]');await p.waitForTimeout(300);ok((await p.textContent('#sheet')).length>20&&!!(await p.$('#sheet [data-act]')),nm+': statement options open');await E("closeSheet()");await p.waitForTimeout(250)}
const sd=await E("JSON.stringify(stmtData(personGroups('amana').find(g=>g.name==='Mansoor Ilyas').key,'amana','all'))");ok(/PKR/.test(sd)||/"cur":"PKR"/.test(sd),'amana statement is in PKR');
// paid on my behalf in PKR for Sohail (PKR) - only the PKR loan goes down
await E("openLoan('"+sp.id+"')");await p.waitForTimeout(300);await p.click('#sheet [data-act=pfm]');await p.waitForTimeout(300);
ok((await p.textContent('#sheet')).includes('Amount (PKR)'),'paid on my behalf asks in PKR');ok((await p.$$eval('#pf-acct option',o=>o.map(x=>x.textContent).join('|'))).includes('UBL')&&!(await p.$$eval('#pf-acct option',o=>o.map(x=>x.textContent).join('|'))).includes('e& money'),'only PKR accounts to record it in');
await p.fill('#pf-amt','1000');await p.selectOption('#pf-cat',{index:1});await p.fill('#pf-note','Dinner');await p.click('#cntb [data-act=cnt-set][data-v=own]');await p.waitForTimeout(150);
ok(/PKR\s?1,000[^]*PKR\s?4,000/.test(await p.textContent('#pf-prev')),'preview: takes PKR 1,000 off, PKR 4,000 left');
await p.click('[data-act=pfm-save]');await p.waitForTimeout(900);
ok((await E("loanLeft(S.loans.find(l=>l.id==='"+sp.id+"'))"))===4000&&(await E("loanLeft(S.loans.find(l=>l.id==='"+sa.id+"'))"))===100,'PKR loan now 4,000; the AED Sohail loan untouched');
// v160: one person, so one rename changes every currency
const kp=await E("personGroups('lent').find(g=>g.cur==='PKR').key");await E("openPerson('lent','"+kp+"')");await p.waitForTimeout(300);
await p.click('#sheet [data-act=person-rename]');await p.waitForTimeout(200);await p.fill('#rn-name','Sohail K');await p.click('[data-act=rename-save],[data-act=rn-save]');await p.waitForTimeout(700);
ok((await p.textContent('#sheet')).includes('Sohail K')&&(await E("S.loans.find(l=>l.id==='"+sa.id+"').person"))==='Sohail K','rename: every currency of the person renamed');
await E("closeSheet();S.view='home';render()");await p.waitForTimeout(400);let h=await p.textContent('#app');
ok(/Held for others[^]*PKR\s?46,315/.test(h),'Home: Held for others card shows the PKR amana');
ok(/In PKR \(kept separate\): owed to you\s*PKR\s?4,000\s*· you owe\s*PKR\s?3,000/.test(h),'Home: money lent card has the PKR totals');
ok(/Adeel[^]*PKR\s?3,000/.test(h),'Home: a PKR person shows in PKR');
await E("S.view='wealth';S.wtab='loans';render()");await p.waitForTimeout(400);ok(/Held for others[^]*Total:\s*PKR\s?46,315/.test(await p.textContent('#app')),'Loans screen: amana total in PKR');
await E("locSet('pk')");await p.waitForTimeout(400);await E("S.view='home';render()");await p.waitForTimeout(400);h=await p.textContent('#app');ok(/Held for others[^]*PKR\s?46,315/.test(h),'Pakistan mode: Held for others too');
await E("openLoan('"+am.id+"')");await p.waitForTimeout(300);ok(!!(await p.$('#sheet [data-act=person-stmt]')),'Pakistan mode: statement button on the PKR amana');
if(SHOT){await p.evaluate(()=>{var t=document.getElementById('toast');if(t)t.hidden=true});await p.screenshot({path:sh('amana')})}
// bills: a PKR bill shows in PKR; PKR subscriptions on their own line
await E(`(async function(){await insertRows('recurring',[{kind:'expense',account_id:'${ubl}',amount:2000,description:'PK internet',frequency:'monthly',next_date:'2026-12-28',active:true,is_subscription:true},{kind:'expense',account_id:'${ae}',amount:50,description:'UAE phone',frequency:'monthly',next_date:'2026-12-29',active:true,is_subscription:true}]);await loadAll();S.view='plan';S.ptab='bills';render()})()`);await p.waitForTimeout(400);
let bt=(await p.textContent('#app')).replace(/\s+/g,' ');ok(/PK internet[^]{0,120}PKR\s?2,000/.test(bt)&&!/PK internet[^]{0,80}AED\s?2,000/.test(bt),'Bills: the PKR bill shows in PKR '+bt.slice(bt.indexOf('PK internet'),bt.indexOf('PK internet')+90));
// captured PKR payment: split shows PKR
await p.evaluate(([a])=>{const D=window.__db,u=D.accounts[0].user_id;D.captured_payments=D.captured_payments||[];D.captured_payments.push({id:'pk1',user_id:u,status:'new',source:'sms',created_at:new Date().toISOString(),ref:'sms-pk1',card:'UBL 5568',currency:'PKR',amount:1500,merchant:'Shop',paid_at:a,direction:'out'})},[new Date().toISOString()]);
await E("capLoad().then(function(){S.capInOk=true;S.capV=25;openCap()})");await p.waitForTimeout(500);
const spb=await p.$('[data-act=cap-split][data-id=pk1]');if(spb){await spb.click();await p.waitForTimeout(300);ok(/PKR\s?1,500/.test(await p.textContent('#sheet'))&&!/AED\s?1,500/.test(await p.textContent('#sheet')),'split of a PKR payment shows PKR')}else ok(/PKR\s?1,500/.test(await p.textContent('#sheet')),'To review shows the PKR payment in PKR');
await E("ACT['cap-split']({dataset:{id:'pk1'}})");await p.waitForTimeout(300);const st2=await p.textContent('#sheet');ok(/Split this payment/.test(st2)&&/PKR\s?1,500/.test(st2)&&!/AED\s?1,500/.test(st2),'Split this payment: PKR 1,500');
await E("closeSheet()");await p.waitForTimeout(300);
ok(!errs.length,'no page errors '+errs.join('|'));
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
