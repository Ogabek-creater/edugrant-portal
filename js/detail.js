import { supabase } from "./supabaseClient.js";
import { escapeHTML, isDeadlinePassed, initNavbar } from "./ui.js";

await initNavbar();

const detailContainer = document.getElementById("detail-content");
const appSection = document.getElementById("application-section");
const appForm = document.getElementById("application-form");
const authHint = document.getElementById("auth-hint");
const formMessage = document.getElementById("form-message");
const bookmarkBtn = document.getElementById("bookmark-btn");
const submitBtn = document.getElementById("submit-btn");

const params = new URLSearchParams(window.location.search);
const opportunityId = Number(params.get("id"));

if (!opportunityId) {
  detailContainer.innerHTML = `<p>Imkoniyat ID topilmadi. <a href="opportunities.html" style="color:var(--primary); font-weight:600;">Katalogga qayting</a>.</p>`;
} else {
  await loadOpportunityDetail(opportunityId);
}

async function loadOpportunityDetail(id) {
  const { data, error } = await supabase
    .from("opportunities")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    detailContainer.innerHTML = `<p>Ma’lumot topilmadi yoki yuklashda xatolik yuz berdi.</p>`;
    return;
  }

  const expired = isDeadlinePassed(data.deadline);
  document.title = `${data.title} — EduGrant`;

  detailContainer.innerHTML = `
    <div class="card-top">
      <span class="badge badge-${escapeHTML(data.category)}">${escapeHTML(data.category)}</span>
      <span class="deadline" style="${expired ? "color:#b91c1c;font-weight:600;" : ""}">
        ${expired ? "Muddati tugagan:" : "Ariza topshirish muddati:"} <strong>${escapeHTML(data.deadline)}</strong>
      </span>
    </div>
    <h1 style="font-size: 1.65rem; line-height: 1.3;">${escapeHTML(data.title)}</h1>
    <p style="color: var(--text);"><strong>Imtiyoz / Mukofot:</strong> ${escapeHTML(data.benefit_info || "Ko‘rsatilmagan")}</p>
    <div>
      <h3 style="margin-bottom: 6px;">Dastur haqida batafsil</h3>
      <p style="color: var(--muted); white-space: pre-line;">${escapeHTML(data.description)}</p>
    </div>
    <div>
      <h3 style="margin-bottom: 6px;">Talablar va hujjatlar</h3>
      <p style="color: var(--muted); white-space: pre-line;">${escapeHTML(data.requirements || "Alohida talablar ko‘rsatilmagan.")}</p>
    </div>
  `;

  appSection.style.display = "flex";
  appSection.style.flexDirection = "column";

  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user || null;

  if (!user) {
    authHint.innerHTML = `Ariza yuborish va saqlash uchun avval <a href="dashboard.html" style="color:var(--primary); font-weight:600;">Kabinet</a> bo‘limida tizimga kiring.`;
    submitBtn.disabled = true;
    bookmarkBtn.disabled = true;
    return;
  }

  authHint.textContent = `Siz ${user.email} sifatida tizimga kirgansiz.`;
  await syncBookmarkState(user.id, id);

  bookmarkBtn.addEventListener("click", async () => {
    const isBookmarked = bookmarkBtn.dataset.bookmarked === "true";
    bookmarkBtn.disabled = true;

    if (isBookmarked) {
      const { error: delError } = await supabase
        .from("bookmarks")
        .delete()
        .eq("user_id", user.id)
        .eq("opportunity_id", id);

      if (!delError) {
        await syncBookmarkState(user.id, id);
      }
    } else {
      const { error: insError } = await supabase
        .from("bookmarks")
        .insert({ user_id: user.id, opportunity_id: id });

      if (!insError) {
        await syncBookmarkState(user.id, id);
      }
    }
    bookmarkBtn.disabled = false;
  });

  if (expired) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Muddati tugagan";
    appForm.querySelectorAll("input, textarea").forEach((el) => (el.disabled = true));
    formMessage.style.color = "#b91c1c";
    formMessage.textContent = "Ushbu imkoniyatga ariza qabul qilish muddati yakunlangan.";
    return;
  }

  await checkExistingApplication(user.id, id);

  appForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    formMessage.textContent = "";
    submitBtn.disabled = true;

    const contactInfo = document.getElementById("contact-info").value.trim();
    const motivation = document.getElementById("motivation").value.trim();

    const { error: appError } = await supabase
      .from("applications")
      .insert({
        opportunity_id: id,
        user_id: user.id,
        contact_info: contactInfo,
        motivation
      });

    if (appError) {
      if (appError.code === "23505") {
        formMessage.style.color = "#b45309";
        formMessage.textContent = "Siz ushbu imkoniyatga allaqachon ariza topshirgansiz.";
      } else {
        formMessage.style.color = "#b91c1c";
        formMessage.textContent = `Xatolik: ${appError.message}`;
      }
      submitBtn.disabled = false;
      return;
    }

    formMessage.style.color = "#15803d";
    formMessage.textContent = "Arizangiz muvaffaqiyatli yuborildi! Holatini Kabinet bo‘limida ko‘rishingiz mumkin.";
    submitBtn.textContent = "Ariza yuborilgan";
    appForm.querySelectorAll("input, textarea").forEach((el) => (el.disabled = true));
  });
}

async function syncBookmarkState(userId, opportunityId) {
  const { data } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("user_id", userId)
    .eq("opportunity_id", opportunityId)
    .maybeSingle();

  const bookmarked = Boolean(data);
  bookmarkBtn.dataset.bookmarked = String(bookmarked);
  bookmarkBtn.textContent = bookmarked ? "Saqlangan ✓" : "Saqlash";
}

async function checkExistingApplication(userId, opportunityId) {
  const { data } = await supabase
    .from("applications")
    .select("status")
    .eq("user_id", userId)
    .eq("opportunity_id", opportunityId)
    .maybeSingle();

  if (data) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Ariza yuborilgan";
    appForm.querySelectorAll("input, textarea").forEach((el) => (el.disabled = true));
    formMessage.style.color = "#1d4ed8";
    formMessage.textContent = `Siz bu dasturga ariza topshirgansiz. Joriy holat: ${data.status}.`;
  }
}