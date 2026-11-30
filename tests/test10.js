const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};const mock=fs.readFileSync(dir+'mock.js','utf8');
const fake=`(function(){var perm='default',sub=null,calls=[];window.__calls=calls;
 var reg={pushManager:{getSubscription:function(){return Promise.resolve(sub)},subscribe:function(o){calls.push(['subscribe',o.userVisibleOnly,o.applicationServerKey.length]);sub={endpoint:'https://push.example/'+Math.random(),toJSON:function(){return {endpoint:this.endpoint,keys:{p256dh:'PK',auth:'AK'}}},unsubscribe:function(){sub=null;calls.push(['unsub']);return Promise.resolve(true)}};return Promise.resolve(sub)}}};
 Object.defineProperty(navigator,'serviceWorker',{value:{register:function(){return Promise.resolve(reg)},ready:Promise.resolve(reg),getRegistration:function(){return Promise.resolve(reg)}}});
 window.PushManager=function(){};
 window.Notification={get permission(){return perm},requestPermission:function(){perm=window.__answer||'granted';return Promise.resolve(perm)}};})();`;
async function boot(b,opts){opts=opts||{};const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());
 await p.route('**/functions/v1/send-reminders',r=>{p.fnBody=r.request().postData();p.fnAuth=r.request().headers().authorization;r.fulfill({status:opts.fn||200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(opts.fn===500?{error:'boom'}:{ok:true,sent:1})})});
 if(opts.fake!==false)await p.addInitScript({content:fake});else await p.addInitScript({content:'delete window.PushManager;'});await p.addInitScript({content:mock});await p.goto('file://'+dir+'../index.html');
 await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');await p.waitForSelector('[data-go=settings]');return p}
(async()=>{const b=await chromium.launch();
let p=await boot(b);const txt=async s=>(await p.locator(s||'body').innerText()).replace(/ /g,' ');
await p.click('[data-go=settings]');await p.click('[data-act=reminders]');await p.waitForSelector('#sheet [data-act=rm-tog]');
let t=await txt('#sheet');ok(/Reminders are\s+off/i.test(t)&&t.includes('Turn on reminders on this phone'),'shows off + turn on');
ok((await p.evaluate(()=>window.__db.push_prefs.length))===1,'prefs row created with defaults');
ok((await p.locator('#sheet [data-k=bills]').getAttribute('aria-pressed'))==='true'&&(await p.locator('#sheet [data-k=daily]').getAttribute('aria-pressed'))==='false','defaults: bills on, daily off');
await p.click('#sheet [data-k=daily]');await p.click('#sheet [data-k=bills]');
ok(await p.evaluate(()=>{const r=window.__db.push_prefs[0];return r.daily===true&&r.bills===false}),'toggles saved to database');
await p.fill('#rm-time','20:15');await p.locator('#rm-time').dispatchEvent('change');await p.waitForTimeout(100);
ok((await p.evaluate(()=>window.__db.push_prefs[0].daily_time))==='20:15','daily time saved');
await p.click('#sheet [data-act=rm-on]');await p.waitForSelector('#sheet [data-act=rm-test]');
ok(await p.evaluate(()=>window.__db.push_subscriptions.length===1&&window.__db.push_subscriptions[0].p256dh==='PK'&&window.__db.push_subscriptions[0].auth==='AK'),'subscription saved');
ok(await p.evaluate(()=>window.__calls[0][0]==='subscribe'&&window.__calls[0][1]===true&&window.__calls[0][2]===65),'subscribed with 65-byte VAPID key, userVisibleOnly');
ok(!!(await p.locator('#sheet .note.info').count()),'shows On');
await p.click('#sheet [data-act=rm-test]');await p.waitForFunction(()=>/appear/.test(document.querySelector('#sheet').innerText));
ok(p.fnBody==='{"test":true}'&&/^Bearer /.test(p.fnAuth),'test call sent with sign-in token');
await p.click('#sheet [data-act=rm-off]');await p.waitForSelector('#sheet [data-act=rm-on]');
ok(await p.evaluate(()=>window.__db.push_subscriptions.length===0),'turn off removes subscription');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
await p.close();
// function missing (404)
p=await boot(b,{fn:404});await p.click('[data-go=settings]');await p.click('[data-act=reminders]');await p.waitForSelector('#sheet [data-act=rm-on]');await p.click('#sheet [data-act=rm-on]');await p.waitForSelector('#sheet [data-act=rm-test]');await p.click('#sheet [data-act=rm-test]');
await p.waitForFunction(()=>/not set up/.test(document.querySelector('#sheet').innerText));ok(true,'404 gives plain message');await p.close();
// permission denied
p=await boot(b);await p.evaluate(()=>{window.__answer='denied'});await p.click('[data-go=settings]');await p.click('[data-act=reminders]');await p.waitForSelector('#sheet [data-act=rm-on]');await p.click('#sheet [data-act=rm-on]');
await p.waitForFunction(()=>/not allowed/.test(document.querySelector('#sheet').innerText));ok(true,'denied explained');ok(await p.evaluate(()=>window.__db.push_subscriptions.length===0),'nothing saved when denied');await p.close();
// tables missing
p=await boot(b);await p.evaluate(()=>{window.__noPush=true});await p.click('[data-go=settings]');await p.click('[data-act=reminders]');await p.waitForSelector('#sheet [data-act=rm-copy]');
t=await txt('#sheet');ok(t.includes('two new tables')&&t.includes('I did it'),'setup card when tables missing');
await p.evaluate(()=>{window.__noPush=false});await p.click('#sheet [data-act=rm-retry]');await p.waitForSelector('#sheet [data-act=rm-tog]');ok(true,'I did it -> real screen');await p.close();
// unsupported browser (no push)
p=await boot(b,{fake:false});await p.click('[data-go=settings]');await p.click('[data-act=reminders]');await p.waitForSelector('#sheet [data-act=rm-tog]');
t=await txt('#sheet');ok(/cannot show reminders|Add to Home Screen/.test(t)&&!t.includes('Turn on reminders on this phone'),'unsupported explained, no turn-on button');
await b.close();console.log(fails?'FAILED '+fails:'ALL PASS');process.exit(fails?1:0)})();
