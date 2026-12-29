// The one file AEKSION loads from another website (supabase-js) and its fingerprint.
// Check it against the official package:  node tools/library.js
// Move to another version:                node tools/library.js 2.x.y   (then build, check, test)
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process'),crypto=require('crypto');
const root=path.join(__dirname,'..'),lf=path.join(__dirname,'library.json'),L=JSON.parse(fs.readFileSync(lf,'utf8')),v=process.argv[2]||L.version;
if(!/^\d+\.\d+\.\d+$/.test(v)){console.error('Give a version like 2.45.4');process.exit(1)}
const d=fs.mkdtempSync(path.join(os.tmpdir(),'lib-'));cp.execFileSync('npm',['pack',L.name+'@'+v,'--silent'],{cwd:d});
cp.execFileSync('tar',['xzf',fs.readdirSync(d).find(f=>f.endsWith('.tgz')),'package/'+L.file],{cwd:d});
const sum=crypto.createHash('sha256').update(fs.readFileSync(path.join(d,'package',L.file))).digest('base64');fs.rmSync(d,{recursive:true});
if(v===L.version){const same=sum===L.sha256;console.log(same?'fingerprint matches the official '+v:'DIFFERENT from the official file: '+sum);process.exit(same?0:1)}
for(const f of ['src/html/01-head.html','sw.js']){const p=path.join(root,f);let s=fs.readFileSync(p,'utf8');s=s.split('supabase-js@'+L.version).join('supabase-js@'+v).split('fcc-lib-'+L.version).join('fcc-lib-'+v).split(L.sha256).join(sum);fs.writeFileSync(p,s)}
fs.writeFileSync(lf,JSON.stringify(Object.assign(L,{version:v,sha256:sum}))+'\n');console.log('moved to '+v+'. Now run build, check and test (tests/t_v64.js and t_v173.js name the version too).');
