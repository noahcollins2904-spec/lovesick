
import { supabase } from "./supabase.js";

const INDEX_URL = "./index.html";
const LOGIN_URL = "./login.html";

function normalizeUsername(value) {
  return value.trim().replace(/^@/, "").toLowerCase();
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isPhone(value) {
  return /^\+?[0-9\s().-]{8,20}$/.test(value);
}

function normalizePhone(value) {
  return value.replace(/[^\d+]/g, "");
}

function getRedirectURL() {
  return new URL(INDEX_URL, window.location.href).href;
}

// CADASTRO COM E-MAIL
export async function cadastrar({
  username,
  displayName,
  email,
  phone = "",
  password
}) {
  username = normalizeUsername(username);
  displayName = displayName.trim();
  email = email.trim().toLowerCase();
  phone = normalizePhone(phone);

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    throw new Error(
      "O usuário deve ter de 3 a 20 caracteres, usando letras, números ou _."
    );
  }

  if (!displayName || displayName.length > 60) {
    throw new Error("Informe um nome de exibição válido.");
  }

  if (!isEmail(email)) {
    throw new Error("Informe um endereço de e-mail válido.");
  }

  if (password.length < 8) {
    throw new Error("A senha precisa ter pelo menos 8 caracteres.");
  }

  if (phone && !isPhone(phone)) {
    throw new Error("Informe um telefone válido ou deixe o campo vazio.");
  }

  // Verificação inicial de disponibilidade.
  // A restrição UNIQUE no banco continua sendo a proteção definitiva.
  const { data: existing, error: checkError } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();

  if (checkError) {
    throw new Error(
      "Não foi possível verificar o nome de usuário. Tente novamente."
    );
  }

  if (existing) {
    throw new Error("Este nome de usuário já está em uso.");
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username,
        display_name: displayName
      },
      emailRedirectTo: getRedirectURL()
    }
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      throw new Error("Este e-mail já possui uma conta.");
    }

    throw error;
  }

  return data;
}

// LOGIN COM E-MAIL, USERNAME OU TELEFONE
export async function entrar(identifier, password) {
  identifier = identifier.trim();

  if (!identifier || !password) {
    throw new Error("Informe sua identificação e senha.");
  }

  // Login tradicional por e-mail.
  if (isEmail(identifier)) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: identifier.toLowerCase(),
      password
    });

    if (error) throw error;

    return data;
  }

  // Login nativo por telefone, quando o número já estiver
  // vinculado e verificado em Supabase Auth.
  if (isPhone(identifier)) {
    const { data, error } = await supabase.auth.signInWithPassword({
      phone: normalizePhone(identifier),
      password
    });

    if (error) {
      throw new Error(
        "Não foi possível entrar com esse telefone. Verifique se ele está vinculado e confirmado na sua conta."
      );
    }

    return data;
  }

  // Login por nome de usuário:
  // requer a Edge Function login-username publicada no Supabase.
  const username = normalizeUsername(identifier);

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    throw new Error("Informe um e-mail, telefone ou @usuário válido.");
  }

  const { data, error } = await supabase.functions.invoke(
    "login-username",
    {
      body: {
        username,
        password
      }
    }
  );

  if (error) {
    throw new Error(
      "Não foi possível entrar com esse usuário. Verifique a configuração da função login-username."
    );
  }

  if (!data || !data.access_token || !data.refresh_token) {
    throw new Error("A autenticação não retornou uma sessão válida.");
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token
    });

  if (sessionError) throw sessionError;

  return sessionData;
}

// LOGIN SOCIAL
export async function loginSocial(provider) {
  if (!["google", "github"].includes(provider)) {
    throw new Error("Provedor de autenticação inválido.");
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: getRedirectURL()
    }
  });

  if (error) {
    const message = error.message.toLowerCase();

    if (
      message.includes("unsupported provider") ||
      message.includes("provider is not enabled")
    ) {
      throw new Error(
        "Este provedor ainda não está habilitado no painel do Supabase."
      );
    }

    throw error;
  }
}

// SAIR
export async function sair() {
  const { error } = await supabase.auth.signOut();

  if (error) throw error;

  location.href = LOGIN_URL;
}

// USUÁRIO ATUAL
export async function usuarioAtual() {
    const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

          if (sessionError) throw sessionError;

            if (!sessionData.session) {
                return null;
                  }

                    const { data, error } = await supabase.auth.getUser();

                      if (error) throw error;

                        return data.user;
                        }
}

// PERFIL ATUAL
export async function perfilAtual() {
  const user = await usuarioAtual();

  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error) throw error;

  return data;
}

export async function protegerPagina() {
  const user = await usuarioAtual();

  if (!user) {
    location.href = LOGIN_URL;
    return null;
  }

  return user;
}
