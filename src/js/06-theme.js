/* ---------- theme ---------- */
/* v91: AEKSION is always navy */
function applyTheme(){document.documentElement.setAttribute('data-theme','dark')}
var TEXTS={normal:1,large:1.12,larger:1.25};
function textNow(){try{return localStorage.getItem('fcc-text')||'normal'}catch(e){return 'normal'}}
function applyText(){var z=TEXTS[textNow()]||1;var r=document.documentElement;r.style.zoom=z===1?'':String(z);if(z===1)r.removeAttribute('data-text');else r.setAttribute('data-text',textNow())}
var themeNow=function(){try{return localStorage.getItem('fcc-theme')||'system'}catch(e){return 'system'}};

