const __three=async p=>p.evaluate(()=>{const m=window.__testHooks.ms(),f=n=>Math.round(n).toLocaleString('en-US');return 'Income (AED) '+f(m.income)+' Spent '+f(m.spent)+' Left '+f(m.net)});
const {chromium}=require('playwright');const fs=require('fs');const {spawn}=require('child_process');
const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const mock=fs.readFileSync(dir+'mock.js','utf8');
async function mk(b,url,extra){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();p.errs=[];
  p.on('pageerror',e=>p.errs.push(e.message));await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());
  if(extra)await p.addInitScript({content:extra});await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});await p.goto(url);
  p.txt=async s=>(await p.locator(s||'body').innerText()).replace(/ /g,' ');return p}
async function setup(p,bal){await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open',String(bal));await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]')}
(async()=>{
  const b=await chromium.launch();
  // ---- error screen shows the real reason
  let p=await mk(b,'file://'+dir+'../index.html','window.__failSelect=true;');
  await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('[data-act=retry]');
  let t=await p.txt();ok(t.includes('permission')&&t.includes('Details: permission denied for table accounts'),'load failure explains permission problem and shows details');
  await p.context().close();
  // ---- investments and net worth
  p=await mk(b,'file://'+dir+'../index.html');
  await setup(p,10000);
  const nw=async()=>{await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=networth]');return (await p.txt('.hero'))};
  const accTxt=async()=>{await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=accounts]');return await p.txt()};
  ok((await nw()).includes('AED 10,000'),'net worth starts at cash only');
  await p.click('[data-act=wtab][data-v=investments]');ok((await p.txt()).includes('Nothing here yet'),'empty investments state');
  // existing holding
  await p.click('[data-act=inv-add]');await p.fill('#i-name','US ETF');await p.selectOption('#i-type','etf');await p.fill('#i-plat','Broker A');await p.fill('#i-qty','10');await p.fill('#i-bp','100');await p.fill('#i-fees','5');await p.fill('#i-cp','120');
  ok((await p.txt('#i-prev')).includes('Total paid AED 1,005.00')&&(await p.txt('#i-prev')).includes('Worth today AED 1,200.00'),'live preview of paid and worth');
  await p.click('[data-act=inv-save]');await p.waitForTimeout(200);
  let h=await p.txt('.hero')+' '+await p.txt('.kp3');ok(h.includes('AED 1,200')&&h.includes('+AED 195'),'existing holding: worth 1,200, gain 195: '+h.replace(/\s+/g,' '));
  ok((await nw()).includes('AED 11,200'),'net worth includes holding at today\'s value');
  ok((await accTxt()).includes('AED 10,000.00'),'existing holding does not touch account balance');
  // buy now
  await p.click('[data-act=wtab][data-v=investments]');await p.click('[data-act=inv-add]');await p.click('[data-act=inv-mode][data-v=buy]');ok(await p.isVisible('#i-acct'),'pay-from appears when buying');
  await p.fill('#i-name','Gold bar');await p.selectOption('#i-type','gold');await p.fill('#i-qty','2');await p.fill('#i-bp','500');await p.click('[data-act=inv-save]');await p.waitForTimeout(200);
  ok((await accTxt()).includes('AED 9,000.00'),'buying takes 1,000 from the account');
  ok((await nw()).includes('AED 11,200'),'buying does not change net worth');
  await p.click('[data-go=home]');let k=await __three(p);ok(/Spent\s+0/.test(k),'buying is not counted as spending: '+k.replace(/\s+/g,' '));
  // update price
  await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=investments]');await p.click('[data-act=inv]:has-text("US ETF")');await p.click('[data-act=inv-price]');await p.click('#sheet [data-act=pr-c][data-v=AED]');await p.fill('#p-price','130');
  ok((await p.txt('#p-prev')).includes('1,300.00'),'price preview');await p.click('[data-act=price-save]');await p.waitForTimeout(200);
  ok((await nw()).includes('AED 11,300'),'price update raises net worth');
  // dividend
  await p.click('[data-act=wtab][data-v=investments]');await p.click('[data-act=inv]:has-text("US ETF")');await p.click('[data-act=inv-div]');await p.click('#sheet [data-act=pr-c][data-v=AED]');await p.fill('#d-amt','50');await p.click('[data-act=div-save]');await p.waitForTimeout(200);
  ok((await accTxt()).includes('AED 9,050.00'),'dividend added to account');
  await p.click('[data-go=home]');k=await __three(p);ok(/Income \(AED\)\s+50/.test(k),'dividend counts as income: '+k.replace(/\s+/g,' '));
  // partial sale
  await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=investments]');await p.click('[data-act=inv]:has-text("US ETF")');await p.click('[data-act=inv-sell]');await p.click('#sheet [data-act=pr-c][data-v=AED]');await p.fill('#s-qty','4');await p.fill('#s-price','140');await p.fill('#s-fees','2');await p.selectOption('#s-acct',{index:1});
  ok((await p.txt('#s-prev')).includes('558.00')&&(await p.txt('#s-prev')).includes('+AED 156.00'),'sale preview: receive 558, profit 156: '+(await p.txt('#s-prev')));
  await p.click('[data-act=sell-save]');await p.waitForTimeout(250);
  ok((await accTxt()).includes('AED 9,608.00'),'sale proceeds added to account');
  const invs=await p.evaluate(()=>window.__db.investments.filter(x=>x.name==='US ETF').map(x=>({q:x.quantity,s:x.status,f:x.fees})));
  ok(invs.length===2&&invs.some(x=>x.s==='open'&&x.q===6&&x.f===3)&&invs.some(x=>x.s==='sold'&&x.q===4&&x.f===2),'sale split into 6 held and 4 sold: '+JSON.stringify(invs));
  await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=investments]');t=await p.txt();ok(t.includes('Sold')&&t.includes('+AED 156.00 made'),'sold list shows realised profit 156');
  await p.click('[data-go=home]');k=await __three(p);ok(/Income \(AED\)\s+50/.test(k),'sale is not counted as income');
  // other asset and debt
  await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=networth]');await p.click('[data-act=simple][data-k=assets]');await p.fill('#x-name','Car');await p.fill('#x-amt','40000');await p.click('[data-act=simple-save]');await p.waitForTimeout(150);
  await p.click('[data-act=simple][data-k=liabilities]');await p.fill('#x-name','Car loan');await p.fill('#x-amt','24000');await p.fill('#x-pay','1500');await p.click('[data-act=simple-save]');await p.waitForTimeout(150);
  h=await p.txt('.hero');ok(h.includes('AED 27,388'),'net worth 27,388 = 9,608 + 780 + 1,000 + 40,000 - 24,000: '+h.replace(/\s+/g,' '));
  ok((await p.txt()).includes('Pays AED 1,500.00 a month'),'debt monthly payment shown');
  // snapshot
  await p.waitForTimeout(3200);const sn=await p.evaluate(()=>window.__db.net_worth_snapshots.map(s=>[s.month,s.net_worth,s.assets,s.liabilities]));
  ok(sn.length===1&&sn[0][1]===27388&&sn[0][2]===51388&&sn[0][3]===24000,'monthly snapshot saved once: '+JSON.stringify(sn));
  await p.click('[data-act=simple][data-k=assets][data-id]');await p.fill('#x-amt','41000');await p.click('[data-act=simple-save]');await p.waitForTimeout(3200);
  const sn2=await p.evaluate(()=>window.__db.net_worth_snapshots.map(s=>s.net_worth));ok(sn2.length===1&&sn2[0]===28388,'snapshot updated, not duplicated: '+sn2);
  // investment move rows
  await p.click('[data-go=activity]');ok((await p.txt('#txlist')).includes('Bought Gold bar'),'purchase listed in Activity');
  await p.click('[data-act=edit]:has-text("Bought Gold bar")');ok(!(await p.isVisible('#sheet'))&&(await p.txt('#toast')).includes('Investments'),'investment moves are changed from Investments page');
  // delete holding
  await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=investments]');await p.click('[data-act=inv]:has-text("Gold bar")');await p.click('[data-act=inv-del]');await p.click('[data-act=inv-del]');await p.waitForTimeout(200);
  ok((await accTxt()).includes('AED 9,608.00'),'deleting a holding keeps account balance');
  ok((await nw()).includes('AED 28,388')===false&&(await nw()).includes('AED 27,388'),'net worth drops by the holding value only');
  // validation
  await p.click('[data-act=wtab][data-v=investments]');await p.click('[data-act=inv-add]');await p.click('[data-act=inv-save]');ok((await p.txt('#i-err')).length>0,'empty investment rejected');await p.click('[data-act=close]');
  // lock delay: each time I leave
  await p.click('[data-go=settings]');await p.click('[data-act=pin-set]');await p.fill('#n-pin','4321');await p.fill('#n-pin2','4321');await p.click('[data-act=pin-save]');await p.waitForTimeout(500);
  await p.click('[data-act=lockdelay][data-v=now]');
  await p.evaluate(()=>{window.__rn=Date.now;Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));Date.now=()=>window.__rn()+5000;Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
  await p.waitForTimeout(100);ok(await p.isVisible('#lock'),'locks after a short absence when set to each time');
  const stored=await p.evaluate(()=>localStorage.getItem('fcc-lock'));ok(stored==='now','lock choice remembered');
  await p.context().close();
  // ---- no PKR clutter
  p=await mk(b,'file://'+dir+'../index.html');await setup(p,100);await p.click('[data-go=settings]');ok(!(await p.txt()).includes('Exchange rates'),'no exchange-rate box until a PKR account exists');
  await p.context().close();
  // ---- update button over http
  fs.rmSync(require('os').tmpdir()+'/upd',{recursive:true,force:true});fs.mkdirSync(require('os').tmpdir()+'/upd');fs.copyFileSync(dir+'../index.html',require('os').tmpdir()+'/upd/index.html');
  const srv=spawn('python3',['-m','http.server','8123','--directory',require('os').tmpdir()+'/upd'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1200));
  p=await mk(b,'http://localhost:8123/index.html');await setup(p,100);
  await p.click('[data-go=settings]');await p.click('[data-act=check-update]');await p.waitForTimeout(400);ok((await p.txt('#toast')).includes('latest version')&&!(await p.isVisible('[data-act=apply-update]')),'no banner when up to date');
  const cur=fs.readFileSync(require('os').tmpdir()+'/upd/index.html','utf8');fs.writeFileSync(require('os').tmpdir()+'/upd/index.html',cur.replace(/APP_VERSION='[^']+'/,"APP_VERSION='2099-test.99'"));
  await p.click('[data-act=check-update]');await p.waitForSelector('[data-act=apply-update]');ok((await p.txt()).includes('A new version is ready'),'banner appears when a newer version is published');
  await Promise.all([p.waitForNavigation(),p.click('[data-act=apply-update]')]);await p.waitForTimeout(300);
  ok((await p.content()).includes("APP_VERSION='2099-test.99'"),'Update loads the new version');
  srv.kill();await b.close();
  console.log(fails?fails+' FAILED':'ALL PASSED');
})().catch(e=>{console.error('TEST CRASH',e.message.split('\n').slice(0,6).join('\n'));process.exit(1)});
