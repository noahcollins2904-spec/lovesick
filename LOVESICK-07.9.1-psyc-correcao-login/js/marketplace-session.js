import { supabase } from "./supabase.js";
const hero=document.querySelector("#heroAccountAction");
const manifesto=document.querySelector("#manifestoAccountAction");
try{const {data:{user},error}=await supabase.auth.getUser();if(!error&&user){if(hero){hero.href="conta.html";hero.innerHTML="Minha conta <span>↗</span>";}if(manifesto){manifesto.href="conta.html";manifesto.innerHTML="ACESSAR MINHA CONTA <span>↗</span>";}}}catch(e){console.info("Sessão LOVESICK ainda não disponível.");}
