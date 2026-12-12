import { supabase } from "./supabaseClient.js";
import {
  getCurrentUserAndProfile,
  signInWithEmail,
  signUpWithEmail,
  signOutUser
} from "./auth.js";
import { initNavbar, escapeHTML } from "./ui.js";

const authSection = document.getElementById("auth-section");
const cabinetSection = document.getElementById("cabinet-section");

const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const authMessage = document.getElementById("auth-message");

const userGreeting = document.getElementById("user-greeting");
const userMeta = document.getElementById("user-meta");
const logoutBtn = document.getElementById("logout-btn");
const profileForm = document.getElementById("profile-form");
const profileMessage = document.getElementById("profile-message");

const applicationsContainer = document.getElementById("my-applications");
const bookmarksContainer = document.getElementById("my-bookmarks");

tabLogin?.addEventListener("click", () => {
  tabLogin.className = "btn btn-primary";
  tabRegister.className = "btn btn-outline";
  loginForm.style.display = "flex";
  registerForm.style.display = "none";
  authMessage.textContent = "";
});

tabRegister?.addEventListener("click", () => {
  tabRegister.className = "btn btn-primary";
  tabLogin.className = "btn btn-outline";
  registerForm.style.display = "flex";
  loginForm.style.display = "none";
  authMessage.textContent = "";
});

loginForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  authMessage.textContent = "Tekshirilmoqda...";
  authMessage.style.color = "var(--muted)";

  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  const { error } = await signInWithEmail(email, password);
  if (error) {
    authMessage.style.color = "#b91c1c";
    authMessage.textContent = `Kirishda xatolik: ${error.message}`;
    return;
  }

  await initDashboard();
});

registerForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  authMessage.textContent = "Ro‘yxatdan o‘tkazilmoqda...";
  authMessage.style.color = "var(--muted)";

  const fullName = document.getElementById("reg-name").value.trim();
  const email = document.getElementById("reg-email").value.trim();
  const password = document.getElementById("reg-password").value;

  const { data, error } = await signUpWithEmail({ fullName, email, password });
  if (error) {
    authMessage.style.color = "#b91c1c";
    authMessage.textContent = `Xatolik: ${error.message}`;
    return;
  }

  if (!data.session) {
    authMessage.style.color = "#1d4ed8";
    authMessage.textContent = "Ro‘yxatdan o‘tdingiz! Emailingizni tasdiqlang yoki tizimga kiring.";
    return;
  }

  await initDashboard();
});

logoutBtn?.addEventListener("click", async () => {
  await signOutUser();
  await initDashboard();
});

profileForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const { user } = await getCurrentUserAndProfile();
  if (!user) return;

  const full_name = document.getElementById("prof-name").value.trim();
  const university = document.getElementById("prof-university").value.trim();
  const courseVal = document.getElementById("prof-course").value;
  const course = courseVal ? Number(courseVal) : null;

  const { error } = await supabase
    .from("profiles")
    .update({ full_name, university, course })
    .eq("id", user.id);

  if (error) {
    profileMessage.style.color = "#b91c1c";
    profileMessage.textContent = `Xatolik: ${error.message}`;
    return;
  }

  profileMessage.style.color = "#15803d";
  profileMessage.textContent = "Profil ma’lumotlari saqlandi!";
  userGreeting.textContent = `Xush kelibsiz, ${full_name}!`;
  await initNavbar();
});

function formatStatusBadge(status) {
  const map = {
    pending: { label: "Ko‘rib chiqilmoqda", bg: "#fef3c7", color: "#92400e" },
    approved: { label: "Tasdiqlandi ✓", bg: "#dcfce7", color: "#166534" },
    rejected: { label: "Rad etildi", bg: "#fee2e2", color: "#991b1b" }
  };
  const item = map[status] || map.pending;
  return `<span class="badge" style="background:${item.bg}; color:${item.color};">${item.label}</span>`;
}

async function loadMyApplications(userId) {
  applicationsContainer.innerHTML = `<p>Yuklanmoqda...</p>`;

  const { data, error } = await supabase
    .from("applications")
    .select(`
      id,
      status,
      created_at,
      contact_info,
      opportunities ( id, title, category, deadline )
    `)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    applicationsContainer.innerHTML = `<p>Xatolik: ${escapeHTML(error.message)}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    applicationsContainer.innerHTML = `<p style="color:var(--muted);">Siz hali birorta dasturga ariza topshirmagansiz.</p>`;
    return;
  }

  applicationsContainer.innerHTML = data
    .map((app) => {
      const opp = app.opportunities;
      if (!opp) return "";
      return `
        <article class="card">
          <div>
            <div class="card-top">
              <span class="badge badge-${escapeHTML(opp.category)}">${escapeHTML(opp.category)}</span>
              ${formatStatusBadge(app.status)}
            </div>
            <h3 style="margin-top: 12px;">${escapeHTML(opp.title)}</h3>
            <p style="margin-top: 6px;">Muddat: ${escapeHTML(opp.deadline)}</p>
            <p>Aloqa: ${escapeHTML(app.contact_info)}</p>
          </div>
          <div class="card-footer">
            <span class="deadline">${new Date(app.created_at).toLocaleDateString("uz-UZ")}</span>
            <a href="detail.html?id=${opp.id}" class="btn btn-outline" style="padding: 6px 12px; font-size: 0.85rem;">Ko‘rish</a>
          </div>
        </article>
      `;
    })
    .join("");
}

async function loadMyBookmarks(userId) {
  bookmarksContainer.innerHTML = `<p>Yuklanmoqda...</p>`;

  const { data, error } = await supabase
    .from("bookmarks")
    .select(`
      id,
      opportunities ( id, title, category, short_desc, deadline, benefit_info )
    `)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    bookmarksContainer.innerHTML = `<p>Xatolik: ${escapeHTML(error.message)}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    bookmarksContainer.innerHTML = `<p style="color:var(--muted);">Saqlangan imkoniyatlar hozircha yo‘q.</p>`;
    return;
  }

  bookmarksContainer.innerHTML = data
    .map((bm) => {
      const opp = bm.opportunities;
      if (!opp) return "";
      return `
        <article class="card">
          <div>
            <div class="card-top">
              <span class="badge badge-${escapeHTML(opp.category)}">${escapeHTML(opp.category)}</span>
              <span class="deadline">Muddat: ${escapeHTML(opp.deadline)}</span>
            </div>
            <h3 style="margin-top: 12px;">${escapeHTML(opp.title)}</h3>
            <p style="margin-top: 8px;">${escapeHTML(opp.short_desc)}</p>
          </div>
          <div class="card-footer">
            <strong>${escapeHTML(opp.benefit_info || "Batafsil")}</strong>
            <a href="detail.html?id=${opp.id}" class="btn btn-primary" style="padding: 6px 12px; font-size: 0.85rem;">Ochish</a>
          </div>
        </article>
      `;
    })
    .join("");
}

async function initDashboard() {
  await initNavbar();
  const { user, profile } = await getCurrentUserAndProfile();

  if (!user) {
    authSection.style.display = "block";
    cabinetSection.style.display = "none";
    return;
  }

  authSection.style.display = "none";
  cabinetSection.style.display = "flex";

  const displayName = profile?.full_name || user.email;
  userGreeting.textContent = `Xush kelibsiz, ${displayName}!`;
  userMeta.textContent = `Email: ${user.email} | Rol: ${profile?.role || "student"}`;

  document.getElementById("prof-name").value = profile?.full_name || "";
  document.getElementById("prof-university").value = profile?.university || "";
  document.getElementById("prof-course").value = profile?.course || "";

  await Promise.all([loadMyApplications(user.id), loadMyBookmarks(user.id)]);
}

await initDashboard();