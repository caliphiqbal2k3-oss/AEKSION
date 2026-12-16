// v113: the wallet on Home, the Card library, and card design + last 4 digits on an account
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
async function start(b,cardsOn){const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'+(cardsOn?'window.__cardsOn=true;':'')});await p.addInitScript({content:mock});
  await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
  await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
  const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);return {p,E,errs}}
(async()=>{const b=await chromium.launch();
  /* 1. before the setup script */
  let {p,E,errs}=await start(b,false);
  await E("loadAll().then(function(){render()})");await p.waitForTimeout(300);
  ok(await p.$('.wl .hero.cash.wl-on'),'Cash in hand sits inside the wallet on Home');
  ok((await p.$$('.wl .wl-cd')).length===0,'empty tray until a design is added');
  ok((await p.textContent('.wl')).includes('Cash in hand'),'wallet shows Cash in hand');
  ok(await E("S.cardsOk")===false,'without the setup script cards are off');
  await p.click('.wl .hero-i');await p.waitForTimeout(200);ok((await p.textContent('#sheet')).includes('not set aside in funds')||(await p.textContent('#sheet')).includes('Nothing is set aside'),'(i) on the wallet opens the explanation in a sheet');
  await E("closeSheet()");await p.click('.wl .wl-pock',{force:true}).catch(()=>{});await E("wlOpen()");await p.waitForTimeout(200);
  const ws=await p.textContent('#sheet');ok(ws.includes('No design yet'),'accounts without a design show No design yet');ok(ws.includes('Your wallet')&&ws.includes('= Cash in hand')&&ws.includes('In all accounts'),'opened wallet shows cards and the sum');
  await p.click('#sheet [data-act=wl-lib]');await p.waitForTimeout(200);ok((await p.textContent('#sheet')).includes('Copy setup script'),'Card library asks for the setup step first');
  await E("closeSheet();openAccount(S.accounts[0].id)");await p.waitForTimeout(200);ok(!(await p.$('#a-card')),'no card fields on the account before setup');
  await E("closeSheet();S.view='settings';render()");ok(await p.$('#app [data-act=wl-lib]'),'Settings has a Card library button');
  ok(errs.length===0,'no page errors (before setup) '+errs.join('|'));
  /* 2. with the setup script */
  ({p,E,errs}=await start(b,true));
  await E("loadAll().then(function(){render()})");await p.waitForTimeout(300);
  ok(await E("S.cardsOk")===true,'cards are on after setup');
  await E("wlLib()");await p.waitForTimeout(200);ok(await p.$('#sheet [data-act=wl-add]'),'library has Add a design');
  await p.setInputFiles('#wl-file',dir+'../aeksion-logo.png');await p.waitForSelector('#wl-name',{timeout:5000});
  await p.fill('#wl-name','SIB gold');await p.click('[data-act=card-save]');await p.waitForTimeout(400);
  ok(await E("S.cards.length")===1&&await E("S.cards[0].image.indexOf('data:image/jpeg;base64,')===0"),'design saved as a card-shaped picture');
  ok(await E("S.cards[0].image.length<380000"),'picture is small enough for the database');
  ok((await p.textContent('#sheet')).includes('Not on an account'),'library shows the design is not on an account');
  await E("openAccount(S.accounts[0].id)");await p.waitForTimeout(200);ok(await p.$('#a-card')&&await p.$('#a-l4'),'account sheet has Card design and last 4 digits');
  await p.selectOption('#a-card',await E("S.cards[0].id"));await p.fill('#a-l4','12a');await p.click('[data-act=save-acc]');await p.waitForTimeout(300);
  ok((await p.textContent('#a-err')).includes('3 or 4 numbers'),'bad last digits are refused');
  await p.fill('#a-l4','3451');await p.click('[data-act=save-acc]');await p.waitForTimeout(500);
  ok(await E("S.accounts[0].card_design===S.cards[0].id&&S.accounts[0].card_last4==='3451'"),'design and last 4 saved on the account');
  ok((await p.$$('.wl .wl-cd')).length===1&&await p.$('.wl .wl-cd.img'),'wallet shows the designed card');
  await E("wlOpen()");await p.waitForTimeout(200);ok((await p.textContent('#sheet')).includes('3451'),'opened wallet shows the last 4 digits');
  await E("wlLib()");await p.waitForTimeout(200);ok((await p.textContent('#sheet')).includes('On '),'library shows which account has the design');
  /* Use on account from the design window */
  await E("(async function(){var n=await insertRows('accounts',[{name:'SIB',kind:'bank',currency:'AED',opening_balance:50,sort:1}]);S.accounts=S.accounts.concat(n);render()})()");await p.waitForTimeout(300);
  await E("wlCardSheet(S.cards[0].id)");await p.waitForTimeout(200);ok(await p.$('#wl-use'),'design window has Use on account');
  await p.selectOption('#wl-use',await E("S.accounts[1].id"));await p.click('[data-act=card-save]');await p.waitForTimeout(500);
  ok(await E("S.accounts[1].card_design===S.cards[0].id&&!S.accounts[0].card_design"),'Use on account moves the design to the chosen account only');
  ok((await p.$$('.wl .wl-cd.img')).length===1,'wallet shows the design on its new account');
  /* captured payments: matched by last digits, else left empty */
  await E("S.accounts=S.accounts.map(function(a,i){return Object.assign({},a,{card_last4:i===0?'3451':'602'})})");
  ok(await E("capMatch({card:'e& money 3451'})===S.accounts[0].id"),'card ending 3451 picks the e& money account');
  ok(await E("capMatch({card:'ADIB 602'})===S.accounts[1].id"),'3-digit ADIB ending matches');
  ok(await E("capMatch({card:'Visa 9999'})===''"),'no match leaves the account empty');
  await E("S.capOk=true;S.cap=[{id:'k1',amount:12,merchant:'Shop A',card:'Visa 9999',ref:'x1',paid_at:new Date().toISOString(),status:'new'},{id:'k2',amount:5,merchant:'Shop B',card:'e& money 3451',ref:'x2',paid_at:new Date().toISOString(),status:'new'}];openCap()");await p.waitForTimeout(300);
  const rv=await p.textContent('#sheet');ok(rv.includes('Choose the account when you accept')&&rv.includes('Account: '),'review list shows the matched account or asks to choose');
  await p.click('[data-act=cap-accept][data-id=k1]');await p.waitForSelector('#f-acct');ok(await p.inputValue('#f-acct')==='','unmatched payment opens with the account empty');
  await p.click('#f-save');await p.waitForTimeout(200);ok((await p.textContent('#f-err')).includes('account'),'saving without an account asks to choose one');
  await E("closeSheet();capAccept('k2')");await p.waitForSelector('#f-acct');ok(await p.inputValue('#f-acct')===await E("S.accounts[0].id"),'matched payment opens with e& money chosen');
  await E("closeSheet();wlLib()");await p.waitForTimeout(200);await p.click('#sheet [data-act=wl-card]');await p.waitForTimeout(200);await p.click('[data-act=wl-del]');await p.waitForTimeout(200);
  ok((await p.textContent('#sheet')).includes('no card'),'removing warns the account will show no card');
  await p.click('[data-act=wl-del-go]');await p.waitForTimeout(400);
  ok(await E("S.cards.length===0&&S.accounts.every(function(a){return !a.card_design})"),'design removed and account cleared');
  ok((await p.$$('.wl .wl-cd')).length===0,'tray is empty again');
  ok(await p.evaluate(()=>{var d=document.querySelector('.wl .hero-sub .dh');return !d||/Dirham/i.test(getComputedStyle(d).fontFamily)}),'Dirham sign keeps its own font in the wallet');ok(errs.length===0,'no page errors (after setup) '+errs.join('|'));
  await b.close();if(fails){console.log('FAIL t_v113.js');process.exit(1)}console.log('ALL OK')})();
