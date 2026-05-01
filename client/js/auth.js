import { auth } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
} from "https://www.gstatic.com/firebasejs/12.12.0/firebase-auth.js";
import { api } from "./api.js";

const ONBOARDED_KEY = "pw_onboarded";

export function isOnboarded() {
  return localStorage.getItem(ONBOARDED_KEY) === "true";
}
function markOnboarded() {
  localStorage.setItem(ONBOARDED_KEY, "true");
}

export function showAuthScreen() {
  return new Promise(resolve => {
    const container = document.getElementById("page-auth");
    container.innerHTML = `
      <div class="auth-screen">
        <div class="auth-split">

          <div class="auth-brand" aria-hidden="true">
            <div class="auth-brand__inner">
              <div class="auth-brand__logo">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
              </div>
              <h1 class="auth-brand__name">PennyWise</h1>
              <p class="auth-brand__tagline">Smart money management<br>for everyday Ghanaians.</p>
              <ul class="auth-brand__features">
                <li><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Track income &amp; expenses in &#x20B5;</li>
                <li><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Set budgets &amp; savings goals</li>
                <li><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Monitor your net worth</li>
              </ul>
            </div>
          </div>

          <div class="auth-panel">
            <div class="auth-card">

              <div class="auth-mobile-logo">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                <span>PennyWise</span>
              </div>

              <div class="auth-tabs" role="tablist">
                <button class="auth-tab active" data-tab="login" role="tab" aria-selected="true">Sign in</button>
                <button class="auth-tab" data-tab="signup" role="tab" aria-selected="false">Create account</button>
              </div>

              <div class="auth-error" id="authError" role="alert"></div>

              <form class="auth-form" id="loginForm" novalidate>
                <div class="auth-field">
                  <label for="loginEmail">Email address</label>
                  <div class="auth-input-wrap">
                    <svg class="auth-input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                    <input type="email" id="loginEmail" autocomplete="email" placeholder="you@example.com" required />
                  </div>
                </div>
                <div class="auth-field">
                  <label for="loginPassword">Password</label>
                  <div class="auth-input-wrap">
                    <svg class="auth-input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    <input type="password" id="loginPassword" autocomplete="current-password" placeholder="Enter your password" required />
                    <button type="button" class="auth-pw-toggle" aria-label="Show password" data-target="loginPassword">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                  </div>
                </div>
                <button type="submit" class="auth-submit" id="loginBtn" data-label="Sign in">
                  <span class="auth-submit__text">Sign in</span>
                  <svg class="auth-submit__arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </button>
              </form>

              <form class="auth-form hidden" id="signupForm" novalidate>
                <div class="auth-field">
                  <label for="signupEmail">Email address</label>
                  <div class="auth-input-wrap">
                    <svg class="auth-input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                    <input type="email" id="signupEmail" autocomplete="email" placeholder="you@example.com" required />
                  </div>
                </div>
                <div class="auth-field">
                  <label for="signupPassword">Password</label>
                  <div class="auth-input-wrap">
                    <svg class="auth-input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    <input type="password" id="signupPassword" autocomplete="new-password" placeholder="Min. 6 characters" required />
                    <button type="button" class="auth-pw-toggle" aria-label="Show password" data-target="signupPassword">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                  </div>
                </div>
                <button type="submit" class="auth-submit" id="signupBtn" data-label="Create account">
                  <span class="auth-submit__text">Create account</span>
                  <svg class="auth-submit__arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </button>
              </form>

              <div class="auth-divider"><span>or</span></div>
              <button type="button" class="auth-guest" id="skipAuth">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 1 0-16 0"/></svg>
                Continue as guest
              </button>

            </div>
          </div>
        </div>
      </div>
    `;

    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    container.classList.add("active");

    const authError  = container.querySelector("#authError");
    const loginForm  = container.querySelector("#loginForm");
    const signupForm = container.querySelector("#signupForm");
    const tabs       = container.querySelectorAll(".auth-tab");

    const showError  = msg => { authError.textContent = msg; authError.classList.add("visible"); };
    const clearError = ()  => { authError.textContent = ""; authError.classList.remove("visible"); };

    function setLoading(btn, on) {
      btn.disabled = on;
      const txt = btn.querySelector(".auth-submit__text");
      if (txt) txt.textContent = on ? "Please wait\u2026" : btn.dataset.label;
    }

    container.querySelectorAll(".auth-pw-toggle").forEach(toggle => {
      toggle.addEventListener("click", () => {
        const input = container.querySelector("#" + toggle.dataset.target);
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
        toggle.innerHTML = show
          ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
          : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>`;
      });
    });

    tabs.forEach(tab => {
      tab.addEventListener("click", () => {
        tabs.forEach(t => { t.classList.remove("active"); t.setAttribute("aria-selected", "false"); });
        tab.classList.add("active"); tab.setAttribute("aria-selected", "true"); clearError();
        if (tab.dataset.tab === "login") { loginForm.classList.remove("hidden"); signupForm.classList.add("hidden"); }
        else { signupForm.classList.remove("hidden"); loginForm.classList.add("hidden"); }
      });
    });

    loginForm.addEventListener("submit", async e => {
      e.preventDefault(); clearError();
      const btn = loginForm.querySelector("#loginBtn"); setLoading(btn, true);
      try {
        await signInWithEmailAndPassword(auth, loginForm.querySelector("#loginEmail").value.trim(), loginForm.querySelector("#loginPassword").value);
        container.classList.remove("active"); resolve();
      } catch (err) { showError(friendlyError(err.code)); setLoading(btn, false); }
    });

    signupForm.addEventListener("submit", async e => {
      e.preventDefault(); clearError();
      const btn = signupForm.querySelector("#signupBtn"); setLoading(btn, true);
      try {
        await createUserWithEmailAndPassword(auth, signupForm.querySelector("#signupEmail").value.trim(), signupForm.querySelector("#signupPassword").value);
        container.classList.remove("active"); resolve();
      } catch (err) { showError(friendlyError(err.code)); setLoading(btn, false); }
    });

    container.querySelector("#skipAuth").addEventListener("click", async () => {
      clearError();
      try { await signInAnonymously(auth); } catch {}
      container.classList.remove("active"); resolve();
    });
  });
}

export function showOnboardingScreen() {
  return new Promise(resolve => {
    const overlay = document.createElement("div");
    overlay.className = "onboard-screen";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "onboardTitle");
    overlay.innerHTML = `
      <div class="onboard-card">
        <div class="onboard-card__icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
        </div>
        <h1 class="onboard-card__title" id="onboardTitle">Welcome to PennyWise</h1>
        <p class="onboard-card__sub">How would you like to get started?</p>
        <div class="onboard-choices">
          <button class="onboard-choice" data-choice="sample">
            <div class="onboard-choice__icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            </div>
            <div>
              <div class="onboard-choice__title">Load sample data</div>
              <div class="onboard-choice__desc">Explore with pre-filled transactions, budgets &amp; goals.</div>
            </div>
          </button>
          <button class="onboard-choice" data-choice="fresh">
            <div class="onboard-choice__icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            </div>
            <div>
              <div class="onboard-choice__title">Start fresh</div>
              <div class="onboard-choice__desc">Begin with a clean slate and add your own data.</div>
            </div>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelectorAll(".onboard-choice").forEach(btn => {
      btn.addEventListener("click", () => { markOnboarded(); overlay.remove(); resolve(btn.dataset.choice); });
    });
  });
}

export async function loadSampleData() {
  try { await api.post("/sample-data/load/", {}); } catch {
    const today = new Date().toISOString().split("T")[0];
    localStorage.setItem("pw_sample_txns", JSON.stringify([
      { id: 1, amount: "3200.00", type: "income",  category: "Salary",        description: "Monthly salary", date: today },
      { id: 2, amount: "85.00",   type: "expense", category: "Groceries",     description: "Weekly shop",    date: today },
      { id: 3, amount: "12.99",   type: "expense", category: "Subscriptions", description: "Streaming",      date: today },
      { id: 4, amount: "45.00",   type: "expense", category: "Dining",        description: "Dinner out",     date: today },
    ]));
  }
  markOnboarded();
}

function friendlyError(code) {
  const map = {
    "auth/invalid-email":          "That doesn't look like a valid email.",
    "auth/user-not-found":         "No account found with that email.",
    "auth/wrong-password":         "Incorrect password.",
    "auth/email-already-in-use":   "An account with that email already exists.",
    "auth/weak-password":          "Password must be at least 6 characters.",
    "auth/too-many-requests":      "Too many attempts. Please try again later.",
    "auth/network-request-failed": "Network error. Check your connection.",
    "auth/invalid-credential":     "Invalid email or password.",
  };
  return map[code] || "Something went wrong. Please try again.";
}
