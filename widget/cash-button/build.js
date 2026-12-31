// Builds the Cash Card button widget for the Scriptable app. Usage: node widget/cash-button/build.js
const fs=require('fs'),path=require('path'),d=__dirname,R=f=>fs.readFileSync(path.join(d,f)),src=R('script.js').toString();
[['Cash Button','card','Cash Card','scriptable:///run/AEKSION%20Cash','A tap opens the cash card (the script AEKSION Cash).']].forEach(([name,pic,label,open,what])=>{
 let o=src;[['NAME',name],['WHAT',what],['LABEL',label],['OPEN',open],['EMERALD',R(pic+'-emerald.jpg').toString('base64')],['IVORY',R(pic+'-ivory.jpg').toString('base64')]].forEach(([k,v])=>{o=o.split('@@'+k+'@@').join(v)});
 if(o.includes('@@'))throw new Error('something is missing');fs.writeFileSync(path.join(d,name+'.js'),o);console.log(name,Math.round(o.length/1024)+' KB')});
