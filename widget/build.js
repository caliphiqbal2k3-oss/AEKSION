// Builds the one file that goes into the Scriptable app. Usage: node widget/build.js  (add --check to only compare)
const fs=require('fs'),path=require('path'),d=__dirname,R=f=>fs.readFileSync(path.join(d,f),'utf8');
const app=R('../index.html'),get=n=>{const m=app.match(new RegExp("SUPABASE_"+n+"\\s*=\\s*['\"]([^'\"]+)"));if(!m)throw new Error('no SUPABASE_'+n);return m[1]};
const lv=R('../src/js/49i-allowance-widget.js').match(/WG_LV=\{gold:(\[[^\]]+\]),silver:(\[[^\]]+\]),red:(\[[^\]]+\])/),put=(s,a,b)=>s.split(a).join(b);
let out=R('script.js');[['@@URL@@',get('URL')],['@@KEY@@',get('KEY')],['@@GOLD@@',lv[1]],['@@SILVER@@',lv[2]],['@@RED@@',lv[3]],['@@SIGN@@',R('sign.b64').trim()]].forEach(x=>{out=put(out,x[0],x[1])});
const t=path.join(d,'AEKSION-Allowance.js');
if(process.argv.includes('--check')){if(!fs.existsSync(t)||fs.readFileSync(t,'utf8')!==out){console.error('AEKSION-Allowance.js is out of date. Run: node widget/build.js');process.exit(1)}console.log('widget file matches its parts')}
else{fs.writeFileSync(t,out);console.log('built AEKSION-Allowance.js ('+out.length+' bytes)')}
