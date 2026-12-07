/* ---------- theme ---------- */
/* v94: look is Navy (default), White (Porcelain) or follow the phone. Stored under its own key so old light/dark choices don't carry over */
function lookNow(){try{var v=localStorage.getItem('aek-look');return v==='white'||v==='phone'?v:'navy'}catch(e){return 'navy'}}
function applyTheme(){var l=lookNow(),w=l==='white'||(l==='phone'&&window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches);document.documentElement.setAttribute('data-theme',w?'light':'dark');var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',w?'#F4F5F8':'#040B18')}
try{if(window.matchMedia)matchMedia('(prefers-color-scheme: light)').addEventListener('change',function(){if(lookNow()==='phone'){applyTheme()}})}catch(e){}
var TEXTS={normal:1,large:1.12,larger:1.25};
function textNow(){try{return localStorage.getItem('fcc-text')||'normal'}catch(e){return 'normal'}}
function applyText(){var z=TEXTS[textNow()]||1;var r=document.documentElement;r.style.zoom=z===1?'':String(z);if(z===1)r.removeAttribute('data-text');else r.setAttribute('data-text',textNow())}
var themeNow=function(){try{return localStorage.getItem('fcc-theme')||'system'}catch(e){return 'system'}};

