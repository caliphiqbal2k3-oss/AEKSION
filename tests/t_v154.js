// v154: Update price by whole amount / in PKR with a rate (single and all prices), and Balances on a date.
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
(async()=>{const b=await chromium.launch();let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL ')+m);if(!c)bad++};
const ctx=await b.newContext({viewport:{width:393,height:852,hasTouch:true,isMobile:true}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-26T17:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={dirham:true}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-name','K');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
await E(`(async function(){await updateRow('accounts',S.accounts[0].id,{created_at:'2026-10-01T00:00:00Z'});
 var r=await insertRows('accounts',[{name:'UBL',kind:'bank',currency:'PKR',opening_balance:46315,sort:2,created_at:'2026-10-01T00:00:00Z'},{name:'Cash AED',kind:'cash',currency:'AED',opening_balance:150,sort:3,created_at:'2026-10-01T00:00:00Z'},{name:'Later',kind:'bank',currency:'AED',opening_balance:70,sort:4,created_at:'2026-12-20T00:00:00Z'}]);await loadAll();
 var a=S.accounts[0].id,cat=S.cats.find(c=>c.kind==='expense').id;
 await insertRows('transactions',[{kind:'expense',account_id:a,amount:120,amount_base:120,rate:1,date:'2026-12-01',description:'G',category_id:cat},{kind:'expense',account_id:r[0].id,amount:3,amount_base:3,rate:0,currency:'PKR',date:'2026-12-26',description:'Fee',category_id:cat}]);
 await insertRows('investments',[{name:'MBF',type:'fund',quantity:433.15,buy_price:0.3364,fees:0,buy_date:'2025-06-01',current_price:0.36911,status:'open',platform:'Meezan'},{name:'MIF',type:'fund',quantity:72.91,buy_price:1.9986,fees:0,buy_date:'2025-06-01',current_price:2.151282,status:'open',platform:'Meezan'}]);await loadAll();render()})()`);
await p.waitForTimeout(300);
const inv=n=>E("S.invs.find(v=>v.name==='"+n+"').current_price");
// single price, default per unit AED still works
await E("S.view='wealth';S.wtab='investments';render();openPrice(S.invs.find(v=>v.name==='MBF').id)");
ok(await p.textContent('label[for=p-price]')==='Worth per unit now (AED)','default label is per unit AED');
await p.fill('#p-price','0.3565');await p.click('[data-act=price-save]');await p.waitForTimeout(300);ok(await inv('MBF')===0.3565,'per unit AED saves as typed');
// whole amount in AED
await E("openPrice(S.invs.find(v=>v.name==='MBF').id)");await p.click('[data-act=pr-m][data-v=total]');
ok(await p.inputValue('#p-price')==='154.42','switching to whole amount refills the box with the total ('+await p.inputValue('#p-price')+')');
ok(/all your units/.test(await p.textContent('label[for=p-price]')),'label changes to whole amount');
await p.fill('#p-price','160');await p.dispatchEvent('#p-price','input');ok(/One unit = .*0\.3694/.test(await p.textContent('#p-prev')),'preview shows one unit: '+await p.textContent('#p-prev'));
await p.click('[data-act=price-save]');await p.waitForTimeout(300);ok(Math.abs(await inv('MBF')-160/433.15)<1e-6,'whole amount AED saves price per unit');
// PKR with no rate -> refused, then with rate
await p.evaluate(()=>{try{localStorage.removeItem('aek-pkr-rate')}catch(e){}});
await E("openPrice(S.invs.find(v=>v.name==='MIF').id)");await p.click('[data-act=pr-m][data-v=total]');await p.click('[data-act=pr-c][data-v=PKR]');
ok(await p.isVisible('#pr-rate'),'rate box shows for PKR');await p.fill('#p-price','11356');await p.click('[data-act=price-save]');await p.waitForTimeout(200);
ok(/Type the rate/.test(await p.textContent('#p-err')),'no rate is refused');ok(await inv('MIF')===2.151282,'nothing saved without a rate');
await p.fill('#pr-rate','76.4057');await p.click('[data-act=price-save]');await p.waitForTimeout(300);ok(Math.abs(await inv('MIF')-11356/76.4057/72.91)<1e-6,'PKR whole amount saves the AED price per unit ('+await inv('MIF')+')');
await E("openPrice(S.invs.find(v=>v.name==='MIF').id)");ok(await p.isVisible('#pr-rate'),'opens again in PKR, the fund\'s own currency');
ok(await p.inputValue('#pr-rate')==='76.4057','rate is remembered');ok(Math.abs(+(await p.inputValue('#p-price'))-155.76)<0.02,'per unit in PKR shows about the NAV ('+await p.inputValue('#p-price')+')');
await p.click('[data-act=pr-c][data-v=AED]');ok(Math.abs(+(await p.inputValue('#p-price'))-2.038509)<1e-6,'back to AED shows the AED price');await E("closeSheet()");
// all prices: whole amount PKR, only changed one saved
await E("openPricesAll()");await p.click('[data-act=pr-m][data-v=total]');
const vals=await p.$$eval('[id^=pp-][data-id]',x=>x.map(e=>e.value));ok(Math.abs(+vals[1]-11356)<0.5,'all prices refill in PKR totals: '+vals.join(', '));
await p.fill('[id^=pp-][data-id] >> nth=0','11799');await p.click('[data-act=prices-save]');await p.waitForTimeout(400);
ok(Math.abs(await inv('MBF')-11799/76.4057/433.15)<1e-6,'all prices saves the changed fund');ok(Math.abs(await inv('MIF')-11356/76.4057/72.91)<1e-6,'unchanged fund left alone');
// all prices default still per unit AED
await E("openPricesAll()");ok(/one unit/.test(await p.textContent('#pp-how')),'all prices opens on per unit');await E("closeSheet()");
// balances on a date
await E("S.view='wealth';S.wtab='accounts';render()");ok(!!await p.$('[data-act=bal-on]'),'Accounts has Balances on a date');
await E("S.view='history';render()");ok(!!await p.$('[data-act=bal-on]'),'History has Balances on a date');await p.click('[data-act=bal-on]');await p.waitForSelector('#bo-out');
await p.fill('#bo-day','2026-12-01');await p.dispatchEvent('#bo-day','change');await p.waitForTimeout(200);
let t=await p.textContent('#bo-out');ok(/AED\s*1,150\.00/.test(t.replace(/\s+/g,' '))||/1,150\.00/.test(t),'start of 1 Dec: total AED before the 120 spend');ok(!/Later/.test(t),'account added later is not listed');ok(/added after this day/.test(t),'says an account was added later');
ok(/PKR\s*46,315/.test(t.replace(/\s+/g,' ')),'PKR shown on its own');
await p.click('[data-act=bo-when][data-v=end]');t=await p.textContent('#bo-out');ok(/1,030\.00/.test(t),'end of 1 Dec includes the 120 spend');
await p.click('[data-act=bo-when][data-v=start]');await p.fill('#bo-day','2026-12-26');await p.dispatchEvent('#bo-day','change');await p.waitForTimeout(200);t=await p.textContent('#bo-out');ok(await p.getAttribute('[data-act=bo-when][data-v=end]','aria-pressed')==='true','picking today switches to End of the day');
ok(/46,312/.test(t)&&/Later/.test(t),'today: matches the account balances');
const accTot=await E("String(r2(balances()[S.accounts[0].id]))");ok(t.indexOf(Number(accTot).toLocaleString('en-US',{minimumFractionDigits:2}))>=0,'same as the Accounts screen');
// net worth on a date
await E("closeSheet()");await p.waitForTimeout(3000);
ok(await E("(S.nwDays||[]).some(x=>x.day==='2026-12-26')"),'today\'s net worth record is saved');
await E("openBalOn()");await p.fill('#bo-day','2026-12-26');await p.dispatchEvent('#bo-day','change');await p.waitForTimeout(200);
let nw=await p.$eval('.bo-nw',e=>e.textContent);const live=await E("plain(worth().netWorth,2)");ok(nw.indexOf(live)>=0,'today\'s net worth matches Wealth ('+live+')');
await E(`(async function(){S.loans=S.loans||[];await insertRows('loans',[{direction:'lent',person:'Ali',amount:200,date:'2026-12-10',note:null}]);
  S.nwDays.push({id:'d1',user_id:'user-1',day:'2026-12-15',inv:300,other:0,debt:0});S.snaps.push({id:'s1',user_id:'user-1',month:'2026-11-01',assets:999,liabilities:0,net_worth:999});await loadAll();
  S.nwDays.push({id:'d1',user_id:'user-1',day:'2026-12-15',inv:300,other:0,debt:0});S.snaps.push({id:'s1',user_id:'user-1',month:'2026-11-01',assets:999,liabilities:0,net_worth:999})})()`);
await E("openBalOn()");await p.fill('#bo-day','2026-12-16');await p.click('[data-act=bo-when][data-v=end]');await p.dispatchEvent('#bo-day','change');await p.waitForTimeout(200);
nw=(await p.$eval('.bo-nw',e=>e.textContent)).replace(/\s+/g,' ');const exp=await E("plain(r2(totalBase(balancesAt('2026-12-16')).sum+200+300),2)");
ok(nw.indexOf(exp)>=0&&/Money you lent/.test(nw)&&/last saved on/.test(nw),'16 Dec: accounts + loan lent that day + investments saved 15 Dec = '+exp+' | '+nw.slice(0,160));
await p.fill('#bo-day','2026-12-09');await p.dispatchEvent('#bo-day','change');await p.waitForTimeout(200);nw=(await p.$eval('.bo-nw',e=>e.textContent));
ok(/End of November 2026 \(saved\)/.test(nw)&&/999/.test(nw),'before the daily record: shows the saved month figure');
await p.fill('#bo-day','2026-12-01');await p.click('[data-act=bo-when][data-v=start]');await p.dispatchEvent('#bo-day','change');await p.waitForTimeout(200);nw=(await p.$eval('.bo-nw',e=>e.textContent));
ok(/End of November 2026/.test(nw),'start of 1 Dec uses the end of November');
ok(!/Keep net worth for every day/.test(nw),'no setup button when the table exists');
await E("closeSheet();openBalOn()");await p.fill('#bo-day','2026-12-20');await p.dispatchEvent('#bo-day','change');await p.click('[data-act=bo-when][data-v=start]');await p.waitForTimeout(150);ok(await p.getAttribute('[data-act=bo-when][data-v=start]','aria-pressed')==='true','other days keep your choice');
ok(!errs.length,'no page errors '+errs.join(';'));
await b.close();if(bad){console.log(bad+' failed');process.exit(1)}console.log('all ok')})();
