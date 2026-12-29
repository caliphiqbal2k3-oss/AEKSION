const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:fs.readFileSync(dir+'mock.js','utf8')});await p.goto('file://'+dir+'../index.html');
const txt=async s=>(await p.locator(s||'body').innerText()).replace(/ /g,' ');
await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');
await p.click('[data-go=wealth]');await p.click('[data-act=wtab][data-v=investments]');await p.click('[data-act=inv-add]');
await p.fill('#i-name','Apple');await p.fill('#i-plat','Sarwa');await p.fill('#i-qty','1.04');
await p.click('[data-act=inv-pm][data-v=total]');ok(await p.isVisible('#i-btot')&&!(await p.isVisible('#i-bp')),'whole-amount box replaces per-unit box');
await p.fill('#i-btot','950');await p.click('[data-act=inv-cm][data-v=total]');await p.fill('#i-ctot','1010');
let pv=await txt('#i-prev');ok(pv.includes('Total paid AED 950.00')&&pv.includes('Worth today AED 1,010.00')&&pv.includes('+AED 60.00'),'preview from totals: '+pv);
await p.click('[data-act=inv-pm][data-v=unit]');let u=await p.inputValue('#i-bp');ok(Math.abs(+u-913.461538)<1e-5,'switching back fills per-unit price: '+u);
await p.click('[data-act=inv-pm][data-v=total]');ok(await p.inputValue('#i-btot')==='950','switching again gives 950 back');
await p.screenshot({path:dir+'out/shot-inv-form.png'});
await p.click('[data-act=inv-save]');await p.waitForTimeout(250);
const r=await p.evaluate(()=>window.__db.investments[0]);ok(r.quantity===1.04&&Math.abs(r.buy_price*1.04-950)<0.001&&Math.abs(r.current_price*1.04-1010)<0.001,'stored per-unit values reproduce the totals: '+r.buy_price+' / '+r.current_price);
await p.click('[data-act=wtab][data-v=networth]');ok((await txt('.hero')).includes('AED 2,010'),'net worth uses 1,010: '+(await txt('.hero')).replace(/\s+/g,' '));
// empty worth in total mode = same as paid; per-unit still works
await p.click('[data-act=wtab][data-v=investments]');await p.click('[data-act=inv-add]');await p.fill('#i-name','Gold');await p.fill('#i-qty','2');await p.click('[data-act=inv-pm][data-v=total]');await p.fill('#i-btot','400');await p.click('[data-act=inv-cm][data-v=total]');
pv=await txt('#i-prev');ok(pv.includes('Worth today AED 400.00'),'empty worth = same as paid: '+pv);
await p.click('[data-act=inv-save]');await p.waitForTimeout(200);
// edit shows per-unit by default
await p.click('[data-act=inv]:has-text("Apple")');await p.click('[data-act=inv-edit]');ok(Math.abs(+(await p.inputValue('#i-bp'))-913.461538)<1e-5,'edit form shows per-unit price');
const ov=await p.evaluate(()=>{const d=document.querySelector('#i-date').getBoundingClientRect(),s=document.querySelector('#sheet').getBoundingClientRect();return d.right<=s.right+1});ok(ov,'date box fits inside the sheet');
console.log(errs.length?errs.join('\n'):'no page errors');console.log(fails?fails+' FAILED':'ALL PASSED');await b.close()})().catch(e=>{console.error('CRASH',e.message.split('\n').slice(0,5).join('\n'));process.exit(1)});
