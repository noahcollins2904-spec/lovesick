import { supabase } from "./supabase.js";
const title=document.querySelector("#callbackTitle"), message=document.querySelector("#callbackMessage");
try {
  const url=new URL(location.href);
  const code=url.searchParams.get("code");
  if(code){const {error}=await supabase.auth.exchangeCodeForSession(code);if(error)throw error;}
  const {data,error}=await supabase.auth.getSession();
  if(error)throw error;
  if(data.session){title.textContent="E-mail confirmado.";message.textContent="Sua conta LOVESICK está pronta. Você será direcionado ao marketplace.";setTimeout(()=>location.replace("index.html"),1200);}
  else if(url.hash.includes("error")){const params=new URLSearchParams(url.hash.slice(1));throw new Error(params.get("error_description")||"O link expirou ou não é válido.");}
  else {title.textContent="Verifique seu e-mail.";message.textContent="Se você acabou de solicitar a confirmação, abra o link enviado pelo Supabase. Depois, entre na sua conta.";}
}catch(error){title.textContent="Não foi possível confirmar.";message.textContent=error.message||"O link pode ter expirado. Solicite outro e-mail de confirmação.";}
