import { auth }            from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-auth.js";
import { store }           from "./store.js";
import { initQuickAdd }    from "./quickAdd.js";
import { renderDashboard } from "./pages/dashboard.js";
import { renderTransactions } from "./pages/transactions.js";
import { renderBudgets }   from "./pages/budgets.js";
import { renderGoals }     from "./pages/goals.js";
import { renderRecurring } from "./pages/recurring.js";
import { renderNetworth }  from "./pages/networth.js";
import { renderAccounts }  from "./pages/accounts.js";
import { renderSettings }  from "./pages/settings.js";
import { renderHousehold } from "./pages/household.js";
import { api }             from "./api.js";
import { showAuthScreen, showOnboardingScreen, loadSampleData, isOnboarded } from "./auth.js";
import { initAI } from "./ai.js";

const SUN_SVG  = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
const MOON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;

function setThemeIcon(theme) {
  const btn = document.getElementById("themeToggle");
  const icon = btn.querySelector("svg");
  const label = btn.querySelector("#themeLabel");
  if (theme === "dark") {
    icon.outerHTML = SUN_SVG;
    if (label) label.textContent = "Light mode";
  } else {
    icon.outerHTML = MOON_SVG;
    if (label) label.textContent = "Dark mode";
  }
}

// Apply saved theme
document.documentElement.setAttribute("data-theme", store.prefs.theme);
setThemeIcon(store.prefs.theme);

// Theme toggle button
document.getElementById("themeToggle").addEventListener("click", () => {
  const next = store.prefs.theme === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  store.setPref("theme", next);
  setThemeIcon(next);
});

// Page routing
const pages = {
  dashboard:    renderDashboard,
  transactions: renderTransactions,
  budgets:      renderBudgets,
  goals:        renderGoals,
  recurring:    renderRecurring,
  networth:     renderNetworth,
  accounts:     renderAccounts,
  household:    renderHousehold,
  settings:     renderSettings,
};

let currentPage = "dashboard";

function navigate(page) {
  if (!pages[page]) return;
  currentPage = page;

  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));

  const pageEl = document.getElementById(`page-${page}`);
  pageEl?.classList.add("active");
  document.querySelector(`[data-page="${page}"]`)?.classList.add("active");

  pages[page](pageEl);
}

// Nav clicks
document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", e => {
    e.preventDefault();
    navigate(link.dataset.page);
  });
});

// Quick add — refresh current page after save
initQuickAdd(() => navigate(currentPage));

// Overdue bills banner
async function checkOverdueBills() {
  const banner     = document.getElementById("overdueBanner");
  const bannerText = document.getElementById("overdueBannerText");
  const closeBtn   = document.getElementById("overdueBannerClose");

  try {
    const items = await api.get("/recurring/");
    const today   = new Date().toISOString().split("T")[0];
    const overdue = items.filter(r => r.isActive && r.nextDueDate && r.nextDueDate < today);

    if (overdue.length) {
      const names = overdue.slice(0, 2).map(r => r.name).join(", ");
      const extra = overdue.length > 2 ? ` and ${overdue.length - 2} more` : "";
      bannerText.textContent = `⚠️ Overdue bill${overdue.length > 1 ? "s" : ""}: ${names}${extra} — mark as paid or skip.`;
      banner.classList.remove("hidden");

      closeBtn.addEventListener("click", () => banner.classList.add("hidden"), { once: true });
    } else {
      banner.classList.add("hidden");
    }
  } catch {
    banner.classList.add("hidden");
  }
}

// Auth state — show auth screen if no user, then onboarding if first time
let _appReady = false;

onAuthStateChanged(auth, async user => {
  if (_appReady) return; // already initialised — ignore subsequent calls

  if (!user) {
    // Show auth screen; user may skip to use local mode
    await showAuthScreen();
  }

  // First-time user: show onboarding
  if (!isOnboarded()) {
    const choice = await showOnboardingScreen();
    if (choice === "sample") {
      await loadSampleData();
    }
  }

  _appReady = true;
  initAI();
  navigate("dashboard");
  checkOverdueBills();
  if (auth.currentUser) checkHouseholdStatus();
});

// Household nav visibility — show only when user has an active link
async function checkHouseholdStatus() {
  try {
    const status = await api.get("/household/status/");
    const navItem = document.getElementById("household-nav");
    if (status.status === "active" || status.status === "pending_invite") {
      navItem.classList.remove("hidden");
    } else {
      navItem.classList.add("hidden");
    }
  } catch {
    // silently ignore — household nav stays hidden
  }
}

// Service worker registration
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}
