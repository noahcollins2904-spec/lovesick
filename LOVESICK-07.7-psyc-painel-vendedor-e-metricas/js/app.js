import { supabase } from "./supabase.js";
(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const storage = {
    read(key) {
      try { return JSON.parse(localStorage.getItem(key) || "[]"); }
      catch { return []; }
    },
    write(key, value) {
      try { localStorage.setItem(key, JSON.stringify([...value])); }
      catch { /* A página continua funcional sem armazenamento local. */ }
    }
  };

  function init() {
    const grid = $("#listingGrid");
    const searchInput = $("#searchInput");
    const typeFilter = $("#typeFilter");
    const sortFilter = $("#sortFilter");
    const resultCount = $("#resultCount");
    const emptyState = $("#emptyState");
    const clearButton = $("#clearFilters");
    const favoritesButton = $("#favoritesButton");
    const header = $(".site-header");
    const menuButton = $("#mobileMenu");
    const closeMenuButton = $("#closeMobileMenu");

    // A navegação mobile precisa funcionar também na página inicial, que não possui catálogo.
    const setMobileMenu = (open) => {
      if (!header || !menuButton) return;
      header.classList.toggle("menu-open", open);
      document.body.classList.toggle("menu-locked", open);
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Menu aberto" : "Abrir menu");
    };
    menuButton?.addEventListener("click", () => {
      setMobileMenu(!header?.classList.contains("menu-open"));
    });
    closeMenuButton?.addEventListener("click", () => setMobileMenu(false));
    $("#primaryNav")?.addEventListener("click", (event) => {
      if (event.target.closest("a")) setMobileMenu(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMobileMenu(false);
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) setMobileMenu(false);
    });

    // A vitrine fica exclusivamente na aba Produtos do painel.
    if (!grid || !Array.isArray(window.PUBLICACOES)) return;

    const favorites = new Set(storage.read("lovesick-favorites"));
    let activeCategory = "todos";
    let favoritesOnly = new URLSearchParams(location.search).get("view") === "favorites";
    let feedMode = "DEMONSTRAÇÃO";
    let toastTimer;

    const money = value => new Intl.NumberFormat("pt-BR", {
      style: "currency", currency: "BRL", maximumFractionDigits: 2
    }).format(value);

    const heartIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 5.2-8.8 10.2-8.8 10.2S3.2 14 3.2 8.8A4.7 4.7 0 0 1 12 6.1a4.7 4.7 0 0 1 8.8 2.7Z"/></svg>';
    const saveIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-6-4-6 4v-17Z"/></svg>';

    function toast(message) {
      const element = $("#toast");
      if (!element) return;
      element.textContent = message;
      element.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => element.classList.remove("show"), 2300);
    }

    function actionFor(item) {
      const actions = {
        serviço: ["CONTRATAR", ""],
        grupo: ["ENTRAR", "cta-red"],
        divulgação: ["CONHECER", "cta-outline"],
        anúncio: ["CONHECER", "cta-outline"]
      };
      const action = actions[item.tipo];
      return action
        ? `<a href="publicacao.html?id=${encodeURIComponent(item.id)}" class="card-cta ${action[1]}" aria-label="${action[0]}: ${item.titulo}">${action[0]} <span aria-hidden="true">↗</span></a>`
        : "";
    }

    const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

    function card(item) {
      const isFavorite = favorites.has(item.id);
      const price = item.preco !== null && item.preco !== undefined
        ? `<p class="card-price"><small>R$</small> ${Number(item.preco).toLocaleString("pt-BR")}</p>`
        : "";
      const sponsored = item.tipo === "anúncio";
      return `<article class="listing-card" data-id="${safe(item.id)}">
        <a href="publicacao.html?id=${encodeURIComponent(item.id)}" class="card-image-link" aria-label="Ver detalhes: ${safe(item.titulo)}">
          <div class="card-image">
            <img src="${safe(item.imagem || "assets/placeholder.svg")}" alt="${safe(item.titulo)}" loading="lazy" onerror="this.onerror=null;this.src='assets/placeholder.svg'">
            <span class="card-badge">${safe(item.badge || "LOVESICK")}</span>
            <span class="card-type" ${sponsored ? 'data-sponsored="true"' : ""}>${sponsored ? "PATROCINADO" : safe(item.tipo)}</span>
          </div>
        </a>
        <div class="card-body">
          <div class="card-meta"><span>${safe(item.cidade)}</span><span>${safe(item.condicao)}</span></div>
          <h3 class="card-title" title="${safe(item.titulo)}">${safe(item.titulo)}</h3>
          <p class="card-description">${safe(item.descricao)}</p>
          ${price}
          ${actionFor(item)}
          <div class="card-footer">
            <div class="seller">
              <span class="seller-avatar" aria-hidden="true">${item.vendedor.nome.slice(0,1)}</span>
              <div>
                <div class="seller-name">${safe(item.vendedor.nome)}</div>
                <div class="seller-rating">${item.vendedor.reputacao ? `★ ${Number(item.vendedor.reputacao).toFixed(1)} · ${Number(item.vendedor.avaliacoes)||0} avaliações` : "Novo vendedor · sem avaliações"}</div>
              </div>
            </div>
            <div class="card-actions">
              <button type="button" class="card-action ${isFavorite ? "liked" : ""}" data-fav="${item.id}" aria-label="${isFavorite ? "Remover dos" : "Adicionar aos"} favoritos: ${item.titulo}" aria-pressed="${isFavorite}" title="Favoritar publicação">${heartIcon}</button>
            </div>
          </div>
        </div>
      </article>`;
    }

    function setCategoryState() {
      $$(".category-chip").forEach(button => {
        const active = button.dataset.category === activeCategory;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    }

    function getFilteredItems() {
      const query = (searchInput?.value || "").trim().toLocaleLowerCase("pt-BR");
      const type = typeFilter?.value || "todos";
      let items = [...window.PUBLICACOES];

      if (favoritesOnly) items = items.filter(item => favorites.has(item.id));
      if (activeCategory !== "todos") items = items.filter(item => item.tipo === activeCategory);
      if (type !== "todos") items = items.filter(item => item.tipo === type);
      if (query) {
        items = items.filter(item =>
          [item.titulo, item.descricao, item.cidade, item.vendedor.nome, item.tipo, item.condicao]
            .join(" ").toLocaleLowerCase("pt-BR").includes(query)
        );
      }

      if (sortFilter?.value === "likes") items.sort((a, b) => b.curtidas - a.curtidas);
      if (sortFilter?.value === "price-low") {
        items.sort((a, b) => (a.preco ?? Infinity) - (b.preco ?? Infinity));
      }
      if (sortFilter?.value === "recentes") {
        items.sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));
      }
      return items;
    }

    function render() {
      const items = getFilteredItems();
      grid.innerHTML = items.map(card).join("");
      const status = $("#feedDataStatus"); if (status) status.textContent = feedMode;
      if (resultCount) {
        resultCount.textContent = favoritesOnly
          ? `${items.length} FAVORITO${items.length === 1 ? "" : "S"}`
          : `${items.length} PUBLICAÇÃO${items.length === 1 ? "" : "ÕES"}`;
      }
      emptyState?.classList.toggle("hidden", items.length > 0);
      grid.classList.toggle("hidden", items.length === 0);
      setCategoryState();
      if (favoritesButton) favoritesButton.setAttribute("aria-pressed", String(favoritesOnly));
    }

    function clearFilters() {
      if (searchInput) searchInput.value = "";
      if (typeFilter) typeFilter.value = "todos";
      if (sortFilter) sortFilter.value = "recentes";
      activeCategory = "todos";
      favoritesOnly = false;
      render();
    }

    document.addEventListener("click", event => {
      const favoriteButton = event.target.closest("[data-fav]");
      if (favoriteButton) {
        const id = favoriteButton.dataset.fav;
        favorites.has(id) ? favorites.delete(id) : favorites.add(id);
        storage.write("lovesick-favorites", favorites);
        render();
        toast(favorites.has(id) ? "Adicionado aos favoritos." : "Removido dos favoritos.");
      }
    });

    searchInput?.addEventListener("input", () => { favoritesOnly = false; render(); });
    $("#searchForm")?.addEventListener("submit", event => {
      event.preventDefault();
      favoritesOnly = false;
      render();
      $("#explorar")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    typeFilter?.addEventListener("change", () => {
      activeCategory = "todos";
      favoritesOnly = false;
      render();
    });
    sortFilter?.addEventListener("change", render);

    $("#categoryList")?.addEventListener("click", event => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      activeCategory = button.dataset.category || "todos";
      if (typeFilter) typeFilter.value = "todos";
      favoritesOnly = false;
      render();
    });

    clearButton?.addEventListener("click", clearFilters);
    favoritesButton?.addEventListener("click", () => {
      favoritesOnly = !favoritesOnly;
      if (favoritesOnly) {
        activeCategory = "todos";
        if (typeFilter) typeFilter.value = "todos";
        if (searchInput) searchInput.value = "";
      }
      render();
      $("#explorar")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });


    async function loadLiveListings() {
      try {
        const { data, error } = await supabase.from("marketplace_listings").select("id,seller_id,listing_type,title,description,price,condition,city,state,image_urls,status,is_sponsored,published_at,created_at").eq("status", "active").order("published_at", { ascending: false });
        if (error) throw error;
        const ids = [...new Set((data || []).map(x => x.seller_id))];
        let profiles = [];
        if (ids.length) { const result = await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", ids); if (!result.error) profiles = result.data || []; }
        const byId = new Map(profiles.map(p => [p.id,p]));
        window.PUBLICACOES = (data || []).map(row => { const p=byId.get(row.seller_id)||{}; return {id:row.id,tipo:row.listing_type==="esim"?"produto":row.listing_type==="servico"?"serviço":row.listing_type==="divulgacao"?"divulgação":row.listing_type,titulo:row.title,preco:row.price,condicao:row.condition||"",cidade:[row.city,row.state].filter(Boolean).join(", "),badge:row.is_sponsored?"Patrocinado":"LOVESICK",imagem:(row.image_urls||[])[0]||"assets/placeholder.svg",descricao:row.description||"",vendedor:{nome:p.display_name||p.username||"Vendedor LOVESICK",reputacao:null,avaliacoes:0},curtidas:0,criadoEm:row.published_at||row.created_at}; });
        feedMode = "ANÚNCIOS PUBLICADOS · SUPABASE";
      } catch (error) {
        console.warn("Catálogo Supabase indisponível; usando conteúdo de demonstração identificado.", error);
        feedMode = "MODO DE DEMONSTRAÇÃO · DADOS NÃO REAIS";
      }
      render();
    }
    // O catálogo publicado é priorizado. A demonstração só aparece se a consulta falhar.
    loadLiveListings();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
