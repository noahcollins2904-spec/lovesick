import { supabase } from "./supabase.js";
import {
  protegerPagina,
  perfilAtual,
  sair
} from "./auth.js";

const $ = (id) => document.getElementById(id);

let user = null;
let profile = null;
let postsCache = [];

const titles = {
  home: "Página inicial",
  explore: "Explorar",
  notifications: "Notificações",
  messages: "Mensagens",
  communities: "Comunidades",
  saved: "Itens salvos",
  profile: "Meu perfil",
  settings: "Configurações",
  admin: "Administração"
};

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function avatar(profile) {
  if (profile?.avatar_url) {
    return `<img class="avatar" src="${escapeHTML(profile.avatar_url)}" alt="Avatar">`;
  }

  const letter = (profile?.display_name || profile?.username || "?")
    .charAt(0).toUpperCase();

  return `<div class="avatar">${escapeHTML(letter)}</div>`;
}

function formatDate(date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(date));
}

async function loadPosts(mode = "home", search = "") {
  let query = supabase
    .from("posts")
    .select(`
      id,
      user_id,
      content,
      image_url,
      created_at,
      profiles(username, display_name, avatar_url),
      likes(user_id),
      comments(id)
    `)
    .order("created_at", { ascending: false })
    .limit(50);

  if (mode === "saved") {
    const { data: saved, error } = await supabase
      .from("saved_posts")
      .select("post_id")
      .eq("user_id", user.id);

    if (error) throw error;

    const ids = (saved || []).map(item => item.post_id);

    if (!ids.length) {
      $("savedResults").innerHTML =
        `<div class="empty-state"><strong>Nenhum item salvo</strong>Salve publicações para encontrá-las aqui.</div>`;
      return;
    }

    query = query.in("id", ids);
  }

  const { data, error } = await query;

  if (error) throw error;

  let posts = data || [];

  if (search) {
    const term = search.toLowerCase();

    posts = posts.filter(post =>
      post.content.toLowerCase().includes(term) ||
      post.profiles?.username?.toLowerCase().includes(term)
    );
  }

  postsCache = posts;

  const html = posts.map(renderPost).join("") ||
    `<div class="empty-state"><strong>Nada por aqui ainda.</strong>Seja a primeira pessoa a publicar!</div>`;

  if (mode === "saved") {
    $("savedResults").innerHTML = html;
  } else if (mode === "explore") {
    $("exploreResults").innerHTML = html;
  } else {
    $("feed").innerHTML = html;
  }
}

function renderPost(post) {
  const p = post.profiles || {};
  const liked = post.likes?.some(item => item.user_id === user.id);
  const saved = false;

  return `
    <article class="post" data-post="${post.id}">
      <header class="post-header">
        ${avatar(p)}
        <div>
          <div class="post-author">
            ${escapeHTML(p.display_name || p.username || "Usuário")}
          </div>
          <div class="post-username">
            @${escapeHTML(p.username || "usuario")}
            · ${formatDate(post.created_at)}
          </div>
        </div>
      </header>

      <div class="post-content">
        ${escapeHTML(post.content)}
      </div>

      ${post.image_url ? `
        <img class="post-image"
          src="${escapeHTML(post.image_url)}"
          alt="Imagem da publicação">
      ` : ""}

      <div class="post-buttons">
        <button class="action-btn ${liked ? "active" : ""}"
          data-action="like" data-id="${post.id}">
          ♥ ${post.likes?.length || 0}
        </button>

        <button class="action-btn"
          data-action="comment" data-id="${post.id}">
          ◯ ${post.comments?.length || 0}
        </button>

        <button class="action-btn"
          data-action="share" data-id="${post.id}">
          ↗ Republicar
        </button>

        <button class="action-btn ${saved ? "active" : ""}"
          data-action="save" data-id="${post.id}">
          ♢ Salvar
        </button>

        ${profile.role === "admin" || post.user_id === user.id ? `
          <button class="action-btn"
            data-action="delete" data-id="${post.id}">
            Excluir
          </button>
        ` : ""}
      </div>
    </article>
  `;
}

async function createPost(event) {
  event.preventDefault();

  const content = $("postContent").value.trim();
  const message = $("postMessage");

  if (!content) return;

  const button = $("postForm").querySelector("button");
  button.disabled = true;
  button.textContent = "Publicando...";

  try {
    const { error } = await supabase
      .from("posts")
      .insert({
        user_id: user.id,
        content
      });

    if (error) throw error;

    $("postContent").value = "";
    $("charCount").textContent = "0/2000";
    message.textContent = "Publicação criada!";
    message.className = "message success";

    await loadPosts();
  } catch (error) {
    message.textContent = error.message;
    message.className = "message error";
  } finally {
    button.disabled = false;
    button.textContent = "Publicar";
  }
}

async function toggleLike(postId) {
  const { data: existing, error: findError } = await supabase
    .from("likes")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (findError) throw findError;

  const result = existing
    ? await supabase.from("likes").delete()
        .eq("post_id", postId).eq("user_id", user.id)
    : await supabase.from("likes").insert({
        post_id: postId,
        user_id: user.id
      });

  if (result.error) throw result.error;

  await loadPosts();
}

async function toggleSave(postId) {
  const { data: existing, error } = await supabase
    .from("saved_posts")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw error;

  const result = existing
    ? await supabase.from("saved_posts").delete()
        .eq("post_id", postId).eq("user_id", user.id)
    : await supabase.from("saved_posts").insert({
        post_id: postId,
        user_id: user.id
      });

  if (result.error) throw result.error;

  await loadPosts("saved");
}

async function commentPost(postId) {
  const content = prompt("Escreva seu comentário:");

  if (!content?.trim()) return;

  const { error } = await supabase
    .from("comments")
    .insert({
      post_id: postId,
      user_id: user.id,
      content: content.trim()
    });

  if (error) throw error;

  alert("Comentário publicado!");
  await loadPosts();
}

async function deletePost(postId) {
  if (!confirm("Deseja excluir esta publicação?")) return;

  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("id", postId);

  if (error) throw error;

  await loadPosts();
}

async function handlePostAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;

  try {
    if (action === "like") await toggleLike(id);
    if (action === "save") await toggleSave(id);
    if (action === "comment") await commentPost(id);
    if (action === "delete") await deletePost(id);

    if (action === "share") {
      const post = postsCache.find(p => p.id === id);

      if (post) {
        const { error } = await supabase
          .from("posts")
          .insert({
            user_id: user.id,
            content: "↗ Republicação\n\n" + post.content
          });

        if (error) throw error;

        await loadPosts();
      }
    }
  } catch (error) {
    alert(error.message);
  }
}

async function loadProfile() {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error) throw error;

  $("profileContent").innerHTML = `
    ${avatar(data)}
    <h2>${escapeHTML(data.display_name || data.username)}</h2>
    <p class="section-subtitle">@${escapeHTML(data.username)}</p>
    <p style="margin-top:15px">${escapeHTML(data.bio || "Adicione uma biografia ao seu perfil.")}</p>
    <p style="margin-top:12px;font-size:12px;color:#8993a5">
      Membro desde ${formatDate(data.created_at)}
    </p>
  `;
}

async function loadNotifications() {
  const { data, error } = await supabase
    .from("notifications")
    .select("*, profiles:actor_id(username, display_name)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;

  $("notificationResults").innerHTML = data.length
    ? data.map(n => `
        <div class="post">
          <strong>${escapeHTML(n.profiles?.display_name || n.profiles?.username || "Usuário")}</strong>
          <p>${escapeHTML(n.type)}</p>
          <small>${formatDate(n.created_at)}</small>
        </div>
      `).join("")
    : `<div class="empty-state">Nenhuma notificação ainda.</div>`;
}

async function loadCommunities() {
  const { data, error } = await supabase
    .from("communities")
    .select("*")
    .eq("is_private", false)
    .order("created_at", { ascending: false });

  if (error) throw error;

  $("communityResults").innerHTML = data.length
    ? data.map(c => `
      <div class="post">
        <strong>${escapeHTML(c.name)}</strong>
        <p>${escapeHTML(c.description)}</p>
        <button class="small-btn" data-join="${c.id}">
          Participar
        </button>
      </div>
    `).join("")
    : `<div class="empty-state">Nenhuma comunidade criada ainda.</div>`;
}

async function loadAdmin() {
  if (profile.role !== "admin") {
    throw new Error("Acesso administrativo não autorizado.");
  }

  const { count: users } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true });

  const { count: posts } = await supabase
    .from("posts")
    .select("*", { count: "exact", head: true });

  $("adminContent").innerHTML = `
    <div class="widget">
      <h3>Visão geral</h3>
      <p>Usuários cadastrados: <strong>${users ?? 0}</strong></p>
      <p>Publicações: <strong>${posts ?? 0}</strong></p>
      <p>Seu nível: <strong>ADMINISTRADOR</strong></p>
    </div>
  `;
}

async function joinCommunity(id) {
  const { error } = await supabase
    .from("community_members")
    .insert({
      community_id: id,
      user_id: user.id
    });

  if (error && error.code !== "23505") throw error;

  alert("Você agora participa da comunidade!");
}

async function openView(name) {
  document.querySelectorAll(".view").forEach(v => v.hidden = true);

  const section = $(name + "View");

  if (!section) return;

  section.hidden = false;
  $("pageTitle").textContent = titles[name] || "LOVESICK";

  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.view === name);
  });

  if (name === "home") await loadPosts();
  if (name === "explore") await loadPosts("explore");
  if (name === "saved") await loadPosts("saved");
  if (name === "profile") await loadProfile();
  if (name === "notifications") await loadNotifications();
  if (name === "communities") await loadCommunities();
  if (name === "admin") await loadAdmin();
}

async function initialize() {
  user = await protegerPagina();
  if (!user) return;

  profile = await perfilAtual();

  if (!profile) {
    throw new Error("Seu perfil não foi encontrado.");
  }

  $("currentUsername").textContent = "@" + profile.username;
  $("myAvatar").textContent =
    (profile.display_name || profile.username).charAt(0).toUpperCase();

  if (profile.role === "admin") {
    $("adminLink").hidden = false;
  }

  $("postForm").addEventListener("submit", createPost);

  $("postContent").addEventListener("input", event => {
    $("charCount").textContent =
      event.target.value.length + "/2000";
  });

  $("feed").addEventListener("click", handlePostAction);
  $("exploreResults").addEventListener("click", handlePostAction);
  $("savedResults").addEventListener("click", handlePostAction);

  $("communityResults").addEventListener("click", async event => {
    const button = event.target.closest("[data-join]");
    if (!button) return;

    try {
      await joinCommunity(button.dataset.join);
    } catch (error) {
      alert(error.message);
    }
  });

  $("searchInput").addEventListener("input", async event => {
    try {
      await loadPosts("explore", event.target.value);
    } catch (error) {
      console.error(error);
    }
  });

  document.querySelectorAll("[data-view]").forEach(link => {
    link.addEventListener("click", async event => {
      event.preventDefault();

      try {
        await openView(link.dataset.view);
      } catch (error) {
        alert(error.message);
      }
    });
  });

  $("logoutButton").addEventListener("click", async () => {
    try {
      await sair();
    } catch (error) {
      alert(error.message);
    }
  });

  await openView("home");
}

initialize().catch(error => {
  console.error(error);
  alert("Erro ao iniciar LOVESICK: " + error.message);
});
