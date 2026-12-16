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
  await p.setInputFiles('#wl-file',dir+'../aeksion-logo.png');await p.waitForSelector('#wl-crop-use',{timeout:5000});
  ok(await p.$('#wl-stage .wl-h')&&(await p.$$('#wl-stage .wl-h')).length===4,'crop screen shows four corners');
  await p.click('#wl-crop-use');await p.waitForSelector('#wl-name',{timeout:8000});
  await p.fill('#wl-name','SIB gold');await p.click('[data-act=card-save]');await p.waitForTimeout(400);
  ok(await E("S.cards.length")===1&&await E("S.cards[0].image.indexOf('data:image/jpeg;base64,')===0"),'design saved as a card-shaped picture');
  ok(await E("S.cards[0].image.length<380000"),'picture is small enough for the database');
  /* a tilted card photo on a white background is straightened */
  const png=await p.evaluate(()=>{var c=document.createElement('canvas');c.width=800;c.height=600;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,800,600);x.fillStyle='#c00';x.beginPath();x.moveTo(120,140);x.lineTo(660,90);x.lineTo(700,430);x.lineTo(150,470);x.closePath();x.fill();x.fillStyle='#00f';x.fillRect(118,138,30,30);return c.toDataURL('image/png').split(',')[1]});
  await E("wlLib()");await p.waitForTimeout(200);await p.setInputFiles('#wl-file',{name:'tilted card.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await p.waitForSelector('#wl-crop-use');
  ok(await E("Math.round(S.wlCrop.q[0][0])===48&&Math.round(S.wlCrop.q[0][1])===36"),'picture with a background: corners start a little inside');
  await E("S.wlCrop.q=[[120,140],[660,90],[700,430],[150,470]];wlCropDraw()");
  await E("S.wlCrop.q2=S.wlCrop.q;S.wlCrop.q=[[120,140],[700,430],[660,90],[150,470]]");await p.click('#wl-crop-use');await p.waitForTimeout(200);
  ok((await p.textContent('#wl-err')).includes('cross'),'crossed corners are refused');
  await E("S.wlCrop.q=S.wlCrop.q2");await p.click('#wl-crop-use');await p.waitForSelector('#wl-name',{timeout:8000});
  const durl=await E("S.form.wlNew");const px=await p.evaluate(u=>new Promise(r=>{var im=new Image();im.onload=function(){var c=document.createElement('canvas');c.width=900;c.height=567;var x=c.getContext('2d');x.drawImage(im,0,0);var g=function(a,b){var d=x.getImageData(a,b,1,1).data;return [d[0],d[1],d[2]]};r({tl:g(10,10),tr:g(890,10),br:g(890,557),bl:g(10,557),mid:g(450,280)})};im.src=u}),durl);
  const red=c=>c[0]>170&&c[1]<70&&c[2]<70,blue=c=>c[2]>150&&c[0]<90;
  ok(blue(px.tl)&&red(px.tr)&&red(px.br)&&red(px.bl)&&red(px.mid),'tilted card comes out straight and filling the card shape '+JSON.stringify(px));
  ok((await p.inputValue('#wl-name'))==='tilted card','name comes from the file name');
  const tp=await p.evaluate(()=>{var c=document.createElement('canvas');c.width=800;c.height=600;var x=c.getContext('2d');x.fillStyle='#c00';x.fillRect(100,150,600,350);return c.toDataURL('image/png').split(',')[1]});
  await E("wlLib()");await p.waitForTimeout(200);await p.setInputFiles('#wl-file',{name:'clear.png',mimeType:'image/png',buffer:Buffer.from(tp,'base64')});await p.waitForSelector('#wl-crop-use');
  ok(await E("var q=S.wlCrop.q;Math.abs(q[0][0]-100)<4&&Math.abs(q[0][1]-150)<4&&Math.abs(q[2][0]-700)<4&&Math.abs(q[2][1]-500)<4"),'see-through background: corners start on the card itself');
  await E("closeSheet();S.wlCrop=null;wlLib()");await p.waitForTimeout(200);
  ok((await p.textContent('#sheet')).includes('Not on an account'),'library shows the design is not on an account');
  await E("openAccount(S.accounts[0].id)");await p.waitForTimeout(200);ok(await p.$('#a-card')&&await p.$('#a-l4'),'account sheet has Card design and last 4 digits');
  await p.selectOption('#a-card',await E("S.cards[0].id"));await p.fill('#a-l4','12a');await p.click('[data-act=save-acc]');await p.waitForTimeout(300);
  ok((await p.textContent('#a-err')).includes('3 or 4 numbers'),'bad last digits are refused');
  await p.fill('#a-l4','3451');await p.click('[data-act=save-acc]');await p.waitForTimeout(500);
  ok(await E("S.accounts[0].card_design===S.cards[0].id&&S.accounts[0].card_last4==='3451'"),'design and last 4 saved on the account');
  ok((await p.$$('.wl .wl-cd')).length===1&&await p.$('.wl .wl-cd.img'),'wallet shows the designed card');
  await E("wlOpen()");await p.waitForTimeout(800);ok(await p.$('#sheet .wl-bc.img .wl-bal')&&!(await p.$('#sheet .wl-row')),'opened wallet shows the balance on the card, nothing under it');
  ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#sheet .wl-bal')).fontWeight)==='800','balance uses Manrope ExtraBold');
  /* drag the balance in the design window and save it with the design */
  await E("wlCardSheet(S.cards[0].id)");await p.waitForSelector('#wl-ed .wl-bal');await p.waitForTimeout(300);
  const eb=await (await p.$('#wl-ed')).boundingBox(),lb=await (await p.$('#wl-ed .wl-bal')).boundingBox();
  await p.mouse.move(lb.x+5,lb.y+5);await p.mouse.down();await p.mouse.move(eb.x+12,eb.y+eb.height-lb.height-8,{steps:6});await p.mouse.up();
  await p.click('[data-act=wl-bc][data-v=gold]');await p.click('[data-act=wl-bs][data-v=l]');await p.click('[data-act=card-save]');await p.waitForTimeout(500);
  ok(await E("var b=S.cards[0].bal;!!b&&b.c==='gold'&&b.s==='l'&&b.x<8&&b.y>45"),'dragged spot, gold and large are saved with the design '+await E("JSON.stringify(S.cards[0].bal)"));
  await E("closeSheet();wlOpen()");await p.waitForTimeout(600);ok(await p.$('#sheet .wl-bal.c-gold.s-l'),'opened wallet uses the saved spot and style');
  /* the word Balance can be dragged on its own */
  await E("wlCardSheet(S.cards[0].id)");await p.waitForSelector('#wl-ed .wl-bal .wl-lab');await p.waitForTimeout(300);
  const ed2=await (await p.$('#wl-ed')).boundingBox(),lab=await (await p.$('#wl-ed .wl-bal .wl-lab')).boundingBox(),amt0=await (await p.$('#wl-ed .wl-amt')).boundingBox();
  await p.mouse.move(lab.x+4,lab.y+4);await p.mouse.down();await p.mouse.move(ed2.x+ed2.width*0.7,ed2.y+ed2.height*0.08,{steps:6});await p.mouse.up();await p.waitForTimeout(150);
  const amt1=await (await p.$('#wl-ed .wl-amt')).boundingBox();
  ok(await E("S.form.bal.l==='free'&&S.form.bal.lx>55&&S.form.bal.ly<20"),'dragging the word Balance moves it on its own '+await E("JSON.stringify(S.form.bal)"));
  ok(Math.abs(amt1.x-amt0.x)<3&&Math.abs(amt1.y-amt0.y)<3,'the amount stays where it was');
  await p.click('[data-act=card-save]');await p.waitForTimeout(500);await E("closeSheet();wlOpen()");await p.waitForTimeout(700);
  ok(await p.$('#sheet .wl-labf')&&!(await p.$('#sheet .wl-bal .wl-lab')),'opened wallet shows the word Balance in its own spot');
  ok(await p.evaluate(()=>{var s=document.querySelector('#sheet .wl-dh');return !s||Math.abs(s.getBoundingClientRect().width/s.getBoundingClientRect().height-829/720)<0.05}),'Dirham sign keeps its shape');
  await E("wlLib()");await p.waitForTimeout(200);ok((await p.textContent('#sheet')).includes('On '),'library shows which account has the design');
  /* Use on account from the design window */
  await E("(async function(){var n=await insertRows('accounts',[{name:'SIB',kind:'bank',currency:'AED',opening_balance:50,sort:1}]);S.accounts=S.accounts.concat(n);render()})()");await p.waitForTimeout(300);
  await E("wlCardSheet(S.cards[0].id)");await p.waitForTimeout(200);ok(await p.$('#wl-use'),'design window has Use on account');
  await p.selectOption('#wl-use',await E("S.accounts[1].id"));await p.click('[data-act=card-save]');await p.waitForTimeout(500);
  ok(await E("S.accounts[1].card_design===S.cards[0].id&&!S.accounts[0].card_design"),'Use on account moves the design to the chosen account only');
  ok((await p.$$('.wl .wl-cd.img')).length===1,'wallet shows the design on its new account');
  /* the account used most recently comes to the front */
  await E("(async function(){var r=await insertRows('card_designs',[{name:'two',image:S.cards[0].image}]);S.cards=S.cards.concat(r);var u=await updateRow('accounts',S.accounts[0].id,{card_design:r[0].id});S.accounts[0]=u;await insertRows('transactions',[{kind:'expense',account_id:S.accounts[0].id,amount:1,rate:1,date:today(),description:'x'}]).then(function(t){S.tx=S.tx.concat(t)});render()})()");await p.waitForTimeout(400);
  ok(await E("var c=document.querySelectorAll('.wl .wl-cd');c.length===2&&+c[1].style.zIndex>+c[0].style.zIndex&&wlByUse(activeAccounts()).slice(-1)[0].id===S.accounts[0].id"),'most recently used account is the front card');
  await E("(async function(){var t=await insertRows('transactions',[{kind:'expense',account_id:S.accounts[1].id,amount:1,rate:1,date:today(),description:'y'}]);S.tx=S.tx.concat(t);render()})()");await p.waitForTimeout(300);
  ok(await E("wlByUse(activeAccounts()).slice(-1)[0].id===S.accounts[1].id"),'using another account brings it to the front');
  await E("(async function(){var d=S.cards.find(function(c){return c.name==='two'});await updateRow('accounts',S.accounts[0].id,{card_design:null});S.accounts[0].card_design=null;await deleteRow('card_designs',d.id);S.cards=S.cards.filter(function(c){return c.id!==d.id});render()})()");await p.waitForTimeout(300);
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
