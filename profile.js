import { supabase } from "./supabase.js";
import { protegerPagina, perfilAtual } from "./auth.js";

const form = document.getElementById("profileForm");
const message = document.getElementById("profileMessage");

async function initialize() {
  const user = await protegerPagina();
  if (!user) return;

  const profile = await perfilAtual();

  document.getElementById("displayName").value =
    profile.display_name || "";

  document.getElementById("username").value =
    profile.username || "";

  document.getElementById("bio").value =
    profile.bio || "";

  document.getElementById("avatar").value =
    profile.avatar_url || "";

  document.getElementById("banner").value =
    profile.banner_url || "";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = form.querySelector("button");
  button.disabled = true;
  button.textContent = "Salvando...";

  try {
    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error("Sessão inválida. Entre novamente.");
    }

    const values = {
      display_name: document.getElementById("displayName").value.trim(),
      bio: document.getElementById("bio").value.trim(),
      avatar_url: document.getElementById("avatar").value.trim() || null,
      banner_url: document.getElementById("banner").value.trim() || null
    };

    for (const url of [values.avatar_url, values.banner_url]) {
      if (url && !/^https:\/\//i.test(url)) {
        throw new Error("As imagens precisam utilizar endereços HTTPS.");
      }
    }

    const { error } = await supabase
      .from("profiles")
      .update(values)
      .eq("id", user.id);

    if (error) throw error;

    message.textContent = "Perfil atualizado com sucesso!";
    message.className = "message success";

  } catch (error) {
    message.textContent = error.message;
    message.className = "message error";
  } finally {
    button.disabled = false;
    button.textContent = "Salvar alterações";
  }
});

initialize().catch(error => {
  message.textContent = error.message;
  message.className = "message error";
});
