import { supabase } from "./supabaseClient.js";
import { escapeHTML, isDeadlinePassed, initNavbar } from "./ui.js";

await initNavbar();

function createCardHTML(item) {
  const expired = isDeadlinePassed(item.deadline);
  const deadlineBadge = expired
    ? `<span class="deadline" style="color:#b91c1c; font-weight:600;">Muddati tugagan (${escapeHTML(item.deadline)})</span>`
    : `<span class="deadline">Muddat: ${escapeHTML(item.deadline)}</span>`;

  return `
    <article class="card" style="${expired ? "opacity:0.82;" : ""}">
      <div>
        <div class="card-top">
          <span class="badge badge-${escapeHTML(item.category)}">${escapeHTML(item.category)}</span>
          ${deadlineBadge}
        </div>
        <h3 style="margin-top: 12px;">${escapeHTML(item.title)}</h3>
        <p style="margin-top: 8px;">${escapeHTML(item.short_desc)}</p>
      </div>
      <div class="card-footer">
        <strong>${escapeHTML(item.benefit_info || "Ishtirok etish")}</strong>
        <a href="detail.html?id=${item.id}" class="btn ${expired ? "btn-outline" : "btn-primary"}" style="padding: 7px 14px; font-size: 0.85rem;">Batafsil</a>
      </div>
    </article>
  `;
}

async function fetchOpportunities({ category = "all", search = "" } = {}) {
  let query = supabase
    .from("opportunities")
    .select("*")
    .order("deadline", { ascending: true });

  if (category && category !== "all") {
    query = query.eq("category", category);
  }

  if (search && search.trim()) {
    const clean = search.trim();
    query = query.or(`title.ilike.%${clean}%,short_desc.ilike.%${clean}%`);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Supabase xatoligi:", error.message);
    return { items: [], error: error.message };
  }
  return { items: data || [], error: null };
}

const featuredContainer = document.getElementById("featured-list");
if (featuredContainer) {
  featuredContainer.innerHTML = `<p>Yuklanmoqda...</p>`;
  const { items, error } = await fetchOpportunities();

  if (error) {
    featuredContainer.innerHTML = `<p>Ma’lumotlarni yuklashda xatolik yuz berdi: ${escapeHTML(error)}</p>`;
  } else {
    featuredContainer.innerHTML = items.length
      ? items.slice(0, 3).map(createCardHTML).join("")
      : `<p>Hozircha imkoniyatlar mavjud emas.</p>`;
  }
}

const catalogContainer = document.getElementById("opportunities-list");
const searchInput = document.getElementById("search-input");
const categorySelect = document.getElementById("category-select");

if (catalogContainer) {
  const params = new URLSearchParams(window.location.search);
  const initialCategory = params.get("category");
  if (initialCategory && categorySelect) {
    categorySelect.value = initialCategory;
  }

  async function renderCatalog() {
    catalogContainer.innerHTML = `<p>Yuklanmoqda...</p>`;
    const { items, error } = await fetchOpportunities({
      category: categorySelect?.value || "all",
      search: searchInput?.value || ""
    });

    if (error) {
      catalogContainer.innerHTML = `<p>Xatolik: ${escapeHTML(error)}</p>`;
      return;
    }

    catalogContainer.innerHTML = items.length
      ? items.map(createCardHTML).join("")
      : `<p style="color:var(--muted);">So‘rovingiz bo‘yicha ma’lumot topilmadi.</p>`;
  }

  let debounceTimer;
  searchInput?.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(renderCatalog, 250);
  });

  categorySelect?.addEventListener("change", renderCatalog);
  await renderCatalog();
}