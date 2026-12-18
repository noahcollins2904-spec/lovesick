import { supabase } from "./supabase.js";

const $ = (selector) => document.querySelector(selector);
const form = $("#listingForm");
const message = $("#publishMessage");
const imageInput = $("#listingImages");
const imagePreview = $("#imagePreview");
const MAX_FILES = 6;
const MAX_SIZE = 5 * 1024 * 1024;
const MIME_BY_EXT = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;

let currentUser = null;
let selectedFiles = [];
let previewUrls = [];

function setMessage(text, kind = "info") {
  message.textContent = text;
  message.className = `publish-message ${kind}`;
}
function money(value) {
  if (value === "" || value === null || value === undefined) return "Preço a combinar";
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "Preço a combinar";
}
function fileExtension(file) {
  const nameExt = String(file.name || "").split(".").pop().toLowerCase();
  if (MIME_BY_EXT[nameExt]) return nameExt === "jpeg" ? "jpg" : nameExt;
  return Object.keys(MIME_BY_EXT).find(ext => MIME_BY_EXT[ext] === file.type) || "";
}
function normalizedMime(file) {
  const ext = fileExtension(file);
  return ext ? MIME_BY_EXT[ext] : "";
}
function updatePreview() {
  const type = $("#listingType").value;
  const title = $("#listingTitle").value.trim();
  const description = $("#listingDescription").value.trim();
  const price = $("#listingPrice").value;
  $("#previewType").textContent = type.toUpperCase();
  $("#previewTitle").textContent = title || "Seu título aparecerá aqui";
  $("#previewPrice").textContent = money(price);
  $("#previewDescription").textContent = description || "A descrição do seu anúncio será exibida nesta área.";
  const city = $("#listingCity").value.trim();
  const state = $("#listingState").value.trim().toUpperCase();
  $("#previewLocation").textContent = [city, state].filter(Boolean).join(" · ") || "Localização não informada";
  $("#descriptionCount").textContent = `${description.length} / 5000`;
  $("#titleCount").textContent = `${title.length} / 140`;
  const product = type === "produto";
  $("#conditionField").hidden = !product;
  $("#actionUrlField").hidden = !["grupo", "divulgacao", "esim"].includes(type);
  $("#priceField label").textContent = type === "servico" ? "Preço / valor inicial (R$)" : "Preço (R$)";
}
function releasePreviewUrls() {
  previewUrls.forEach(url => URL.revokeObjectURL(url));
  previewUrls = [];
}
function renderFiles() {
  releasePreviewUrls();
  $("#imageSelectionStatus").textContent = selectedFiles.length
    ? `${selectedFiles.length} de ${MAX_FILES} imagens selecionadas. A primeira imagem será a capa.`
    : "Nenhuma imagem selecionada. A primeira imagem será a capa.";
  const urls = selectedFiles.map(file => {
    const url = URL.createObjectURL(file);
    previewUrls.push(url);
    return url;
  });
  imagePreview.innerHTML = selectedFiles.map((file, index) =>
    `<div class="publish-thumb"><img src="${urls[index]}" alt="Imagem ${index + 1}: ${String(file.name).replace(/[&<>"']/g, "")}"><button type="button" data-remove-image="${index}" aria-label="Remover imagem ${index + 1}">×</button></div>`
  ).join("");
  if (urls.length) $("#previewImage").innerHTML = `<img src="${urls[0]}" alt="Prévia do anúncio">`;
  else $("#previewImage").innerHTML = '<img src="assets/placeholder.svg" alt="Prévia do anúncio">';
}
imageInput.addEventListener("change", () => {
  const incoming = [...(imageInput.files || [])];
  const combined = [...selectedFiles, ...incoming];
  if (combined.length > MAX_FILES) {
    setMessage(`Você pode selecionar no máximo ${MAX_FILES} imagens. Já existem ${selectedFiles.length} selecionadas.`, "error");
    imageInput.value = "";
    return;
  }
  const invalid = combined.find(file => !normalizedMime(file) || file.size > MAX_SIZE);
  if (invalid) {
    setMessage("Arquivo inválido. Selecione JPG, PNG ou WEBP de até 5 MB cada.", "error");
    imageInput.value = "";
    return;
  }
  selectedFiles = combined;
  imageInput.value = "";
  renderFiles();
  setMessage(`${selectedFiles.length} imagem(ns) selecionada(s).`, "success");
});
imagePreview.addEventListener("click", event => {
  const button = event.target.closest("[data-remove-image]");
  if (!button) return;
  selectedFiles.splice(Number(button.dataset.removeImage), 1);
  renderFiles();
  setMessage(selectedFiles.length ? `${selectedFiles.length} imagem(ns) selecionada(s).` : "Nenhuma imagem selecionada.", "info");
});

["#listingType", "#listingTitle", "#listingDescription", "#listingPrice", "#listingCity", "#listingState"].forEach(selector => {
  const field = $(selector);
  field.addEventListener("input", updatePreview);
  field.addEventListener("change", updatePreview);
});

function getPayload(status, id, imageUrls) {
  const type = $("#listingType").value;
  const title = $("#listingTitle").value.trim();
  const description = $("#listingDescription").value.trim();
  const priceRaw = $("#listingPrice").value;
  const price = priceRaw === "" ? null : Number(priceRaw);
  if (title.length < 3) throw new Error("O título precisa ter pelo menos 3 caracteres.");
  if (status === "active" && description.length < 20) throw new Error("Para publicar, escreva uma descrição com pelo menos 20 caracteres.");
  if (price !== null && (!Number.isFinite(price) || price < 0)) throw new Error("Informe um preço válido.");
  const actionUrl = $("#listingActionUrl").value.trim();
  if (actionUrl && !/^https:\/\//i.test(actionUrl)) throw new Error("O link externo precisa começar com https://.");
  const state = $("#listingState").value.trim().toUpperCase();
  if (state && !/^[A-Z]{2}$/.test(state)) throw new Error("Informe uma UF válida com duas letras.");
  return {
    id, seller_id: currentUser.id, listing_type: type, title, description, price,
    condition: type === "produto" ? $("#listingCondition").value || null : null,
    city: $("#listingCity").value.trim() || null, state: state || null,
    action_url: actionUrl || null, image_urls: imageUrls, status, is_sponsored: false,
    published_at: status === "active" ? new Date().toISOString() : null
  };
}
async function uploadSelectedImages(listingId) {
  const urls = [];
  const paths = [];
  try {
    for (let index = 0; index < selectedFiles.length; index++) {
      const file = selectedFiles[index];
      const ext = fileExtension(file);
      const mime = normalizedMime(file);
      const path = `${currentUser.id}/${listingId}/${index + 1}-${uuid()}.${ext}`;
      const { error } = await supabase.storage.from("listing-images").upload(path, file, {
        contentType: mime, upsert: false, cacheControl: "3600"
      });
      if (error) throw error;
      paths.push(path);
      const { data } = supabase.storage.from("listing-images").getPublicUrl(path);
      if (!data?.publicUrl) throw new Error("O Storage não retornou uma URL pública para a imagem.");
      urls.push(data.publicUrl);
    }
    return { urls, paths };
  } catch (error) {
    if (paths.length) {
      const { error: cleanupError } = await supabase.storage.from("listing-images").remove(paths);
      if (cleanupError) console.error("Falha ao limpar upload parcial:", cleanupError);
    }
    throw error;
  }
}
async function submitListing(status) {
  if (!currentUser) {
    location.href = `login.html?returnTo=${encodeURIComponent("publicar.html")}`;
    return;
  }
  const listingId = uuid();
  const buttons = [$("#saveDraft"), $("#publishListing")];
  let uploadedPaths = [];
  buttons.forEach(button => button.disabled = true);
  setMessage("Preparando publicação…", "info");
  try {
    // Upload first: the listing row is only created after every selected image is stored.
    setMessage(selectedFiles.length ? "Enviando imagens para o armazenamento…" : "Salvando seu anúncio…", "info");
    const uploaded = await uploadSelectedImages(listingId);
    uploadedPaths = uploaded.paths;
    const payload = getPayload(status, listingId, uploaded.urls);
    const { error } = await supabase.from("marketplace_listings").insert(payload);
    if (error) throw error;

    setMessage(status === "draft" ? "Rascunho salvo na sua conta." : "Anúncio publicado com sucesso.", "success");
    form.reset();
    selectedFiles = [];
    renderFiles();
    updatePreview();
    if (status === "active") setTimeout(() => location.href = `publicacao.html?id=${encodeURIComponent(listingId)}`, 900);
  } catch (error) {
    console.error("Falha ao publicar anúncio:", error);
    if (uploadedPaths.length) {
      const { error: cleanupError } = await supabase.storage.from("listing-images").remove(uploadedPaths);
      if (cleanupError) console.error("Falha ao remover imagens do envio incompleto:", cleanupError);
    }
    const detail = error?.message || "erro de integração";
    setMessage(`Não foi possível concluir a publicação. Confira a migração M004, o bucket listing-images e as políticas de Storage/RLS. ${detail}`, "error");
  } finally {
    buttons.forEach(button => button.disabled = false);
  }
}
$("#saveDraft").addEventListener("click", () => submitListing("draft"));
form.addEventListener("submit", event => {
  event.preventDefault();
  submitListing("active");
});

try {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  currentUser = user;
  if (!user) setMessage("Entre na sua conta para criar e gerenciar anúncios. Os campos preenchidos permanecem nesta tela.", "info");
  else setMessage(`Conectado como ${user.email || "usuário LOVESICK"}.`, "success");
} catch (error) {
  setMessage(`Não foi possível verificar sua sessão. Confira a conexão do Supabase. ${error?.message || ""}`, "error");
}
updatePreview();
renderFiles();
window.addEventListener("beforeunload", releasePreviewUrls);
