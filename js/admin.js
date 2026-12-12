import { supabase } from "./supabaseClient.js";
import { getCurrentUserAndProfile } from "./auth.js";
import { initNavbar, escapeHTML } from "./ui.js";

const guardBox = document.getElementById("admin-guard");
const adminPanel = document.getElementById("admin-panel");
const createForm = document.getElementById("create-opp-form");
const createMessage = document.getElementById("create-message");
const adminAppsContainer = document.getElementById("admin-applications");
const adminOppsContainer = document.getElementById("admin-opportunities");

let currentUserId = null;

async function initAdmin() {
  await initNavbar();
  try {
    const { user, profile } = await getCurrentUserAndProfile();

    if (!user) {
      guardBox.innerHTML = `
        <h3>Kirish talab etiladi</h3>
        <p style="color:var(--muted);">Admin paneliga kirish uchun avval <a href="dashboard.html" style="color:var(--primary); font-weight:600;">Kabinet</a> sahifasidan tizimga kiring.</p>
      `;
      return;
    }

    if (profile?.role !== "admin") {
      guardBox.innerHTML = `
        <h3>Ruxsat cheklangan</h3>
        <p style="color:var(--muted);">Sizning hisobingizda (<strong>${escapeHTML(user.email)}</strong>) administrator huquqi mavjud emas.</p>
      `;
      return;
    }

    currentUserId = user.id;
    guardBox.style.display = "none";
    adminPanel.style.display = "flex";

    await Promise.all([loadAllApplications(), loadAllOpportunities()]);
  } catch (err) {
    console.error("Admin init xatoligi:", err);
    guardBox.innerHTML = `
      <h3>Xatolik yuz berdi</h3>
      <p style="color:#b91c1c;">${escapeHTML(err?.message || "Noma’lum xato")}</p>
    `;
  }
}

createForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  createMessage.style.color = "var(--muted)";
  createMessage.textContent = "Saqlanmoqda...";

  const payload = {
    title: document.getElementById("opp-title").value.trim(),
    category: document.getElementById("opp-category").value,
    deadline: document.getElementById("opp-deadline").value,
    benefit_info: document.getElementById("opp-benefit").value.trim(),
    short_desc: document.getElementById("opp-short").value.trim(),
    description: document.getElementById("opp-desc").value.trim(),
    requirements: document.getElementById("opp-req").value.trim(),
    created_by: currentUserId
  };

  const { error } = await supabase.from("opportunities").insert(payload);

  if (error) {
    createMessage.style.color = "#b91c1c";
    createMessage.textContent = `Xatolik: ${error.message}`;
    return;
  }

  createMessage.style.color = "#15803d";
  createMessage.textContent = "Yangi imkoniyat muvaffaqiyatli qo‘shildi!";
  createForm.reset();
  await loadAllOpportunities();
});

async function loadAllApplications() {
  adminAppsContainer.innerHTML = `<p>Yuklanmoqda...</p>`;

  const { data, error } = await supabase
    .from("applications")
    .select(`
      id,
      status,
      motivation,
      contact_info,
      created_at,
      profiles ( full_name, university, course ),
      opportunities ( title, category )
    `)
    .order("created_at", { ascending: false });

  if (error) {
    adminAppsContainer.innerHTML = `<p>Xatolik: ${escapeHTML(error.message)}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    adminAppsContainer.innerHTML = `<p style="color:var(--muted);">Hozircha kelib tushgan arizalar yo‘q.</p>`;
    return;
  }

  const statusTextMap = {
    pending: "Ko‘rib chiqilmoqda",
    approved: "Tasdiqlandi ✓",
    rejected: "Rad etildi"
  };

  adminAppsContainer.innerHTML = data
    .map((app) => {
      const student = app.profiles || {};
      const opp = app.opportunities || {};
      const isApproved = app.status === "approved";
      const isRejected = app.status === "rejected";

      const approveLabel = isApproved ? "Tasdiqlandi ✓" : "Tasdiqlash";
      const rejectLabel = isRejected ? "Rad etildi" : "Rad etish";

      return `
        <article class="card">
          <div>
            <div class="card-top">
              <span class="badge badge-${escapeHTML(opp.category || "grant")}">${escapeHTML(opp.category || "dastur")}</span>
              <span class="deadline">Holat: <strong>${statusTextMap[app.status] || escapeHTML(app.status)}</strong></span>
            </div>
            <h3 style="margin-top: 10px;">${escapeHTML(opp.title || "Noma’lum dastur")}</h3>
            <p style="margin-top: 6px;"><strong>Talaba:</strong> ${escapeHTML(student.full_name || "Noma’lum")} (${escapeHTML(student.university || "OTM ko‘rsatilmagan")}, ${student.course ? escapeHTML(student.course) + "-kurs" : ""})</p>
            <p><strong>Aloqa:</strong> ${escapeHTML(app.contact_info)}</p>
            <p style="margin-top: 6px; font-style: italic;">"${escapeHTML(app.motivation)}"</p>
          </div>
          <div class="card-footer" style="gap: 8px;">
            <button
              type="button"
              class="btn ${isApproved ? "btn-outline" : "btn-primary"}"
              data-action="approved"
              data-id="${app.id}"
              ${isApproved ? "disabled" : ""}
              style="padding: 6px 10px; font-size: 0.82rem; flex:1; ${isApproved ? "opacity:0.75; cursor:default;" : ""}"
            >${approveLabel}</button>

            <button
              type="button"
              class="btn btn-outline"
              data-action="rejected"
              data-id="${app.id}"
              ${isRejected ? "disabled" : ""}
              style="padding: 6px 10px; font-size: 0.82rem; flex:1; border-color:#fca5a5; color:#b91c1c; ${isRejected ? "opacity:0.65; cursor:default;" : ""}"
            >${rejectLabel}</button>
          </div>
        </article>
      `;
    })
    .join("");

  adminAppsContainer.querySelectorAll("button[data-action]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number(btn.dataset.id);
      const status = btn.dataset.action;

      adminAppsContainer
        .querySelectorAll(`button[data-id="${id}"]`)
        .forEach((b) => (b.disabled = true));

      const { error: updError } = await supabase
        .from("applications")
        .update({ status })
        .eq("id", id);

      if (!updError) {
        await loadAllApplications();
      } else {
        alert("Xatolik: " + updError.message);
        await loadAllApplications();
      }
    });
  });
}

async function loadAllOpportunities() {
  adminOppsContainer.innerHTML = `<p>Yuklanmoqda...</p>`;

  const { data, error } = await supabase
    .from("opportunities")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    adminOppsContainer.innerHTML = `<p>Xatolik: ${escapeHTML(error.message)}</p>`;
    return;
  }

  adminOppsContainer.innerHTML = (data || [])
    .map(
      (item) => `
      <article class="card">
        <div>
          <div class="card-top">
            <span class="badge badge-${escapeHTML(item.category)}">${escapeHTML(item.category)}</span>
            <span class="deadline">${escapeHTML(item.deadline)}</span>
          </div>
          <h3 style="margin-top: 10px;">${escapeHTML(item.title)}</h3>
          <p style="margin-top: 6px;">${escapeHTML(item.short_desc)}</p>
        </div>
        <div class="card-footer">
          <a href="detail.html?id=${item.id}" class="btn btn-outline" style="padding: 6px 12px; font-size: 0.84rem;">Ko‘rish</a>
          <button type="button" class="btn btn-outline" data-delete-id="${item.id}" style="padding: 6px 12px; font-size: 0.84rem; border-color:#fca5a5; color:#b91c1c;">O‘chirish</button>
        </div>
      </article>
    `
    )
    .join("");

  adminOppsContainer.querySelectorAll("button[data-delete-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number(btn.dataset.deleteId);
      if (!confirm("Ushbu e’lonni o‘chirishni tasdiqlaysizmi?")) return;

      const { error: delError } = await supabase
        .from("opportunities")
        .delete()
        .eq("id", id);

      if (!delError) {
        await loadAllOpportunities();
      } else {
        alert("O‘chirishda xatolik: " + delError.message);
      }
    });
  });
}

await initAdmin();