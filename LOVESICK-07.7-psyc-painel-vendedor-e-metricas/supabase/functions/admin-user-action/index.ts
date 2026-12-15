import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({error:"Method not allowed"}), {status:405,headers:{...corsHeaders,"Content-Type":"application/json"}});
  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authHeader = req.headers.get("Authorization") || "";
  const caller = createClient(url, anon, {global:{headers:{Authorization:authHeader}}});
  const {data:{user},error:userError}=await caller.auth.getUser();
  if(userError || !user) return new Response(JSON.stringify({error:"Unauthorized"}),{status:401,headers:{...corsHeaders,"Content-Type":"application/json"}});
  const admin = createClient(url, service, {auth:{autoRefreshToken:false,persistSession:false}});
  const {data:profile}=await admin.from("profiles").select("role").eq("id",user.id).single();
  if(profile?.role !== "admin") return new Response(JSON.stringify({error:"Admin permission required"}),{status:403,headers:{...corsHeaders,"Content-Type":"application/json"}});
  let body; try { body=await req.json(); } catch { return new Response(JSON.stringify({error:"Invalid JSON"}),{status:400,headers:{...corsHeaders,"Content-Type":"application/json"}}); }
  const {action,userId}=body||{};
  if(!["ban","unban","delete"].includes(action) || typeof userId!=="string" || userId===user.id) return new Response(JSON.stringify({error:"Invalid action or target"}),{status:400,headers:{...corsHeaders,"Content-Type":"application/json"}});
  let result;
  if(action==="ban") result=await admin.auth.admin.updateUserById(userId,{ban_duration:"876000h"});
  else if(action==="unban") result=await admin.auth.admin.updateUserById(userId,{ban_duration:"none"});
  else result=await admin.auth.admin.deleteUser(userId);
  if(result.error) return new Response(JSON.stringify({error:result.error.message}),{status:400,headers:{...corsHeaders,"Content-Type":"application/json"}});
  if(action==="ban" || action==="unban") await admin.from("marketplace_user_moderation").upsert({user_id:userId,status:action==="ban"?"banned":"active",updated_by:user.id,updated_at:new Date().toISOString()});
  if(action==="delete") await admin.from("marketplace_user_moderation").delete().eq("user_id",userId);
  await admin.from("admin_audit_log").insert({admin_id:user.id,action:action==="delete"?"user_deleted":`user_${action}`,target_type:"user",target_id:userId,details:{email:user.email||null}});
  return new Response(JSON.stringify({ok:true,action,userId}),{status:200,headers:{...corsHeaders,"Content-Type":"application/json"}});
});
