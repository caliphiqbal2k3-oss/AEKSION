// v165: "Closed as copies" as short rows, with Clear list. Made-up data.
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');const SHOT=process.env.SHOT||'';
(async()=>{const b=await chromium.launch();let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL ')+m);if(!c)bad++};
for(const look of ['navy','white'])for(const w of look==='navy'?[397,340]:[397]){
const ctx=await b.newContext({viewport:{width:w,height:859},hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-27T23:22:00+04:00')});await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
await p.addInitScript({content:'window.__testHooks={dirham:true};window.__capOn=true;window.__mailOn=true;try{localStorage.setItem("aek-look","'+look+'")}catch(e){}'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','100');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c),W=ms=>p.waitForTimeout(ms);
await E(`(async function(){S.session.user.user_metadata={name:'Test User'};await insertRows('accounts',[{name:'NayaPay',kind:'wallet',currency:'PKR',opening_balance:1,sort:3},{name:'UBL',kind:'bank',currency:'PKR',opening_balance:1,sort:4,card_last4:'5568'}]);await loadAll()})()`);
const add=o=>p.evaluate(o=>window.__db.captured_payments.push(Object.assign({user_id:'user-1',status:'declined',currency:'PKR',source:'email',card:'UBL 68',direction:'out',hint:'copy:sent',created_at:new Date().toISOString(),ref:o.id},o)),o);
const dayMail='A Transfer Debit transaction of PKR. 100.00 was made on Sunday December  27, 2026. Transaction description: EB1544000001 UBL DIGITAL:IBFT Instrument number: 467023 Regards';
await add({id:'a1',amount:100,merchant:'Sent to someone',body:dayMail,paid_at:'2026-12-27T21:16:00+04:00'});await add({id:'a2',amount:1000,merchant:'Sent to Test User (Easypaisa)',paid_at:'2026-12-27T20:36:00+04:00'});await add({id:'a3',amount:125000.5,merchant:'From Mansoor Sample Person Khan (Standard Chartered)',direction:'in',hint:'copy:received',paid_at:'2026-12-27T19:06:00+04:00'});await add({id:'a4',amount:551,merchant:'Sent to Test User (Easypaisa)',source:'sms',card:'UBL 5568',paid_at:'2026-12-27T18:29:00+04:00'});
await add({id:'z1',amount:9,merchant:'Declined by hand',hint:'sent',paid_at:'2026-12-27T10:29:00+04:00'});
const load=async()=>{await E("(async function(){try{closeSheet()}catch(e){}await capLoad();S.capInOk=true;S.capV=25;render();openCap()})()");await W(250)};const sheet=()=>p.textContent('#sheet');const hints=()=>E("window.__db.captured_payments.map(c=>c.id+'='+c.status+'/'+c.hint).join(' ')");
await load();if(look==='navy')ok(await E('APP_VERSION')==='2026-12-30.179','version');
await p.click('[data-act=cap-copies]');await W(300);const t=await sheet();ok(await p.locator('#sheet .cap-copy').count()===4&&!/Declined by hand/.test(t),look+' '+w+': 4 short rows, nothing you declined yourself');
ok(!/21:16/.test(t)&&/20:36/.test(t),'an email that gives only the day shows only the day');
ok(await p.evaluate(()=>{const s=document.querySelector('#sheet');return s.scrollWidth<=s.clientWidth+1&&[...s.querySelectorAll('.cap-copy')].every(r=>{const a=r.children[0].getBoundingClientRect(),b=r.children[1].getBoundingClientRect(),q=r.getBoundingClientRect();return a.right<=b.left+1&&b.right<=q.right+1&&q.height<(r.textContent.includes('Mansoor')?190:125)})}),'rows fit, nothing overlaps');
ok(await p.evaluate(()=>[...document.querySelectorAll('#sheet [data-act=cap-uncopy]')].every(x=>x.getBoundingClientRect().height>=44)),'Put back is big enough to tap');
if(SHOT&&w===397)await p.screenshot({path:SHOT+'/k-list-'+look+'.png'});
await p.click('[data-act=cap-clear-ask]');await W(300);ok(/4 items will leave/.test(await sheet()),'asks first');if(SHOT&&w===397)await p.screenshot({path:SHOT+'/k-ask-'+look+'.png'});
await p.click('#sheet [data-act=cap-copies]');await W(250);ok(await p.locator('#sheet .cap-copy').count()===4,'Cancel keeps the list');
await p.click('[data-act=cap-uncopy][data-id=a2]');await W(300);ok(/a2=new\/sent/.test(await hints()),'Put back works');
await E("openCopies();askClearCopies();window.__fail=true");await p.click('[data-act=cap-clear]');await W(300);await E('window.__fail=false');ok(await E('S.capCopy.length')===3&&!/:x/.test(await hints()),'no internet: nothing cleared');
await E('askClearCopies()');await p.click('[data-act=cap-clear]');await W(300);const h=await hints();ok(/a1=declined\/copy:sent:x/.test(h)&&/a3=declined\/copy:received:x/.test(h)&&/z1=declined\/sent( |$)/.test(h)&&/a2=new\/sent/.test(h),'cleared, others untouched');
ok(!/Closed as copies/.test(await sheet()),'button gone');await load();ok(!/Closed as copies/.test(await sheet()),'still gone after opening the app again');
// a late copy still matches a cleared one's payment, and only the new one is listed
await add({id:'b1',status:'new',amount:9,merchant:'Sent to Test User (NayaPay)',hint:'sent',source:'sms',card:'UBL 5568',paid_at:'2026-12-27T10:29:30+04:00'});await load();ok(/b1=declined\/copy:sent( |$)/.test(await hints())&&/Closed as copies \(1\)/.test(await sheet()),'a new copy brings the list back with 1');
await p.click('[data-act=cap-copies]');await W(200);await p.click('[data-act=cap-clear-ask]');await W(200);ok(/1 item will leave/.test(await sheet()),'wording for one');
ok(!errs.length,'no page errors '+errs.join(';'));await ctx.close()}
await b.close();if(bad){console.log(bad+' failed');process.exit(1)}console.log('all ok')})();
