import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Configuração do projeto LOVESICK
const SUPABASE_URL = "https://nlukhmtxkojzveihxuos.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_a3wEXgJGOVicEgxAbhxiMA_6lBU8Fy_";

// Conexão com o Supabase
export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
