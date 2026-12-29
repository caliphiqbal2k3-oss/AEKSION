// Builds index.html from the parts in src/. The app is still ONE file when published.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),src=d=>{const dir=path.join(root,'src',d);return fs.readdirSync(dir).sort().map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('')};
const html=src('html'),parts=fs.readdirSync(path.join(root,'src','html')).sort().map(f=>fs.readFileSync(path.join(root,'src','html',f),'utf8'));
const out=parts[0]+src('css')+parts[1]+src('js')+parts[2];
const target=path.join(root,'index.html');
if(process.argv.includes('--check')){const cur=fs.existsSync(target)?fs.readFileSync(target,'utf8'):'';if(cur!==out){console.error('index.html is out of date. Run: node tools/build.js');process.exit(1)}console.log('index.html matches src/');}
else{fs.writeFileSync(target,out);console.log('built index.html ('+out.length+' bytes)')}
