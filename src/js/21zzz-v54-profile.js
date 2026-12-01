/* v54: profile (name + email) so you always know which account you are in */
function profName(){try{var u=S.session&&S.session.user;var n=u&&u.user_metadata&&u.user_metadata.name;if(n)return String(n);return lsGet('fcc_name_'+(u&&u.id))||''}catch(e){return ''}}
function profEmail(){return (S.session&&S.session.user&&S.session.user.email)||''}
function profInitial(){var n=profName()||profEmail()||'?';return esc(n.trim().charAt(0).toUpperCase()||'?')}
function profBtn(){return '<button class="icon-btn avabtn" data-act="profile" aria-label="Profile: '+esc(profName()||profEmail())+'" title="'+esc(profName()||profEmail())+'"><span>'+profInitial()+'</span></button>'}
function openProfile(){var nm=profName(),em=profEmail(),lb=lsGet(LB_KEY);
  showSheet('<h2>Profile</h2><div class="prof-top"><span class="prof-ava">'+profInitial()+'</span><div><b>'+esc(nm||'No name yet')+'</b><small>'+esc(em)+'</small></div></div>'+
   '<div class="field"><label for="pf-name">Your name</label><input id="pf-name" maxlength="40" value="'+esc(nm)+'" placeholder="For example Khalifa, or Test"></div>'+
   '<div class="list sm muted prof-info"><div class="row"><span class="r-main"><b>Email</b></span><span class="amt">'+esc(em)+'</span></div><div class="row"><span class="r-main"><b>Entries</b></span><span class="amt">'+S.tx.length+'</span></div><div class="row"><span class="r-main"><b>Last backup</b></span><span class="amt">'+(lb?esc(niceDate(lb)):'Not yet')+'</span></div><div class="row"><span class="r-main"><b>App version</b></span><span class="amt">'+esc(APP_VERSION)+'</span></div></div>'+
   '<div class="err" id="pf-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn" data-act="close">Close</button><button class="btn primary" data-act="profile-save">Save name</button></div></div>'+
   '<div class="actions"><button class="btn" data-go="settings">Settings</button><button class="btn danger" data-act="signout">Sign out</button></div>')}
async function saveProfile(){var v=($('#pf-name').value||'').trim().slice(0,40),err=$('#pf-err'),u=S.session&&S.session.user;if(!u)return;
  try{if(sb.auth.updateUser){var r=await sb.auth.updateUser({data:{name:v}});if(r&&r.error)throw r.error}u.user_metadata=Object.assign({},u.user_metadata||{},{name:v})}
  catch(e){lsSet('fcc_name_'+u.id,v);u.user_metadata=Object.assign({},u.user_metadata||{},{name:v})}
  closeSheet();render();toast(v?'Saved':'Name removed')}
Object.assign(ACT,{profile:function(){openProfile()},'profile-save':function(){saveProfile()}});
