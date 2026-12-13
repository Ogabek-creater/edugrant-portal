import { getCurrentUserAndProfile, signOutUser } from "./auth.js";

const menuGroups = [
  {
    title: "ASOSIY MENYU",
    items: [
      ["&#8962;", "Bosh sahifa", "index.html"],
      ["&#128269;", "Barcha imkoniyatlar", "opportunities.html"],
      ["&#127891;", "Stipendiyalar", "opportunities.html?category=stipendiya"],
      ["&#127942;", "Olimpiadalar", "opportunities.html?category=olimpiada"],
      ["&#128176;", "Grantlar", "opportunities.html?category=grant"]
    ]
  },
  {
    title: "TALABA KABINETI",
    items: [
      ["&#128100;", "Mening profilim", "dashboard.html"],
      ["&#9825;", "Saqlanganlar", "dashboard.html#my-bookmarks"],
      ["&#128196;", "Mening arizalarim", "dashboard.html#my-applications"]
    ]
  },
  {
    title: "QO'SHIMCHA",
    items: [
      ["&#128172;", "Aloqa va yordam", "contact.html"],
      ["&#9881;", "Admin panel", "admin.html", "admin"]
    ]
  }
];

function makeLink(item, currentPage, role) {
  const [symbol, label, href, permission] = item;

  if (permission === "admin" && role !== "admin") {
    return "";
  }

  const targetPage = href.split("?")[0].split("#")[0];
  const active = currentPage === targetPage &&
    (href.includes("?") || !location.search);

  return `
    <a class="eg-nav-link ${active ? "active" : ""}" href="${href}">
      <span class="eg-nav-icon">${symbol}</span>
      <span>${label}</span>
    </a>
  `;
}

function createSidebar() {
  const currentPage =
    location.pathname.split("/").pop() || "index.html";

  const layout = document.createElement("div");
  layout.className = "eg-layout";

  const sidebar = document.createElement("aside");
  sidebar.className = "eg-sidebar";
  sidebar.id = "eg-sidebar";

  sidebar.innerHTML = `
    <a class="eg-brand" href="index.html">
      <div class="eg-brand-icon">&#127891;</div>
      <div>
        <strong>EduGrant</strong>
        <small>Education opportunities</small>
      </div>
    </a>

    ${menuGroups.map(group => `
      <div class="eg-nav-group">
        <div class="eg-nav-title">${group.title}</div>
        ${group.items.map(item =>
          makeLink(item, currentPage, "guest")
        ).join("")}
      </div>
    `).join("")}

    <div class="eg-user-box" id="eg-user-box">
      <strong>EduGrant foydalanuvchisi</strong>
      <span>Tekshirilmoqda...</span>
    </div>

    <div class="eg-nav-group" id="eg-auth-links">
      <a class="eg-nav-link" href="dashboard.html">
        <span class="eg-nav-icon">&#10148;</span>
        <span>Shaxsiy kabinet</span>
      </a>
    </div>

    <div class="eg-nav-group" id="eg-logout-area" hidden>
      <button type="button" class="eg-nav-link eg-logout" id="eg-logout">
        <span class="eg-nav-icon">&#10148;</span>
        <span>Chiqish</span>
      </button>
    </div>
  `;

  // Admin havolasini faqat admin rolida ko'rsatish uchun
  const adminGroup = document.createElement("div");
  adminGroup.id = "eg-admin-links";
  adminGroup.className = "eg-nav-group";
  adminGroup.hidden = true;
  adminGroup.innerHTML = `
    <div class="eg-nav-title">BOSHQARUV</div>
    <a class="eg-nav-link ${currentPage === "admin.html" ? "active" : ""}"
       href="admin.html">
      <span class="eg-nav-icon">&#9881;</span>
      <span>Admin panel</span>
    </a>
  `;

  sidebar.insertBefore(adminGroup, sidebar.querySelector("#eg-user-box"));

  const main = document.createElement("div");
  main.className = "eg-main";

  // Eski sahifa elementlarini saqlab qolish
  const oldElements = Array.from(document.body.children).filter(
    element => element.tagName !== "SCRIPT"
  );

  layout.append(sidebar, main);
  document.body.prepend(layout);

  oldElements.forEach(element => {
    main.appendChild(element);
  });

  // Mobil menyu
  const toggle = document.createElement("button");
  toggle.className = "eg-menu-toggle";
  toggle.type = "button";
  toggle.textContent = "☰";
  toggle.setAttribute("aria-label", "Menyuni ochish");

  const overlay = document.createElement("div");
  overlay.className = "eg-sidebar-overlay";

  document.body.append(toggle, overlay);

  function closeMenu() {
    sidebar.classList.remove("open");
    overlay.classList.remove("show");
  }

  toggle.addEventListener("click", () => {
    sidebar.classList.toggle("open");
    overlay.classList.toggle("show");
  });

  overlay.addEventListener("click", closeMenu);

  sidebar.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
  });

  return sidebar;
}


async function initSidebar() {
  const sidebar = createSidebar();

  // Sidebar joylashuvi
  const layout = sidebar.closest(".eg-layout");
  const collapseKey = "edugrant-sidebar-collapsed";

  // Yig'ish tugmasi
  const collapseButton = document.createElement("button");
  collapseButton.type = "button";
  collapseButton.className = "eg-collapse-btn";
  collapseButton.innerHTML = `
    <span class="eg-collapse-icon">«</span>
    <span class="eg-collapse-text">Menyuni yig'ish</span>
  `;

  const brand = sidebar.querySelector(".eg-brand");

  if (brand) {
    brand.insertAdjacentElement("afterend", collapseButton);
  }

  // Sidebar holatini o'zgartirish
  function updateCollapseState(collapsed) {
    layout.classList.toggle("eg-collapsed", collapsed);

    collapseButton.querySelector(".eg-collapse-icon").textContent =
      collapsed ? "»" : "«";

    collapseButton.querySelector(".eg-collapse-text").textContent =
      collapsed ? "Menyuni ochish" : "Menyuni yig'ish";

    collapseButton.title = collapsed
      ? "Menyuni ochish"
      : "Menyuni yig'ish";

    collapseButton.setAttribute(
      "aria-expanded",
      String(!collapsed)
    );
  }

  // Avvalgi holatni tiklash
  const savedCollapse =
    localStorage.getItem(collapseKey) === "true";

  if (window.innerWidth > 850) {
    updateCollapseState(savedCollapse);
  }

  // Tugma bosilganda
  collapseButton.addEventListener("click", () => {
    const collapsed =
      !layout.classList.contains("eg-collapsed");

    updateCollapseState(collapsed);

    localStorage.setItem(
      collapseKey,
      String(collapsed)
    );
  });

  // Ekran o'lchami o'zgarganda
  window.addEventListener("resize", () => {
    if (window.innerWidth <= 850) {
      layout.classList.remove("eg-collapsed");
    } else {
      updateCollapseState(
        localStorage.getItem(collapseKey) === "true"
      );
    }
  });

  try {
    const result = await getCurrentUserAndProfile();

    const user = result?.user;
    const profile = result?.profile;

    const userBox = sidebar.querySelector("#eg-user-box");

    if (user) {
      const name = document.createElement("strong");
      name.textContent = profile?.full_name || "Talaba";

      const email = document.createElement("span");
      email.textContent = user.email || "";

      userBox.replaceChildren(name, email);

      sidebar.querySelector("#eg-auth-links").hidden = true;
      sidebar.querySelector("#eg-logout-area").hidden = false;

      if (profile?.role === "admin") {
        sidebar.querySelector("#eg-admin-links").hidden = false;
      }
    } else {
      userBox.querySelector("strong").textContent = "Mehmon";
      userBox.querySelector("span").textContent =
        "Platforma imkoniyatlarini ko'ring";
    }

  } catch (error) {
    console.error("EduGrant sidebar xatosi:", error);

    const userBox = sidebar.querySelector("#eg-user-box");
    userBox.querySelector("span").textContent =
      "Profil ma'lumotini olish imkoni bo'lmadi";
  }

  const logoutButton = sidebar.querySelector("#eg-logout");

  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;

    try {
      const { error } = await signOutUser();

      if (error) {
        throw error;
      }

      location.href = "index.html";

    } catch (error) {
      alert("Chiqishda xatolik: " + error.message);
      logoutButton.disabled = false;
    }
  });
}

initSidebar();
