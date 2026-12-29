const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true},colorScheme:'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-02T10:00:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','5000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
await p.evaluate(()=>{const d=window.__db;
 d.loans=d.loans||[];d.loan_payments=d.loan_payments||[];
 d.funds.push({id:'f1',user_id:'user-1',name:'Saving fund',kind:'savings',target_amount:null,target_date:null,archived:false,sort:0,created_at:'2026-11-01T00:00:00Z'});
 d.fund_moves=d.fund_moves||[];d.fund_moves.push({id:'m1',user_id:'user-1',fund_id:'f1',kind:'in',amount:600,date:'2026-12-01',note:'start',created_at:'2026-12-01T10:00:00Z'});});
await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(800);
const E=(c)=>p.evaluate(s=>window.__testHooks.ev(s),c);
const T=async()=>await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));
const num=s=>parseFloat(String(s).replace(/,/g,''));
// baseline
const base=await E('({nw:worth().netWorth,assets:worth().assets,liab:worth().liab,free:freeMoney(),cash:totalBase(balances()).sum,fund:fundsTotal()})');
ok(base.free===base.cash-600,'baseline free money = accounts minus funds ('+base.free+')');
// open the loan form, choose borrowed, tick amana
await E('openLoanForm(null)');await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.getElementById('l-amana-wrap').hidden),'amana switch hidden while "I lent money"');
await p.click('[data-act=l-dir][data-v=borrowed]');await p.waitForTimeout(150);
ok(!(await p.evaluate(()=>document.getElementById('l-amana-wrap').hidden)),'amana switch shows for "I borrowed money"');
await p.fill('#l-person','Harun');await p.fill('#l-amt','1000');await p.check('#l-amana');await p.waitForTimeout(150);
ok(/not yours, so it is left out/.test(await p.evaluate(()=>{const e=document.getElementById('l-amn-txt');return e.hidden?'':e.textContent})),'help text explains the amana');
await p.fill('#l-note','for the trip');
await p.click('[data-act=loan-save]');await p.waitForTimeout(600);
let after=await E('({nw:worth().netWorth,assets:worth().assets,liab:worth().liab,free:freeMoney(),cash:totalBase(balances()).sum,held:amanaHeld(),owe:loanTotals().owe,owed:loanTotals().owed,note:S.loans[0].note})');
ok(after.cash===base.cash+1000,'account balance up by 1000 ('+after.cash+')');
ok(after.nw===base.nw,'net worth unchanged ('+after.nw+')');
ok(after.assets===base.assets&&after.liab===base.liab,'assets and debts unchanged');
ok(after.free===base.free,'free money unchanged ('+after.free+')');
ok(after.held===1000&&after.owe===0,'held 1000, and it is not counted as money you owe');
ok(after.note.indexOf('[amana]')===0,'amana marker stored in the note');
// Home
await p.click('[data-go=home]');await p.waitForTimeout(300);
let t=await T();
ok(/HELD FOR OTHERS/i.test(t)&&/Harun/.test(t)&&/1,000\.00/.test(t),'Home shows the Held for others card with Harun 1,000.00');
ok(/Includes AED 1,000\.00 held for others/.test(t),'cash card says it includes 1,000 held for others');
ok(!/Money lent and owed/i.test(t),'Money lent and owed card does not show the amana');
ok(new RegExp('AED '+(base.free).toLocaleString('en-US')).test(t),'cash in hand still '+base.free);
await p.screenshot({path:'tests/out/v59-home.png',fullPage:false});
await p.evaluate(()=>{const c=document.querySelector('.amana-card');if(c)c.scrollIntoView({block:'center'})});await p.waitForTimeout(200);await p.screenshot({path:'tests/out/v59-home-card.png'});
// Wealth net worth tab shows cash without the amana
await p.click('[data-go=wealth]');await p.waitForTimeout(300);t=await T();
ok(/not counting AED 1,000\.00 held for others/.test(t),'Wealth says the 1,000 is not counted');
// Loans tab
await p.click('[data-act=wtab][data-v=loans]');await p.waitForTimeout(300);t=await T();
ok(/HELD FOR OTHERS/i.test(t)&&/Given back AED 0\.00/.test(t)&&/Still held AED 1,000\.00/.test(t),'Loans tab lists the amana separately');
ok(/You do not owe anyone/i.test(t),'Loans tab still says you owe nobody');
await p.screenshot({path:'tests/out/v59-loans.png'});
// detail sheet
await p.click('[data-act=loan]');await p.waitForTimeout(300);t=await T();
ok(/You still hold for them/i.test(t)&&/They gave you AED 1,000\.00/.test(t),'detail says: you still hold for them');
ok(/for the trip/.test(t)&&!/\[amana\]/.test(t),'note shown without the marker');
ok(/I gave it back/.test(t),'button says I gave it back');
ok(!!(await p.$('[data-act=person-stmt][data-dir=amana]')),'statement button on the amana');
await p.screenshot({path:'tests/out/v59-detail.png'});
// give back 400
await p.click('[data-act=loan-pay]');await p.waitForTimeout(300);
ok(/Giving back to Harun/.test(await T()),'give-back sheet title');
await p.fill('#lp-amt','400');await p.click('[data-act=pay-save]');await p.waitForTimeout(600);
after=await E('({nw:worth().netWorth,free:freeMoney(),cash:totalBase(balances()).sum,held:amanaHeld()})');
ok(after.held===600&&after.cash===base.cash+600,'after giving back 400: holding 600, account '+after.cash);
ok(after.nw===base.nw&&after.free===base.free,'net worth and free money still unchanged');
t=await T();ok(/Given back/i.test(t)&&/400\.00/.test(t),'detail lists the 400 given back');
await p.screenshot({path:'tests/out/v59-detail2.png'});
// statement data
const st=await E("(function(){const g=personGroups('amana')[0];const d=stmtData(g.key,'amana');return {rows:d.rows.length,recv:d.recv,back:d.back,left:d.left,am:d.am,note:d.rows[0].note,pays:d.rows[0].pays.length}})()");
ok(st.am&&st.recv===1000&&st.back===400&&st.left===600&&st.pays===1&&st.note==='for the trip','statement data: received 1000, returned 400, still held 600');
const pdf=await E("(function(){const g=personGroups('amana')[0];const d=stmtData(g.key,'amana');const pg=stmtPages(d);const b=stmtPdf(pg);return {pages:pg.length,size:b.size,type:b.type}})()");
ok(pdf.pages>=1&&pdf.size>1000&&pdf.type==='application/pdf','PDF is built ('+pdf.pages+' page, '+pdf.size+' bytes)');
// person screen for two deposits
await E('closeSheet()');
await E("openLoanForm(null,{person:'Harun',dir:'amana'})");await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.getElementById('l-amana').checked),'Add more opens with the amana switch already on');
await p.fill('#l-amt','250');await p.click('[data-act=loan-save]');await p.waitForTimeout(600);
const two=await E("({held:amanaHeld(),groups:personGroups('amana').length,loans:personGroups('amana')[0].loans.length,lent:personGroups('lent').length,bor:personGroups('borrowed').length})");
ok(two.held===850&&two.groups===1&&two.loans===2&&two.lent===0&&two.bor===0,'second deposit joins Harun (holding 850, one person, two deposits)');
await E("openPerson('amana',personGroups('amana')[0].key)");await p.waitForTimeout(300);t=await T();
ok(/You still hold for them/i.test(t)&&/Give back to Harun/.test(t)&&/Add more/.test(t)&&/received AED 1,250\.00 in total/.test(t),'person page wording');
await p.screenshot({path:'tests/out/v59-person.png'});
const png=await E("(function(){const g=personGroups('amana')[0];const d=stmtData(g.key,'amana');return stmtPages(d)[0].toDataURL('image/png')})()");
fs.writeFileSync(dir+'out/v59-statement.png',Buffer.from(png.split(',')[1],'base64'));
// overspend warning
await E('closeSheet()');
const need=await E('Math.floor(totalBase(balances()).sum-amanaHeld()+50)');
await E('openTx()');await p.waitForTimeout(300);
const hasForm=await p.$('#f-amount');
if(hasForm){await p.fill('#f-amount',String(need));
 await p.evaluate(()=>{const c=document.querySelector('#f-cat, [name=category]');});
 await E("(function(){S.form.desc='Big purchase';const cs=S.cats.filter(c=>c.kind==='expense'&&!c.parent_id);S.form.category_id=(cs.find(c=>c.name!=='Other')||cs[0]).id})()");
 await p.click('#f-save');await p.waitForTimeout(400);
 const er=await p.evaluate(()=>document.getElementById('f-err')?document.getElementById('f-err').textContent:'');
 ok(/hold for others/.test(er),'spending into the amana shows the warning: '+er.slice(0,80));}
else ok(false,'could not open the add-entry form');
// delete everything: net worth back to baseline
await E('closeSheet()');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
console.log(fails?('FAILED '+fails):'ALL PASSED');await b.close();process.exit(fails?1:0)})();
