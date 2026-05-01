/**
 * Minimal in-memory store with localStorage persistence for preferences
 * and IndexedDB (via Firebase SDK offline) for main data.
 */

const PREFS_KEY = "pw_prefs";

const defaults = {
  theme: window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  lastAccount: null,
};

function loadPrefs() {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") }; }
  catch { return { ...defaults }; }
}

function savePrefs(prefs) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export const store = {
  prefs: loadPrefs(),

  setPref(key, value) {
    this.prefs[key] = value;
    savePrefs(this.prefs);
  },

  // Runtime cache (cleared on page reload)
  accounts: [],
  categories: [],
  transactions: [],
  budgets: [],
  goals: [],
  recurring: [],
};
