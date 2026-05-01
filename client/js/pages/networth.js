import { api } from "../api.js";
import { fmt, fmtDate } from "../utils.js";

export async function renderNetworth(container) {
  container.innerHTML = `<p class="empty-state">Loading…</p>`;
  let accounts = [], assets = [], liabilities = [], history = [], projection = {};
  try {
    [accounts, assets, liabilities, history, projection] = await Promise.all([
      api.get("/accounts/"),
      api.get("/assets/"),
      api.get("/liabilities/"),
      api.get("/networth/history/"),
      api.get("/networth/projection/"),
    ]);
    // Save this month's snapshot silently so history chart stays current
    api.post("/networth/snapshot/", {}).catch(() => {});
  } catch {}

  const totalAssets = accounts.reduce((s, a) => s + parseFloat(a.balance || 0), 0)
    + assets.reduce((s, a) => s + parseFloat(a.value || 0), 0);
  const totalLiab   = liabilities.reduce((s, l) => s + parseFloat(l.balance || 0), 0);
  const netWorth    = totalAssets - totalLiab;

  container.innerHTML = `
    <div class="page-header"><h1>Net Worth</h1></div>

    <div class="nw-summary">
      <div class="card">
        <div class="card__label">Net Worth</div>
        <div class="card__value ${netWorth >= 0 ? 'card__value--up' : 'card__value--down'}">${fmt(netWorth)}</div>
      </div>
      <div class="card">
        <div class="card__label">Total Assets</div>
        <div class="card__value" style="color:var(--color-success)">${fmt(totalAssets)}</div>
      </div>
      <div class="card">
        <div class="card__label">Total Liabilities</div>
        <div class="card__value" style="color:var(--color-danger)">${fmt(totalLiab)}</div>
      </div>
    </div>

    ${projection.projection6m != null ? `
    <div class="card" style="margin-bottom:1rem">
      <div class="card__label">Projection (based on last 3 months)</div>
      <div style="display:flex;gap:2rem;margin-top:.5rem">
        <div><div style="font-size:.8rem;color:var(--color-text-muted)">6 months</div>
          <div style="font-weight:700">${fmt(projection.projection6m)}</div></div>
        <div><div style="font-size:.8rem;color:var(--color-text-muted)">12 months</div>
          <div style="font-weight:700">${fmt(projection.projection12m)}</div></div>
      </div>
      <p style="font-size:.75rem;color:var(--color-text-muted);margin-top:.5rem">Estimate only — based on average monthly change</p>
    </div>` : ""}

    ${renderChart(history)}

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-top:1rem">
      <!-- Assets -->
      <div class="card">
        <div class="page-header" style="margin-bottom:.75rem">
          <span style="font-weight:600">Assets</span>
          <button class="btn btn--ghost" style="font-size:.8rem" id="addAssetBtn">+ Add</button>
        </div>
        <ul class="nw-list" id="assetList">
          ${renderNwList(assets, "asset")}
        </ul>
      </div>

      <!-- Liabilities -->
      <div class="card">
        <div class="page-header" style="margin-bottom:.75rem">
          <span style="font-weight:600">Liabilities</span>
          <button class="btn btn--ghost" style="font-size:.8rem" id="addLiabBtn">+ Add</button>
        </div>
        <ul class="nw-list" id="liabList">
          ${renderNwList(liabilities, "liab")}
        </ul>
      </div>
    </div>

    <!-- Asset Modal -->
    <div class="modal-overlay hidden" id="assetModal" role="dialog" aria-modal="true" aria-labelledby="assetModalTitle">
      <div class="modal">
        <h2 class="modal__title" id="assetModalTitle">Add Asset</h2>
        <form id="assetForm" novalidate>
          <input type="hidden" id="assetId" />
          <div class="form-group">
            <label for="assetName">Name</label>
            <input type="text" id="assetName" placeholder="e.g. Car" required />
          </div>
          <div class="form-group">
            <label for="assetValue">Value</label>
            <input type="number" id="assetValue" inputmode="decimal" placeholder="0.00" required />
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="assetCancel">Cancel</button>
            <button type="submit" class="btn btn--primary">Save</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Liability Modal -->
    <div class="modal-overlay hidden" id="liabModal" role="dialog" aria-modal="true" aria-labelledby="liabModalTitle">
      <div class="modal">
        <h2 class="modal__title" id="liabModalTitle">Add Liability</h2>
        <form id="liabForm" novalidate>
          <input type="hidden" id="liabId" />
          <div class="form-group">
            <label for="liabName">Name</label>
            <input type="text" id="liabName" placeholder="e.g. Student Loan" required />
          </div>
          <div class="form-group">
            <label for="liabBalance">Balance Owed</label>
            <input type="number" id="liabBalance" inputmode="decimal" placeholder="0.00" required />
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="liabCancel">Cancel</button>
            <button type="submit" class="btn btn--primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  `;

  // Asset modal
  const assetModal = container.querySelector("#assetModal");
  const assetForm  = container.querySelector("#assetForm");
  container.querySelector("#addAssetBtn").addEventListener("click", () => {
    assetForm.reset();
    container.querySelector("#assetId").value = "";
    container.querySelector("#assetModalTitle").textContent = "Add Asset";
    assetModal.classList.remove("hidden");
  });
  container.querySelector("#assetCancel").addEventListener("click", () => assetModal.classList.add("hidden"));
  assetModal.addEventListener("click", e => { if (e.target === assetModal) assetModal.classList.add("hidden"); });
  assetForm.addEventListener("submit", async e => {
    e.preventDefault();
    const id = container.querySelector("#assetId").value;
    const payload = { name: container.querySelector("#assetName").value, value: parseFloat(container.querySelector("#assetValue").value) };
    try {
      if (id) await api.put(`/assets/${id}/`, payload);
      else    await api.post("/assets/", payload);
      assetModal.classList.add("hidden");
      renderNetworth(container);
    } catch (err) { alert(err.message); }
  });

  // Liability modal
  const liabModal = container.querySelector("#liabModal");
  const liabForm  = container.querySelector("#liabForm");
  container.querySelector("#addLiabBtn").addEventListener("click", () => {
    liabForm.reset();
    container.querySelector("#liabId").value = "";
    container.querySelector("#liabModalTitle").textContent = "Add Liability";
    liabModal.classList.remove("hidden");
  });
  container.querySelector("#liabCancel").addEventListener("click", () => liabModal.classList.add("hidden"));
  liabModal.addEventListener("click", e => { if (e.target === liabModal) liabModal.classList.add("hidden"); });
  liabForm.addEventListener("submit", async e => {
    e.preventDefault();
    const id = container.querySelector("#liabId").value;
    const payload = { name: container.querySelector("#liabName").value, balance: parseFloat(container.querySelector("#liabBalance").value) };
    try {
      if (id) await api.put(`/liabilities/${id}/`, payload);
      else    await api.post("/liabilities/", payload);
      liabModal.classList.add("hidden");
      renderNetworth(container);
    } catch (err) { alert(err.message); }
  });
}

function renderNwList(items, type) {
  if (!items.length) return `<li style="color:var(--color-text-muted);font-size:.9rem;padding:.5rem 0">None added yet</li>`;
  return items.map(item => `
    <li style="display:flex;justify-content:space-between;align-items:center;padding:.5rem 0;border-bottom:1px solid var(--color-border)">
      <span>${item.name}</span>
      <span style="font-weight:600">${fmt(item.value ?? item.balance)}</span>
    </li>`).join("");
}

function renderChart(history) {
  if (!history.length) return "";
  const values = history.map(h => parseFloat(h.value || 0));
  const max    = Math.max(...values, 1);
  const min    = Math.min(...values, 0);
  const range  = max - min || 1;
  const W = 600, H = 120, PAD = 10;

  const points = values.map((v, i) => {
    const x = PAD + (i / (values.length - 1 || 1)) * (W - PAD * 2);
    const y = H - PAD - ((v - min) / range) * (H - PAD * 2);
    return `${x},${y}`;
  }).join(" ");

  return `
    <div class="card" style="overflow-x:auto">
      <div class="card__label" style="margin-bottom:.5rem">Net Worth — Last 12 Months</div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" aria-label="Net worth chart" role="img">
        <polyline points="${points}" fill="none" stroke="var(--color-primary)" stroke-width="2.5" stroke-linejoin="round"/>
        ${values.map((v, i) => {
          const x = PAD + (i / (values.length - 1 || 1)) * (W - PAD * 2);
          const y = H - PAD - ((v - min) / range) * (H - PAD * 2);
          return `<circle cx="${x}" cy="${y}" r="4" fill="var(--color-primary)">
            <title>${history[i].month}/${history[i].year}: ${fmt(v)}</title>
          </circle>`;
        }).join("")}
      </svg>
    </div>`;
}
