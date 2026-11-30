/* ---------- theme ---------- */
function applyTheme(){var t=null;try{t=localStorage.getItem('fcc-theme')}catch(e){}var r=document.documentElement;if(t==='light'||t==='dark')r.setAttribute('data-theme',t);else r.removeAttribute('data-theme')}
var themeNow=function(){try{return localStorage.getItem('fcc-theme')||'system'}catch(e){return 'system'}};

