import { getCurrentUserAndProfile } from "./auth.js";

export function escapeHTML(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function isDeadlinePassed(deadlineStr) {
  if (!deadlineStr) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadline = new Date(deadlineStr + "T00:00:00");
  return deadline < today;
}

export async function initNavbar() {
  const nav = document.querySelector(".nav-links");
  if (!nav) return;

  const adminLink = nav.querySelector('a[href="admin.html"]');
  const cabinetLink = nav.querySelector('a[href="dashboard.html"]');

  const { user, profile } = await getCurrentUserAndProfile();

  if (!user) {
    if (adminLink) adminLink.style.display = "none";
    if (cabinetLink) cabinetLink.textContent = "Kirish / Kabinet";
    return;
  }

  if (adminLink) {
    adminLink.style.display = profile?.role === "admin" ? "inline-block" : "none";
  }

  if (cabinetLink) {
    const shortName = (profile?.full_name || user.email).split(" ")[0];
    cabinetLink.textContent = `Kabinet (${shortName})`;
  }
}