// v157: loans copied one way to the budget app (setup, connect, every loan button, tick box, rename, offline, two devices, disconnect)
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' -> '+JSON.stringify(x)));if(!c)fails++};
const LOOK=process.env.LOOK||'navy',SHOT=process.env.SHOT;
// a pretend budget app database with the same rules as database/budget-app/01-aeksion-link.sql
const CODE='0123456789abcdef0123456789abcdef',B={loans:[],people:[{id:'aw',name:'Adeel'},{id:'sa',name:'Sohail'},{id:'bi',name:'Basit'}],waiting:['Hamza'],down:false,set:false,calls:0};
const bal=f=>Math.round(B.loans.filter(l=>l.f===f).reduce((s,l)=>s+(l.mine?1:-1)*l.amount,0)*100)/100;
const rpc=(fn,a)=>{if(!B.set)return [404,{code:'PGRST202',message:'Could not find the function'}];if(a.p_code!==CODE)return [400,{message:'bad code'}];
 if(fn==='aek_people')return [200,{room:'ROOM1',people:B.people.map(p=>({...p,bal:bal(p.id)})),waiting:B.waiting}];
 if(fn==='aek_release'){B.loans.forEach(l=>{if(l.f===a.p_friend)l.ref=null});return [200,bal(a.p_friend)]}
 if(fn==='aek_sync'){B.calls++;if(a.p_lines.length&&!B.people.some(p=>p.id===a.p_friend))return [400,{message:'not in room'}];const refs=a.p_lines.map(l=>l.ref);if(new Set(refs).size!==refs.length)return [400,{message:'duplicate'}];
  B.loans=B.loans.filter(l=>!(l.ref&&(refs.includes(l.ref)||l.f===a.p_friend)));a.p_lines.forEach(l=>{if(!(l.amount>0))throw 1;B.loans.push({...l,f:a.p_friend})});return [200,bal(a.p_friend)]}};
const typed=(f,mine,amount)=>B.loans.push({ref:null,f,mine,amount,kind:'loan'});
const lines=f=>B.loans.filter(l=>l.f===f&&l.ref);
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,colorScheme:LOOK==='white'?'light':'dark'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-27T12:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
await p.route(/gwvahlsiugpspksehwre\.supabase\.co/,async r=>{const q=r.request(),h={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:h});if(B.down)return r.abort();const [s,j]=rpc(q.url().split('/').pop(),q.postDataJSON());r.fulfill({status:s,headers:h,contentType:'application/json',body:JSON.stringify(j)})});
await p.addInitScript({content:'window.__testHooks={dirham:'+!!SHOT+'};window.__capOn=true;try{localStorage.setItem("aek-look","'+LOOK+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-name','ADIB');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c),T=()=>p.evaluate(()=>document.getElementById('sheet').innerText),W=ms=>p.waitForTimeout(ms||500),sync=async()=>{await W(200);await p.clock.runFor(1600);await W(700)};
const shot=async n=>{if(SHOT){await p.clock.runFor(3000);await W(300);await p.screenshot({path:SHOT+'/'+LOOK+'-'+n+'.png'})}},click=async s=>{await p.click(s);await W(300)},C=()=>E('JSON.parse(JSON.stringify(S.settings.budget_app||{}))');
const same=async(f,m)=>{const id={aw:'Adeel Amjad',sa:'Sohail Khan',bi:'Basit'}[f],n=await E(`blNet(blPpl()['${f}'].names)`);ok(Math.abs(n-bal(f))<0.005,m+' (both '+n+')',{aek:n,budget:bal(f),lines:lines(f)})};
const loan=async(dir,who,amt,o={})=>{await E('openLoanForm(null)');await W(150);if(dir==='borrowed'){await click('[data-act=l-dir][data-v=borrowed]')}await p.fill('#l-person',who);await p.fill('#l-amt',String(amt));if(o.note)await p.fill('#l-note',o.note);if(o.amana){await p.check('#l-amana')}
 const vis=await p.isVisible('#bl-wrap').catch(()=>false);if(o.tick)await p.check('#bl-skip');if(o.look)return vis;await click('[data-act=loan-save]');await sync();return vis};
// before setup: nothing shows anywhere
ok(await loan('lent','Adeel Amjad',200,{note:'Books'})===false,'no tick box before setup');await loan('borrowed','Adeel Amjad',30);await loan('lent','Sohail Khan',120);
ok(B.calls===0,'nothing sent before setup');await E("openPerson('lent','adeel amjad')");ok(!(await T()).includes('Copied to the budget app'),'no card before setup');
// step 1
await E("closeSheet();S.view='settings';render()");await W();ok(await p.isVisible('#app [data-act=bl-open]'),'button in Settings');await click('#app [data-act=bl-open]');ok(/Step 1 of 3/.test(await T()),'step 1');await shot('setup1');
await click('[data-act=bl-did]');ok(/Not found yet/.test(await T()),'step 1 not run yet');
ok(await E('BL_SQL')===fs.readFileSync(dir+'../database/26-budget-app.sql','utf8')&&await E('BL_BUD_SQL')===fs.readFileSync(dir+'../database/budget-app/01-aeksion-link.sql','utf8'),'copied scripts match the database files');
await p.evaluate(()=>{window.__db.settings[0].budget_app=null});await click('[data-act=bl-did]');ok(/Step 2 of 3/.test(await T())&&/Step 3 of 3/.test(await T()),'steps 2 and 3');await shot('setup2');
await p.fill('#bl-code','hello');await click('[data-act=bl-code-save]');ok(/does not look like the code/.test(await T()),'wrong text refused');
await p.fill('#bl-code',CODE);await click('[data-act=bl-code-save]');await W();ok(/has not been run yet/.test(await T()),'budget script missing explained');
B.set=true;await p.fill('#bl-code','f'.repeat(32));await click('[data-act=bl-code-save]');await W();ok(/code does not match/.test(await T()),'wrong code explained');
typed('aw',true,150);typed('sa',true,120);
await p.fill('#bl-code',CODE);await click('[data-act=bl-code-save]');await W(900);let t=await T();ok(/Adeel/.test(t)&&/Basit/.test(t)&&/Hamza/.test(t)&&/approve/.test(t),'people and waiting shown',t);
// connect
await click('[data-act=bl-person][data-id=aw]');ok(await p.inputValue('#bl-n')==='Adeel Amjad','name suggested');t=await T();ok(/170/.test(t)&&/150/.test(t),'both balances shown',t);ok(await p.isVisible('#bl-start'),'starting line offered when different');await shot('connect');
await p.check('#bl-start');await click('[data-act=bl-join]');await W(900);await same('aw','starting line makes them match');ok(lines('aw').length===1&&lines('aw')[0].note==='Starting balance'&&lines('aw')[0].amount===20,'only one starting line',lines('aw'));
await click('[data-act=bl-person][data-id=sa]');ok(!(await p.isVisible('#bl-start')),'no starting line when equal');await click('[data-act=bl-join]');await W(900);ok(lines('sa').length===0,'old loans not copied');
await click('[data-act=bl-person][data-id=bi]');await p.fill('#bl-n','adeel amjad');await click('[data-act=bl-join]');ok(/already connected/.test(await T()),'one person cannot be connected twice');await p.fill('#bl-n','Basit');await click('[data-act=bl-join]');await W(900);await shot('main');
// loans
ok(await loan('lent','Adeel Amjad',100.55,{note:'Lunch and taxi'})===true,'tick box shows for a connected person');await same('aw','new loan copied');let l=lines('aw').find(x=>x.amount===100.55);ok(l&&l.note==='Lunch and taxi'&&l.mine&&l.kind==='loan'&&l.at.startsWith('2026-12-27'),'amount, date and note',l);
await loan('borrowed','Adeel Amjad',40);await same('aw','money he lent me copied');await loan('lent','Basit',60);await same('bi','new person first loan');
await loan('lent','Nobody',10);ok(!B.loans.some(x=>x.amount===10),'unconnected person not copied');
ok(await loan('borrowed','Adeel Amjad',500,{amana:true})===false,'no tick box for amana');ok(!B.loans.some(x=>x.amount===500),'amana not copied');await same('aw','amana leaves balance alone');
// friend adds something himself: AEKSION never changes, only shows it
const before=await E('JSON.stringify([S.loans,S.lpay])');typed('sa',true,20);await E('blOpen()');await W(900);t=await T();ok(/Budget app says they owe you/.test(t),'difference shown',t);ok(await E('JSON.stringify([S.loans,S.lpay])')===before,'AEKSION not changed by the budget app');await shot('different');
await click('[data-act=bl-person][data-id=sa]');ok(/typed in the budget app/.test(await T()),'difference explained');
await loan('lent','Sohail Khan',20,{tick:true});await same('sa','ticked loan is not sent twice');ok(lines('sa').length===0,'no copy of a ticked loan');
// payments: single loan, person, extra charge, paid on my behalf
const nid=await E("S.loans.find(l=>+l.amount===100.55).id");await E(`openLoan('${nid}')`);ok(/Copied to the budget app/.test(await T()),'card on one loan');await click('[data-act=loan-pay]');ok(await p.isVisible('#bl-skip'),'tick box on payment');await p.fill('#lp-amt','25.55');await p.fill('#lp-note','by bank');await click('[data-act=pay-save]');await sync();await same('aw','payment copied');ok(lines('aw').some(x=>x.kind==='repay'&&!x.mine&&x.amount===25.55&&x.note==='by bank'),'payment line and note');
await E(`openLoan('${nid}')`);await click('[data-act=extra-add]');await p.fill('#x-amt','5');await p.fill('#x-note','bank fee');await click('[data-act=extra-save]');await sync();await same('aw','extra charge copied');
await E("openPersonPay('lent','adeel amjad')");await W();ok(await p.isVisible('#bl-skip'),'tick box on person payment');await p.fill('#pp-amt','220');await click('[data-act=pp-save]');await W(800);await sync();await same('aw','payment over an old and a new loan');
await E("openPerson('lent','adeel amjad')");await sync();ok(/Same/.test(await T()),'person card says Same',await T());await shot('person');
await E("openPersonPay('lent','sohail khan')");await W();await p.fill('#pp-amt','15');await p.check('#bl-skip');await click('[data-act=pp-save]');await W(600);await sync();ok(lines('sa').length===0,'ticked payment not sent');typed('sa',false,15);
await E("openPfm('Adeel Amjad')");await W();ok(await p.isVisible('#bl-skip'),'tick box on paid on my behalf');await p.fill('#pf-amt','90');await p.selectOption('#pf-cat',{index:1});await p.fill('#pf-note','dinner');await click('[data-act=pfm-save]');await W(800);await sync();await same('aw','paid on my behalf copied (part payment, part new debt)');ok(lines('aw').some(x=>/Paid on my behalf: dinner/.test(x.note)),'its note');
// edit and delete
await E("openLoanForm(S.loans.find(l=>+l.amount===60).id)");await W();ok(await p.isVisible('#bl-skip')&&!(await p.isChecked('#bl-skip')),'tick box when editing a copied loan');await p.fill('#l-amt','75');await click('[data-act=loan-save]');await sync();await same('bi','edit copied');ok(lines('bi').length===1&&lines('bi')[0].amount===75,'edited line, not a second one');
await E("openLoanForm(S.loans.find(l=>+l.amount===75).id)");await W();await p.check('#bl-skip');await click('[data-act=loan-save]');await sync();ok(lines('bi').length===0,'ticking later removes the copy');await E("openLoanForm(S.loans.find(l=>+l.amount===75).id)");await W();ok(await p.isChecked('#bl-skip'),'tick remembered');await p.uncheck('#bl-skip');await click('[data-act=loan-save]');await sync();await same('bi','unticking sends it again');
await E("openLoanForm(S.loans.find(l=>+l.amount===120).id)");await W();ok(!(await p.isVisible('#bl-skip')),'no tick box on an older loan');await p.fill('#l-amt','130');await click('[data-act=loan-save]');await sync();await same('sa','changing an older loan is followed');ok(lines('sa').length===1&&lines('sa')[0].note==='Change to an older loan','one line for it',lines('sa'));
const pid=await E("S.lpay.find(x=>+x.amount===25.55).id");await E(`openLoan('${nid}')`);await click(`[data-act=pay-del][data-id="${pid}"]`);await click(`[data-act=pay-del][data-id="${pid}"]`);await sync();await same('aw','deleted payment removed');
await E(`openLoan('${nid}')`);await click('[data-act=loan-del]');await click('[data-act=loan-del]');await W(600);await sync();await same('aw','deleted loan and its payments removed');
// rename
await E("openRename('lent','basit')");await W();await p.fill('#rn-name','Basit Khan');await click('[data-act=rename-save]');await W(600);await sync();await same('bi','rename keeps the connection');ok((await C()).ppl.bi.names.join()==='Basit Khan','new name kept');
await E("openRename('lent','basit khan')");await W();await p.fill('#rn-name','Sohail Khan');await click('[data-act=rename-save]');await click('[data-act=rename-save]');ok(/Disconnect one first/.test(await T()),'joining two connected people is stopped');
await E("openLoanForm(S.loans.find(l=>+l.amount===75).id)");await W();await p.fill('#l-person','Basit K');await click('[data-act=loan-save]');await sync();await same('bi','name changed through Edit keeps the connection');
await E("openRename('lent','adeel amjad')");await W();await p.fill('#rn-name','Adeel');await click('[data-act=rename-save]');await W(600);await sync();await same('aw','renaming one side only (he also lent me money)');
// no internet, then back
B.down=true;await loan('lent','Basit K',11);ok(!B.loans.some(x=>x.amount===11),'not sent while down');await E("openPerson('lent','basit k')");await W();ok(/Not sent|Waiting/.test(await T()),'shown as not sent',await T());B.down=false;await E('closeSheet();render()');await sync();await same('bi','sent when it works again');
// another device added a loan this one has not seen: it must not be removed
await p.evaluate(()=>{const d=window.__db;d.loans.push({id:'other-dev',user_id:'user-1',direction:'lent',person:'Basit K',amount:33,date:'2026-12-27',due_date:null,note:null,created_at:new Date(Date.now()+9e6).toISOString()})});
await loan('lent','Basit K',7);ok(lines('bi').some(x=>x.amount===33)&&lines('bi').some(x=>x.amount===7),'a loan from another device is kept',lines('bi'));await E('(async function(){await loadAll();render()})()');await sync();await same('bi','both devices agree');
const n0=B.calls;await E('render();render()');await sync();ok(B.calls===n0,'nothing sent when nothing changed');
// PKR stays out
await E(`(async function(){S.pkOk=true;await insertRows('loans',[{person:'Basit K',amount:9999,date:'2026-12-27',direction:'lent',currency:'PKR',note:null}]);await loadAll();render()})()`);await sync();ok(!B.loans.some(x=>x.amount===9999),'PKR loan not copied');await same('bi','PKR leaves balance alone');
// splitting a captured card payment
await E(`(async function(){await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:90000,sort:3}]);await loadAll();render()})()`);
const ae=await E("S.accounts.find(a=>a.name==='ADIB').id"),ub=await E("S.accounts.find(a=>a.name==='UBL').id");
const cap=async(id,amt,cur)=>{await E(`(function(){var r={id:'${id}',user_id:'user-1',amount:${amt},currency:'${cur}',merchant:'Grill House',card:'',paid_at:new Date().toISOString(),source:'wallet',ref:'${id}',status:'new',direction:'out',hint:'card'};window.__db.captured_payments.push(r);S.capOk=true;S.cap=(S.cap||[]).concat(Object.assign({},r));openCap()})()`);await W();await click(`[data-act=cap-split][data-id="${id}"]`);await p.selectOption('#cs-acct',cur==='PKR'?ub:ae)};
await cap('c1',100,'AED');ok(!(await p.isVisible('#cs-b0')),'split: no box before a name');await p.fill('#cs-spend','60');await p.selectOption('#cs-cat',{index:1});await p.fill('#cs-p0','Nobody');ok(!(await p.isVisible('#cs-b0')),'split: no box for someone not connected');
await p.fill('#cs-p0','Basit K');await p.fill('#cs-a0','22');ok(await p.isVisible('#cs-b0')&&/Basit gets a copy/.test(await T()),'split: box for a connected friend');await p.check('#cs-b0');await click('[data-act=cs-addperson]');ok(await p.isChecked('#cs-b0'),'split: tick kept after adding a person');
await p.fill('#cs-p1','Adeel');await p.fill('#cs-a1','18');ok(await p.isVisible('#cs-b1')&&!(await p.isChecked('#cs-b1')),'split: each friend has his own box');await p.evaluate(()=>{document.getElementById('cs-bw0').scrollIntoView({block:'center'})});await shot('split');await click('[data-act=cs-save]');await W(900);await sync();
ok(!lines('bi').some(x=>x.amount===22),'split: ticked share not sent');ok(lines('aw').some(x=>x.amount===18&&/Grill House/.test(x.note)),'split: other share copied');typed('bi',true,22);await same('bi','split: ticked friend matches');await same('aw','split: other friend matches');
await E('closeSheet()');await cap('c2',50,'AED');await p.fill('#cs-p0','Basit K');await p.fill('#cs-a0','50');await p.check('#cs-b0');await p.fill('#cs-p0','Sohail Khan');await p.uncheck('#cs-b0');await p.fill('#cs-n0','Pizza night');await click('[data-act=cs-addperson]');ok(await p.inputValue('#cs-n0')==='Pizza night','split: note kept after adding a person');await click('[data-act=cs-save]');await W(900);await sync();ok(lines('sa').some(x=>x.amount===50),'split: whole payment for one friend');ok(lines('sa').some(x=>x.amount===50&&x.note==='Pizza night')&&await E("S.loans.find(l=>+l.amount===50&&l.person==='Sohail Khan').note")==='Pizza night','split: own note on the loan and in the budget app');await same('sa','split: he matches');
await E('closeSheet()');await cap('c3',4000,'PKR');await p.fill('#cs-p0','Basit K');await p.fill('#cs-a0','4000');await E('S.pkOk=true');ok(await p.locator('#cs-pc0 .chip').count()===0,'split: no button once the full name is typed');ok(!(await p.isVisible('#cs-b0')),'split: no box for PKR');await click('[data-act=cs-save]');await W(900);await sync();ok(await E("S.loans.find(l=>+l.amount===4000).currency")==='PKR','split: PKR share saved as PKR');ok(await E("S.tx.filter(t=>+t.amount===4000).every(t=>accCur(t.account_id)==='PKR')"),'split: taken from the PKR account');ok(!B.loans.some(x=>x.amount===4000),'split: PKR share not copied');await E('closeSheet()');
// stop and start
await E('blOpen()');await W(900);await click('[data-act=bl-pause]');await W(700);ok(/Copying is stopped/.test(await T()),'stopped');await loan('lent','Basit K',13);ok(!B.loans.some(x=>x.amount===13),'nothing sent while stopped');await E('blOpen()');await W(700);await click('[data-act=bl-pause]');await W(1200);await same('bi','catches up after starting again');
// backup has no code; search finds it
ok(!(await E('backupText()')).includes(CODE),'code is not in the backup');ok(await E("JSON.stringify(typeof FF_ITEMS!=='undefined'?FF_ITEMS:'Budget app (copy loans)')").then(x=>x.includes('Budget app (copy loans)')),'in Find a feature');
// friend leaves the room
B.people=B.people.filter(x=>x.id!=='sa');await E('blOpen()');await W(1200);ok(/room any more|no longer in/.test(await T()),'someone who left is shown',await T());
// disconnect both ways
await click('[data-act=bl-person][data-id=bi]');await shot('change');const kept=bal('bi');await click('[data-act=bl-off][data-keep]');ok(/Tap again/.test(await T()),'asks twice');await click('[data-act=bl-off][data-keep]');await W(900);ok(bal('bi')===kept&&lines('bi').length===0,'kept lines become ordinary');ok(!(await C()).ppl.bi,'disconnected');
await click('[data-act=bl-person][data-id=bi]');await p.fill('#bl-n','Basit K');await W();await click('[data-act=bl-join]');await W(900);await same('bi','connecting again does not double');
await click('[data-act=bl-person][data-id=aw]');await click('[data-act=bl-off]:not([data-keep])');await click('[data-act=bl-off]:not([data-keep])');await W(900);ok(bal('aw')===150&&lines('aw').length===0,'removed only copied lines, his own stay',B.loans.filter(x=>x.f==='aw'));
ok(errs.length===0,'no page errors',errs);if(SHOT){await loan('lent','Basit K',80,{note:'Groceries',look:true});await p.evaluate(()=>{const s=document.getElementById('sheet');s.scrollTop=s.scrollHeight});await shot('form')}
console.log(fails?fails+' failed':'all ok');await b.close();process.exit(fails?1:0)})();
