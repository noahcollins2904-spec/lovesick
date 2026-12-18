// Login por @usuário: descobre o e-mail da conta e autentica no servidor.
// Publicar com: supabase functions deploy login-username --no-verify-jwt
// (a função é chamada antes do login, então não pode exigir JWT de usuário)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

  const username = String(body?.username ?? "").trim().replace(/^@/, "").toLowerCase();
  const password = String(body?.password ?? "");
  if (!/^[a-z0-9_]{3,20}$/.test(username) || !password || password.length > 200) {
    return json({ error: "Invalid credentials" }, 401);
  }

  const url = Deno.env.get("SUPABASE_URL")!;
  const noSession = { auth: { autoRefreshToken: false, persistSession: false } };
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, noSession);

  const { data: profile } = await admin.from("profiles").select("id").eq("username", username).maybeSingle();
  if (!profile) return json({ error: "Invalid credentials" }, 401);
  const { data: found } = await admin.auth.admin.getUserById(profile.id);
  const email = found?.user?.email;
  if (!email) return json({ error: "Invalid credentials" }, 401);

  const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, noSession);
  const { data, error } = await anon.auth.signInWithPassword({ email, password });
  if (error || !data?.session) {
    if (/not confirmed/i.test(error?.message ?? "")) return json({ error: "email_not_confirmed" }, 403);
    return json({ error: "Invalid credentials" }, 401);
  }
  return json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
});
