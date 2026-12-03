/* v54: profile (name + email) so you always know which account you are in */
function profName(){try{var u=S.session&&S.session.user;var n=u&&u.user_metadata&&u.user_metadata.name;if(n)return String(n);return lsGet('fcc_name_'+(u&&u.id))||''}catch(e){return ''}}
function profEmail(){return (S.session&&S.session.user&&S.session.user.email)||''}
function profInitial(){var n=profName()||profEmail()||'?';return esc(n.trim().charAt(0).toUpperCase()||'?')}
/* profBtn and openProfile live in 21zzzzzzzz-v78-profile-photo.js */
async function saveProfile(){var v=($('#pf-name').value||'').trim().slice(0,40),err=$('#pf-err'),u=S.session&&S.session.user;if(!u)return;
  try{if(sb.auth.updateUser){var r=await sb.auth.updateUser({data:{name:v}});if(r&&r.error)throw r.error}u.user_metadata=Object.assign({},u.user_metadata||{},{name:v})}
  catch(e){lsSet('fcc_name_'+u.id,v);u.user_metadata=Object.assign({},u.user_metadata||{},{name:v})}
  closeSheet();render();toast(v?'Saved':'Name removed')}
Object.assign(ACT,{profile:function(){openProfile()},'profile-save':function(){saveProfile()}});
