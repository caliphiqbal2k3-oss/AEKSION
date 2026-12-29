const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
async function page(b,url,pre){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.route(/cdn\.jsdelivr\.net/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});if(pre)await p.addInitScript({content:pre});await p.goto(url);return p}
(async()=>{const b=await chromium.launch();const base='file://'+dir+'../index.html';
// 1 forgot link
let p=await page(b,base);await p.waitForSelector('#fpw');ok(true,'forgot link on sign-in');
await p.fill('#em','a@b.c');await p.click('#fpw');await p.waitForSelector('#fpform');await p.screenshot({path:dir+'out/rec-1.png'});
await p.click('#fp-btn');await p.waitForTimeout(400);
ok(await p.evaluate(()=>window.__reset&&window.__reset.e==='a@b.c'&&/Finance|index|prev5/.test(window.__reset.o.redirectTo)),'reset email requested with return address');
ok(/reset link is on its way/i.test(await p.innerText('#app')),'generic confirmation shown');await p.screenshot({path:dir+'out/rec-2.png'});
// 2 set secret word in settings
p=await page(b,base);await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');await p.click('[data-go=settings]');
ok(await p.locator('[data-act=sw-open]').count()===1,'secret word card in Settings');
await p.click('[data-act=sw-open]');await p.fill('#sw-pw','good');await p.fill('#sw-1','Blue Falcon');await p.fill('#sw-2','Blue Falcon');await p.click('[data-act=sw-save]');await p.waitForTimeout(800);
const meta=await p.evaluate(()=>JSON.stringify(window.__db&&0||1));
ok(/A secret word is set/.test(await p.innerText('#app')),'secret word saved, card says so');
ok(!(await p.evaluate(()=>document.documentElement.innerHTML.includes('Blue Falcon'))),'word is not shown anywhere on screen');
// grab metadata hash to seed recovery test
const m=await p.evaluate(()=>{return null});
await p.close();
// 3 recovery link: needs a session with metadata. Build hash for word using same PBKDF2
const mkmeta=`(async()=>{const enc=new TextEncoder();const salt=btoa('0123456789abcdef');const key=await crypto.subtle.importKey('raw',enc.encode('blue falcon'),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:150000,hash:'SHA-256'},key,256);let s='';new Uint8Array(bits).forEach(x=>s+=String.fromCharCode(x));window.__setSession({rec_salt:salt,rec_hash:btoa(s)});})()`;
const pre=`window.__ready=${mkmeta};`;
// wait for session before boot: run before page scripts, boot awaits getSession -> need sync; so set after load then reload route
p=await page(b,base+'#access_token=abc&type=recovery',null);
// session not set yet -> expect expired-link message
await p.waitForTimeout(600);ok(/did not work or has expired/i.test(await p.innerText('#app')),'link without a valid session shows expired message');await p.close();
// with session: precompute meta first, then inject
const pm=await b.newPage();await pm.goto(base);const meta2=await pm.evaluate(`(async()=>{const enc=new TextEncoder();const salt=btoa('0123456789abcdef');const key=await crypto.subtle.importKey('raw',enc.encode('blue falcon'),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:150000,hash:'SHA-256'},key,256);let s='';new Uint8Array(bits).forEach(x=>s+=String.fromCharCode(x));return {rec_salt:salt,rec_hash:btoa(s)}})()`).catch(async e=>null);
await pm.close();
const pre2='window.__preMeta='+JSON.stringify(meta2)+';';
p=await page(b,base+'#access_token=abc&type=recovery',pre2);await p.waitForSelector('#rc-word');ok(true,'recovery link asks for the secret word first (not the app)');
ok(await p.locator('.hero').count()===0,'app is not shown during recovery');await p.screenshot({path:dir+'out/rec-3.png'});
await p.fill('#rc-word','wrong');await p.click('#rc-btn');await p.waitForTimeout(900);ok(/not the secret word/.test(await p.innerText('#app')),'wrong word refused');
for(let i=0;i<4;i++){await p.fill('#rc-word','nope');await p.click('#rc-btn');await p.waitForTimeout(700)}
ok(/Too many tries/.test(await p.innerText('#app')),'locked after 5 wrong tries');
await p.fill('#rc-word','blue falcon');await p.click('#rc-btn');await p.waitForTimeout(700);ok(/Too many tries/.test(await p.innerText('#app')),'right word still refused during lockout');
await p.evaluate(()=>localStorage.removeItem('fcc-rec-fail'));await p.fill('#rc-word','  Blue FALCON ');await p.click('#rc-btn');await p.waitForSelector('#rc-p1');ok(true,'right word (any case) opens new-password step');await p.screenshot({path:dir+'out/rec-4.png'});
// reload mid-recovery must not open the app
await p.goto(base);await p.waitForTimeout(800);
ok(await p.locator('.hero').count()===0,'refresh during recovery does not open the app');
await p.close();
// full completion
p=await page(b,base+'#access_token=abc&type=recovery',pre2);await p.waitForSelector('#rc-word');await p.fill('#rc-word','blue falcon');await p.click('#rc-btn');await p.waitForSelector('#rc-p1');
await p.fill('#rc-p1','short');await p.fill('#rc-p2','short');await p.click('#rc-btn');await p.waitForTimeout(300);ok(/at least 8/.test(await p.innerText('#app')),'short password refused');
await p.fill('#rc-p1','newpassword1');await p.fill('#rc-p2','different12');await p.click('#rc-btn');await p.waitForTimeout(300);ok(/do not match/.test(await p.innerText('#app')),'mismatch refused');
await p.fill('#rc-p2','newpassword1');await p.click('#rc-btn');await p.waitForSelector('#loginform');ok(/Password changed/.test(await p.innerText('#app')),'password changed, back at sign-in');
await p.fill('#em','a@b.c');await p.fill('#pw','newpassword1');await p.click('#lbtn');await p.waitForTimeout(1200);ok(await p.locator('#o-name,.hero').count()>0,'new password signs in');
await p.close();
// cancel
p=await page(b,base+'#access_token=abc&type=recovery',pre2);await p.waitForSelector('#rc-word');await p.click('#rc-cancel');await p.waitForSelector('#loginform');ok(true,'cancel returns to sign-in');
ok(await p.evaluate(()=>localStorage.getItem('fcc-recovering')===null),'recovery flag cleared after cancel');
await b.close();console.log(fails?'FAILURES '+fails:'ALL PASS')})();
