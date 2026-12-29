// Splits index.html into the parts under src/. Used once to create src/, and by maintainers to refresh src/ after a quick edit of index.html.
// Normal direction is the other way: edit src/, then run `node tools/build.js`.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),s=fs.readFileSync(path.join(root,'index.html'),'utf8');
const slug=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'part';
const out=(rel,txt)=>{const f=path.join(root,'src',rel);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,txt)};
fs.rmSync(path.join(root,'src'),{recursive:true,force:true});
const a=s.indexOf('<style>')+7,b=s.indexOf('</style>'),sc=s.lastIndexOf('<script>')+8,se=s.lastIndexOf('</script>');
out('html/01-head.html',s.slice(0,a));
const splitAt=(txt,re)=>{const idx=[0];let m;const r=new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g');while((m=r.exec(txt)))if(m.index>0)idx.push(m.index);idx.push(txt.length);const parts=[];for(let i=0;i<idx.length-1;i++)parts.push(txt.slice(idx[i],idx[i+1]));return parts};
const css=s.slice(a,b),cparts=splitAt(css,/^\/\* (?:-{10} .* -{10}|v\d\d .*|PIN .*) \*\/$/m);
cparts.forEach((p,i)=>{const m=p.match(/^\/\* (.*?) \*\//);out('css/'+String(i).padStart(2,'0')+'-'+(i===0?'base':slug(m?m[1]:'part'))+'.css',p)});
out('html/02-body.html',s.slice(b,sc));
const js=s.slice(sc,se),jparts=splitAt(js,/^\/\* -{10} .* -{10} \*\/$/m);
jparts.forEach((p,i)=>{const m=p.match(/^\/\* -{10} (.*?) -{10} \*\//);out('js/'+String(i).padStart(2,'0')+'-'+(i===0?'start':slug(m?m[1]:'part'))+'.js',p)});
out('html/03-end.html',s.slice(se));
console.log('split into',cparts.length,'css parts and',jparts.length,'js parts');
