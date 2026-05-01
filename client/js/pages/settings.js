import { auth } from "../firebase-config.js";
import { signOut } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-auth.js";
import { api } from "../api.js";
import { store } from "../store.js";
import { icons } from "../icons.js";

export function renderSettings(container) {
  const user = auth.currentUser;

  container.innerHTML = `
    <div class="page-header"><h1>Settings</h1></div>

    <div class="settings-stack">

      <!-- Account -->
      <div class="card settings-card">
        <div class="settings-card__title">
          ${icons.user} Account
        </div>
        ${user ? `
          <p class="settings-card__value">${user.email}</p>
          <p class="settings-card__sub">Signed in · cloud sync enabled</p>
          <button class="btn btn--danger" id="logoutBtn" style="margin-top:.75rem">${icons.logout} Sign Out</button>
        ` : `
          <p class="settings-card__value">Local mode</p>
          <p class="settings-card__sub">Data stored on this device only. Create an account for cloud sync.</p>
        `}
      </div>

      <!-- Theme -->
      <div class="card settings-card">
        <div class="settings-card__title">
          ${icons.sun} Appearance
        </div>
        <div class="type-toggle" role="group" aria-label="Theme" style="margin-top:.5rem">
          <button type="button" class="type-btn ${store.prefs.theme === 'light' ? 'active' : ''}" data-theme="light">${icons.sun} Light</button>
          <button type="button" class="type-btn ${store.prefs.theme === 'dark'  ? 'active' : ''}" data-theme="dark">${icons.moon} Dark</button>
        </div>
      </div>

      <!-- Storage -->
      <div class="card settings-card" id="storageCard">
        <div class="settings-card__title">
          ${icons.info} Storage
        </div>
        <div id="storageInfo" style="margin-top:.5rem">
          <div class="settings-card__sub">Calculating…</div>
        </div>
      </div>

      <!-- Data -->
      <div class="card settings-card">
        <div class="settings-card__title">
          ${icons.export} Data
        </div>
        <div class="settings-actions">
          <button class="btn btn--ghost" id="exportBtn">${icons.export} Export JSON</button>
          <button class="btn btn--ghost" id="importBtn">${icons.import} Import JSON</button>
          <input type="file" id="importFile" accept=".json" class="hidden" />
        </div>
        <p class="settings-card__sub" style="margin-top:.5rem">
          Export saves all your data as a JSON file. Import restores from a previous export.
        </p>
      </div>

      <!-- Danger zone -->
      <div class="card settings-card settings-card--danger">
        <div class="settings-card__title">
          ${icons.warning} Danger Zone
        </div>
        <p class="settings-card__sub" style="margin-top:.35rem">
          Permanently delete all local data. This cannot be undone.
        </p>
        <button class="btn btn--danger" id="clearDataBtn" style="margin-top:.75rem">${icons.delete} Clear All Local Data</button>
      </div>

    </div>

    <!-- Import mode modal -->
    <div class="modal-overlay hidden" id="importModal" role="dialog" aria-modal="true" aria-labelledby="importModalTitle">
      <div class="modal">
        <h2 class="modal__title" id="importModalTitle">Import Data</h2>
        <p style="font-size:.9rem;color:var(--color-text-muted);margin-bottom:1rem">
          How should the imported data be handled?
        </p>
        <div class="import-options">
          <label class="import-option" id="optMerge">
            <input type="radio" name="importMode" value="merge" checked />
            <div>
              <div class="import-option__title">Merge</div>
              <div class="import-option__desc">Add imported records alongside existing data. Existing records are not changed.</div>
            </div>
          </label>
          <label class="import-option" id="optReplace">
            <input type="radio" name="importMode" value="replace" />
            <div>
              <div class="import-option__title">Replace</div>
              <div class="import-option__desc">Delete all existing data first, then import. Use this to restore a full backup.</div>
            </div>
          </label>
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" id="importCancel">Cancel</button>
          <button type="button" class="btn btn--primary" id="importConfirm">Import</button>
        </div>
      </div>
    </div>
  `;

  // --- Theme ---
  container.querySelectorAll("[data-theme]").forEach(btn => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.theme;
      document.documentElement.setAttribute("data-theme", t);
      store.setPref("theme", t);
      container.querySelectorAll("[data-theme]").forEach(b =>
        b.classList.toggle("active", b.dataset.theme === t)
      );
    });
  });

  // --- Storage usage ---
  renderStorageUsage(container.querySelector("#storageInfo"));

  // --- Export ---
  container.querySelector("#exportBtn").addEventListener("click", async () => {
    try {
      // Try server export first
      const data = await api.get("/export/");
      _downloadJson(data, `pennywise-export-${new Date().toISOString().split("T")[0]}.json`);
    } catch {
      // Fallback: export whatever is in localStorage
      const local = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        try { local[k] = JSON.parse(localStorage.getItem(k)); }
        catch { local[k] = localStorage.getItem(k); }
      }
      _downloadJson({ _source: "localStorage", ...local },
        `pennywise-local-export-${new Date().toISOString().split("T")[0]}.json`);
    }
  });

  function _downloadJson(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a    = Object.assign(document.createElement("a"), {
      href:     URL.createObjectURL(blob),
      download: filename,
    });
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  }

  // --- Import (two-step: pick file → choose mode → confirm) ---
  let pendingImportData = null;
  const importModal  = container.querySelector("#importModal");
  const importFile   = container.querySelector("#importFile");

  container.querySelector("#importBtn").addEventListener("click", () => importFile.click());

  importFile.addEventListener("change", async () => {
    const file = importFile.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      pendingImportData = JSON.parse(text);
      importModal.classList.remove("hidden");
    } catch {
      alert("Could not read file. Make sure it is a valid PennyWise JSON export.");
    }
    importFile.value = ""; // reset so same file can be re-selected
  });

  container.querySelector("#importCancel").addEventListener("click", () => {
    importModal.classList.add("hidden");
    pendingImportData = null;
  });

  importModal.addEventListener("click", e => {
    if (e.target === importModal) {
      importModal.classList.add("hidden");
      pendingImportData = null;
    }
  });

  container.querySelector("#importConfirm").addEventListener("click", async () => {
    if (!pendingImportData) return;
    const mode = container.querySelector("input[name='importMode']:checked").value;
    const confirmMsg = mode === "replace"
      ? "This will DELETE all your existing data and replace it with the import. Are you sure?"
      : "This will add the imported records to your existing data. Continue?";
    if (!confirm(confirmMsg)) return;

    try {
      await api.post("/import/", { data: pendingImportData, mode });
      importModal.classList.add("hidden");
      pendingImportData = null;
      alert("Import complete.");
    } catch (e) {
      alert("Import failed: " + e.message);
    }
  });

  // --- Clear local data ---
  container.querySelector("#clearDataBtn").addEventListener("click", async () => {
    if (!confirm("Delete ALL local data? This cannot be undone.")) return;
    if (!confirm("Are you absolutely sure? All transactions, budgets, and goals will be lost.")) return;
    try {
      localStorage.clear();
      const dbs = await indexedDB.databases?.() ?? [];
      for (const db of dbs) {
        if (db.name) indexedDB.deleteDatabase(db.name);
      }
      alert("Local data cleared. The page will now reload.");
      location.reload();
    } catch (e) {
      alert("Could not clear all data: " + e.message);
    }
  });

  // --- Sign out ---
  container.querySelector("#logoutBtn")?.addEventListener("click", async () => {
    await signOut(auth);
    location.reload();
  });
}

async function renderStorageUsage(el) {
  if (!navigator.storage?.estimate) {
    el.innerHTML = `<div class="settings-card__sub">Storage info not available in this browser.</div>`;
    return;
  }
  try {
    const { usage, quota } = await navigator.storage.estimate();
    const usedMB  = (usage  / 1024 / 1024).toFixed(2);
    const totalMB = (quota  / 1024 / 1024).toFixed(0);
    const pct     = Math.min((usage / quota) * 100, 100);
    const color   = pct < 70 ? "var(--progress-green)"
                  : pct < 90 ? "var(--progress-yellow)"
                  : "var(--progress-red)";
    const warning = pct >= 90
      ? `<p style="color:var(--color-danger);font-size:.8rem;margin-top:.35rem">
           ⚠️ Storage almost full. Export your data and clear old records.
         </p>`
      : "";

    el.innerHTML = `
      <div class="settings-card__sub">${usedMB} MB used of ~${totalMB} MB</div>
      <div class="progress-bar" style="margin-top:.4rem">
        <div class="progress-bar__fill" style="width:${pct}%;background:${color}"></div>
      </div>
      ${warning}
    `;
  } catch {
    el.innerHTML = `<div class="settings-card__sub">Could not read storage usage.</div>`;
  }
}
