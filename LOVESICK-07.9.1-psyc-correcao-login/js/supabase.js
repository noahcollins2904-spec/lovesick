import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Configuração do projeto LOVESICK
const SUPABASE_URL = "https://nlukhmtxkojzveihxuos.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_a3wEXgJGOVicEgxAbhxiMA_6lBU8Fy_";

// Conexão com o Supabase
export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

// Visitante sem login não é erro: getUser() passa a devolver user = null
// em vez de lançar "Auth session missing!". Cada tela decide o que mostrar.
const getUserOriginal = supabase.auth.getUser.bind(supabase.auth);
supabase.auth.getUser = async (...args) => {
  const result = await getUserOriginal(...args);
  const err = result?.error;
  if (err && (err.name === "AuthSessionMissingError" || /auth session missing/i.test(err.message || ""))) {
    return { data: { user: null }, error: null };
  }
  return result;
};
