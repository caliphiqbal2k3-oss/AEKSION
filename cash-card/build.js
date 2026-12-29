// Builds the one file that goes into the Scriptable app. Usage: node cash-card/build.js  (add --check to only compare)
const fs=require('fs'),path=require('path'),d=__dirname,R=f=>fs.readFileSync(path.join(d,f),'utf8');
const app=fs.readFileSync(path.join(d,'../index.html'),'utf8'),get=n=>{const m=app.match(new RegExp("SUPABASE_"+n+"\\s*=\\s*['\"]([^'\"]+)"));if(!m)throw new Error('no SUPABASE_'+n);return m[1]};
const h=R('page.html').trim(),lines=[];for(let i=0;i<h.length;i+=90)lines.push(JSON.stringify(h.slice(i,i+90)));
const put=(s,a,b)=>s.split(a).join(b),out=put(put(put(R('script.js'),'@@PAGE@@',lines.join(',\n')),'@@URL@@',get('URL')),'@@KEY@@',get('KEY')),t=path.join(d,'AEKSION-Cash.js');
if(process.argv.includes('--check')){if(!fs.existsSync(t)||fs.readFileSync(t,'utf8')!==out){console.error('AEKSION-Cash.js is out of date. Run: node cash-card/build.js');process.exit(1)}console.log('cash card file matches its parts')}
else{fs.writeFileSync(t,out);console.log('built AEKSION-Cash.js ('+out.length+' bytes)')}
