import { api } from "../api.js";
import { fmt, fmtDate, DEFAULT_CATEGORIES } from "../utils.js";
import { icon } from "../icons.js";

const CATEGORY_ICON_MAP = Object.fromEntries(DEFAULT_CATEGORIES.map(c => [c.id, c.icon]));

export async function renderTransactions(container) {
  container.innerHTML = `<p class="empty-state">Loading…</p>`;
  let txs = [];
  let accounts = [];
  try {
    [txs, accounts] = await Promise.all([
      api.get("/transactions/"),
      api.get("/accounts/"),
    ]);
  } catch {}

  container.innerHTML = `
    <div class="page-header">
      <h1>Transactions</h1>
    </div>

    <div class="tx-filters">
      <input type="search" id="txSearch" placeholder="Search…" aria-label="Search transactions" />
      <select id="txTypeFilter" aria-label="Filter by type">
        <option value="">All types</option>
        <option value="expense">Expense</option>
        <option value="income">Income</option>
        <option value="transfer">Transfer</option>
      </select>
      <select id="txCatFilter" aria-label="Filter by category">
        <option value="">All categories</option>
        ${DEFAULT_CATEGORIES.map(c => `<option value="${c.id}">${c.id}</option>`).join("")}
      </select>
    </div>

    <div class="card">
      <ul class="tx-list" id="txList">${renderList(txs, accounts)}</ul>
    </div>

    <div class="modal-overlay hidden" id="txModal" role="dialog" aria-modal="true" aria-labelledby="txModalTitle">
      <div class="modal">
        <h2 class="modal__title" id="txModalTitle">Edit Transaction</h2>
        <form id="txForm" novalidate>
          <input type="hidden" id="txEditId" />
          <div class="form-group">
            <label for="txAmount">Amount</label>
            <input type="number" id="txAmount" inputmode="decimal" required />
          </div>
          <div class="form-group">
            <label>Type</label>
            <div class="type-toggle" role="group" aria-label="Transaction type">
              <button type="button" class="type-btn active" data-type="expense">Expense</button>
              <button type="button" class="type-btn" data-type="income">Income</button>
            </div>
            <input type="hidden" id="txType" value="expense" />
          </div>
          <div class="form-group">
            <label for="txCategory">Category</label>
            <select id="txCategory">
              ${DEFAULT_CATEGORIES.map(c => `<option value="${c.id}">${c.emoji} ${c.id}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="txDescription">Description</label>
            <input type="text" id="txDescription" />
          </div>
          <div class="form-group">
            <label for="txDate">Date</label>
            <input type="date" id="txDate" required />
          </div>
          <div class="form-group">
            <label for="txAccount">Account</label>
            <select id="txAccount">
              ${accounts.map(a => `<option value="${a.id}">${a.name}</option>`).join("")}
            </select>
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="txModalCancel">Cancel</button>
            <button type="submit" class="btn btn--primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const search  = container.querySelector("#txSearch");
  const typeF   = container.querySelector("#txTypeFilter");
  const catF    = container.querySelector("#txCatFilter");
  const list    = container.querySelector("#txList");
  const txModal = container.querySelector("#txModal");
  const txForm  = container.querySelector("#txForm");
  let txEditType = "expense";

  // --- Filters ---
  function applyFilter() {
    const q = search.value.toLowerCase();
    const t = typeF.value;
    const c = catF.value;
    const filtered = txs.filter(tx =>
      (!q || (tx.description || tx.categoryId || "").toLowerCase().includes(q)) &&
      (!t || tx.type === t) &&
      (!c || tx.categoryId === c)
    );
    list.innerHTML = renderList(filtered, accounts);
  }

  search.addEventListener("input", applyFilter);
  typeF.addEventListener("change", applyFilter);
  catF.addEventListener("change", applyFilter);

  // --- Modal close ---
  txModal.addEventListener("click", e => { if (e.target === txModal) txModal.classList.add("hidden"); });
  container.querySelector("#txModalCancel").addEventListener("click", () => txModal.classList.add("hidden"));

  // --- Type toggle inside modal ---
  txModal.querySelectorAll(".type-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      txModal.querySelectorAll(".type-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      txEditType = btn.dataset.type;
      container.querySelector("#txType").value = txEditType;
    });
  });

  // --- Edit / Delete via list ---
  list.addEventListener("click", async e => {
    const editBtn = e.target.closest("[data-edit]");
    const delBtn  = e.target.closest("[data-delete]");

    if (editBtn) {
      const tx = txs.find(t => t.id === editBtn.dataset.edit);
      if (!tx) return;
      txEditType = tx.type || "expense";
      container.querySelector("#txEditId").value      = tx.id;
      container.querySelector("#txAmount").value      = tx.amount;
      container.querySelector("#txCategory").value    = tx.categoryId || "";
      container.querySelector("#txDescription").value = tx.description || "";
      container.querySelector("#txDate").value        = tx.date || "";
      container.querySelector("#txAccount").value     = tx.accountId || "";
      container.querySelector("#txType").value        = txEditType;
      txModal.querySelectorAll(".type-btn").forEach(b => {
        b.classList.toggle("active", b.dataset.type === txEditType);
      });
      txModal.classList.remove("hidden");
    }

    if (delBtn) {
      if (!confirm("Delete this transaction?")) return;
      try {
        await api.delete(`/transactions/${delBtn.dataset.delete}/`);
        txs = txs.filter(t => t.id !== delBtn.dataset.delete);
        applyFilter();
      } catch (err) {
        alert("Could not delete: " + err.message);
      }
    }
  });

  // --- Save edit ---
  txForm.addEventListener("submit", async e => {
    e.preventDefault();
    const id = container.querySelector("#txEditId").value;
    const payload = {
      amount:      parseFloat(container.querySelector("#txAmount").value),
      type:        container.querySelector("#txType").value,
      categoryId:  container.querySelector("#txCategory").value,
      description: container.querySelector("#txDescription").value,
      date:        container.querySelector("#txDate").value,
      accountId:   container.querySelector("#txAccount").value,
    };
    try {
      await api.put(`/transactions/${id}/`, payload);
      const idx = txs.findIndex(t => t.id === id);
      if (idx !== -1) txs[idx] = { ...txs[idx], ...payload };
      txModal.classList.add("hidden");
      applyFilter();
    } catch (err) {
      alert("Could not save: " + err.message);
    }
  });
}

function renderList(txs, accounts) {
  if (!txs.length) {
    return `<li class="empty-state"><div class="empty-state__icon">${icon("transactions")}</div>No transactions yet</li>`;
  }
  return txs.map(tx => {
    const iconName = CATEGORY_ICON_MAP[tx.categoryId] || "uncategorized";
    const cls  = `amount--${tx.type}`;
    const sign = tx.type === "income" ? "+" : tx.type === "transfer" ? "↔" : "-";
    const acct = accounts.find(a => a.id === tx.accountId);
    return `
      <li class="tx-item">
        <span class="tx-item__icon" aria-hidden="true">${icon(iconName)}</span>
        <div class="tx-item__info">
          <div class="tx-item__desc">${tx.description || tx.categoryId || "Transaction"}</div>
          <div class="tx-item__meta">${fmtDate(tx.date)} · ${tx.categoryId || ""}${acct ? ` · ${acct.name}` : ""}</div>
        </div>
        <span class="tx-item__amount ${cls}">${sign}${fmt(tx.amount)}</span>
        <div class="tx-item__actions">
          <button aria-label="Edit transaction"   data-edit="${tx.id}">${icon("edit")}</button>
          <button aria-label="Delete transaction" data-delete="${tx.id}">${icon("delete")}</button>
        </div>
      </li>`;
  }).join("");
}
