const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';require('fs').mkdirSync(dir+'out',{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};const mock=fs.readFileSync(dir+'mock.js','utf8');
async function boot(b,opts){opts=opts||{};const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(/offline copy/.test(m.text()))console.log('CONSOLE',m.text())});
 await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/,r=>r.abort());
 await p.route('**/functions/v1/send-reminders',r=>r.fulfill({status:opts.fn||400,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"error":"nothing to do"}'}));
 await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});await p.goto('file://'+dir+'../index.html');
 await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');await p.click('[data-act=pin-later]');await p.waitForSelector('[data-go=settings]');return p}
const seed=(p,n)=>p.evaluate(n=>{const d=window.__db,a=d.accounts[0].id,cats=d.categories.filter(c=>c.kind==='expense'&&!c.parent_id);const now=new Date();let k=0;
 for(let i=0;i<n;i++){const dt=new Date(now.getFullYear(),now.getMonth(),now.getDate()-(i%400));const ds=dt.toLocaleDateString('en-CA');const c=cats[i%cats.length];d.transactions.push({id:'s'+(k++),user_id:'user-1',kind:'expense',account_id:a,category_id:c.id,date:ds,amount:5+(i%37),rate:1,amount_base:5+(i%37),description:'Item '+i,notes:null,deleted_at:null,is_refund:false,is_adjustment:false,created_at:new Date().toISOString()})}},n);
const rd=(p,l)=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('fcc',1);q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').get('snap');g.onsuccess=()=>r(g.result?g.result.n:-1)}})).then(v=>console.log('  snap@'+l+'='+v));
const relogin=async p=>{await p.click('[data-go=home]');await p.click('[data-go=settings]');await p.click('[data-act=signout]');await p.waitForSelector('#em');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#tabbar button');if(await p.locator('[data-act=pin-later]').count())await p.click('[data-act=pin-later]');await p.click('[data-go=home]')};
(async()=>{const b=await chromium.launch();let p=await boot(b);const txt=async s=>(await p.locator(s||'body').innerText()).replace(/ /g,' ');
await seed(p,40);await relogin(p);await p.waitForTimeout(1500);
let t=await txt();ok(/Monthly backup/.test(t),'banner shows with no backup yet');
await p.click('[data-go=settings]');t=await txt();ok(/Next backup day/.test(t),'settings shows next backup day');
// encrypted flow
await p.click('[data-act=export-json]');await p.waitForSelector('#bk-pw');
await p.fill('#bk-pw','abc');await p.fill('#bk-pw2','abc');await p.click('#bk-go');t=await txt('#sheet');ok(/at least 6/.test(t),'short password refused');
await p.fill('#bk-pw','secret123');await p.fill('#bk-pw2','secret124');await p.click('#bk-go');t=await txt('#sheet');ok(/not the same/.test(t),'mismatch refused');
await p.fill('#bk-pw2','secret123');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#bk-go')]);
const bp=dir+'out/bk_enc.json';await dl.saveAs(bp);const raw=fs.readFileSync(bp,'utf8');const o=JSON.parse(raw);
ok(o.encrypted===true&&o.data&&o.salt&&o.iv&&!/Item 1/.test(raw)&&!/transactions/.test(raw),'file is encrypted, no readable entries');
// independent decrypt in node
const nc=require('crypto');const key=nc.pbkdf2Sync('secret123',Buffer.from(o.salt,'base64'),o.iterations,32,'sha256');const ct=Buffer.from(o.data,'base64');
const dec=nc.createDecipheriv('aes-256-gcm',key,Buffer.from(o.iv,'base64'));dec.setAuthTag(ct.subarray(ct.length-16));const pt=JSON.parse(Buffer.concat([dec.update(ct.subarray(0,ct.length-16)),dec.final()]).toString());
ok(pt.transactions.length>=40&&!pt.settings.pin_hash,'decrypts independently to full data');
await p.waitForTimeout(300);t=await txt();ok(/Last backup:.*\(today\)/.test(t),'marked as backed up');
await p.click('[data-go=home]');t=await txt();ok(!/Monthly backup/.test(t),'banner gone after backup');
const lb=await p.evaluate(()=>window.__db.push_prefs&&window.__db.push_prefs[0]&&window.__db.push_prefs[0].last_backup);console.log('  server last_backup',lb);
// restore encrypted: delete some entries first
await p.evaluate(()=>{window.__db.transactions=window.__db.transactions.filter((x,i)=>i>=10)});await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(500);
await p.click('[data-go=settings]');await p.click('[data-act=restore-backup]');await p.waitForSelector('#rst-file');await p.setInputFiles('#rst-file',bp);await p.waitForSelector('#rst-pw');
await p.fill('#rst-pw','wrongpass');await p.click('#rst-dec');await p.waitForSelector('text=Wrong password');ok(true,'wrong password refused');
await p.fill('#rst-pw','secret123');await p.click('#rst-dec');await p.waitForSelector('[data-act=rst-go]');t=await txt('#sheet');ok(/missing items/.test(t),'right password unlocks restore plan: '+t.replace(/\s+/g,' ').slice(0,120));
await p.click('[data-act=rst-go]');await p.waitForSelector('text=Backup restored');ok(true,'restore ran');
// plain restore still works
await p.click('[data-act=restore-backup]');await p.waitForSelector('#rst-file');await p.setInputFiles('#rst-file',dir+'out/bk.json');await p.waitForTimeout(500);t=await txt('#sheet');ok(/Backup from/.test(t),'plain backups still readable');
await p.click('#sheet [data-act=close]');
ok(p.errs.length===0,'no page errors '+p.errs.join('|'));
// reminders screen
await p.click('[data-act=reminders]').catch(()=>{});
await p.evaluate(()=>{});
await b.close();
console.log(fails?'FAILED '+fails:'ALL PASS');process.exit(fails?1:0)})();
