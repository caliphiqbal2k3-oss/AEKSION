/* ---------- onboarding ---------- */
var SEED={expense:[['Housing',true,['Rent','Utilities','Internet & phone','Maintenance']],['Food',false,[['Groceries',true],'Restaurants','Coffee','Delivery']],['Transport',true,['Fuel','Taxi & rides','Salik & parking','Car service']],
  ['Healthcare',true,['Doctor','Pharmacy','Insurance','Gym']],['Education',false,['Tuition','Books & supplies','Courses','Exam fees']],['Family',false,['Family support','Events']],['Shopping',false,['Clothing','Electronics','Personal care','Gifts']],
  ['Entertainment',false,['Subscriptions','Outings','Travel','Hobbies']],['Charity',false,['Sadaqah','Zakat','Donations']],['Other',false,['Fees & charges','Miscellaneous']]],
  income:[['Salary',false,[]],['Bonus',false,[]],['Allowance',false,[]],['Freelance',false,[]],['Investment income',false,['Dividends','Profit on sale']],['Other income',false,[]]]};
function onboarding(){
  $('#tabbar').hidden=true;document.body.classList.remove('side');
  $('#app').innerHTML='<div class="center">'+LOGO(72)+'<h1>Welcome</h1><p class="muted">Let us set up your first account. This is a place where money sits, like your bank account or a cash wallet. You can add more later.</p>'+
   '<div class="field"><label for="o-name">Account name</label><input type="text" id="o-name" value="Main account" maxlength="60"></div>'+
   '<div class="two"><div class="field"><label for="o-cur">Currency</label><select id="o-cur" data-chg="o-cur">'+CURRENCIES.map(function(c){return '<option>'+c+'</option>'}).join('')+'</select></div>'+
   '<div class="field"><label for="o-open">Balance today</label><input type="text" id="o-open" inputmode="decimal" placeholder="0"></div></div>'+
   '<div class="field" id="o-rate-wrap" hidden><label for="o-rate">1 <span id="o-rc">PKR</span> equals how many '+esc(base())+'?</label><input type="text" id="o-rate" inputmode="decimal" placeholder="e.g. 0.013"></div>'+
   '<div class="err" id="o-err" role="alert"></div><button class="btn primary" data-act="onboard">Create account</button></div>'}
async function doOnboard(){
  var name=$('#o-name').value.trim(),cur=$('#o-cur').value,open=$('#o-open').value.trim()===''?0:num($('#o-open').value),err=$('#o-err');
  if(!name){err.textContent='Give the account a name.';return}
  if(!isFinite(open)){err.textContent='Enter the balance as a number.';return}
  var rates={};if(cur!=='AED'){var rt=num($('#o-rate').value);if(!(rt>0)){err.textContent='Enter the exchange rate.';return}rates[cur]=rt}
  var btn=document.querySelector('[data-act="onboard"]');btn.disabled=true;btn.textContent='Setting up…';
  try{
    await saveSettings({base_currency:'AED',rates:rates});
    if(!S.cats.length){
      for(var kind in SEED){var parents=SEED[kind].map(function(p,i){return {name:p[0],kind:kind,essential:p[1],sort:i}});
        var ins=await insertRows('categories',parents);var kids=[];
        SEED[kind].forEach(function(p){var par=ins.find(function(x){return x.name===p[0]});p[2].forEach(function(c,i){var nm=Array.isArray(c)?c[0]:c,es=Array.isArray(c)?c[1]:false;kids.push({name:nm,kind:kind,essential:es,sort:i,parent_id:par.id})})});
        var all=ins.concat(kids.length?await insertRows('categories',kids):[]);S.cats=S.cats.concat(all)}}
    var a=await insertRows('accounts',[{name:name,kind:cur==='AED'?'bank':'wallet',currency:cur,opening_balance:r2(open),sort:0}]);S.accounts=S.accounts.concat(a);
    render();offerPin()}
  catch(e){err.textContent=friendly(e);btn.disabled=false;btn.textContent='Create account'}}

