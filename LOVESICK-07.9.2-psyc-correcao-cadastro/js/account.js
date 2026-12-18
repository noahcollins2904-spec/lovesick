import { usuarioAtual, perfilAtual, sair } from './auth.js';
const $=s=>document.querySelector(s);
const name=$('#accountName'),handle=$('#accountHandle'),message=$('#accountMessage'),logout=$('#logoutButton'),guest=$('#guestLoginLink'),edit=$('#editProfileLink'),state=$('#accountState');
async function init(){
 try{
  const user=await usuarioAtual();
  if(!user){name.textContent='Visitante';handle.textContent='Entre ou crie uma conta para acessar seus recursos pessoais.';state.textContent='MODO VISITANTE';logout.hidden=true;guest.hidden=false;edit.hidden=true;document.querySelectorAll('.auth-only').forEach(x=>x.hidden=true);return;}
  const profile=await perfilAtual();state.textContent='CONTA CONECTADA';name.textContent=profile?.display_name||user.user_metadata?.display_name||user.email||'Conta LOVESICK';handle.textContent=profile?.username?`@${profile.username}`:user.email||'Conta autenticada';logout.hidden=false;guest.hidden=true;edit.hidden=false;
  const avatar=document.querySelector('.account-avatar-large');if(profile?.avatar_url){avatar.textContent='';avatar.style.backgroundImage=`url("${String(profile.avatar_url).replace(/["\\]/g,'')}")`;avatar.style.backgroundSize='cover';avatar.style.backgroundPosition='center';}
  try{const {supabase}=await import('./supabase.js');const {data,error}=await supabase.rpc('is_admin');if(!error&&data===true)$('#adminAccountLink')?.removeAttribute('hidden');}catch{}
 }catch(e){name.textContent='Não foi possível validar a sessão';handle.textContent='Confira a conexão de autenticação e tente novamente.';state.textContent='SESSÃO INDISPONÍVEL';logout.hidden=true;guest.hidden=false;edit.hidden=true;document.querySelectorAll('.auth-only').forEach(x=>x.hidden=true);}
}
logout?.addEventListener('click',async()=>{logout.disabled=true;try{await sair();location.replace('index.html');}catch(e){message.textContent=e.message||'Não foi possível encerrar a sessão.';message.className='message error';logout.disabled=false;}});
init();
