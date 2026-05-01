import { api } from "../api.js";
import { fmt } from "../utils.js";
import { openTransferModal } from "./transfer.js";
import { icon } from "../icons.js";

const ACCOUNT_TYPES = ["Checking", "Savings", "Cash", "Credit Card", "Other"];
const ACCOUNT_ICON_MAP = { Checking:"checking", Savings:"savings", Cash:"cash", "Credit Card":"creditcard", Other:"other" };

export async function renderAccounts(container) {
  container.innerHTML = `<p class="empty-state">Loading…</p>`;
  let accounts = [];
  try { accounts = await api.get("/accounts/"); } catch {}

  container.innerHTML = `
    <div class="page-header">
      <h1>Accounts</h1>
      <div style="display:flex;gap:.5rem">
        <button class="btn btn--ghost" id="transferBtn">↔ Transfer</button>
        <button class="btn btn--primary" id="addAccountBtn">+ Add Account</button>
      </div>
    </div>
    <div class="accounts-grid" id="accountsGrid">
      ${accounts.length ? accounts.map(renderAccountCard).join("") : `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-state__icon">🏦</div>No accounts yet
        </div>`}
    </div>

    <!-- Add/Edit Account Modal -->
    <div class="modal-overlay hidden" id="accountModal" role="dialog" aria-modal="true" aria-labelledby="accountModalTitle">
      <div class="modal">
        <h2 class="modal__title" id="accountModalTitle">Add Account</h2>
        <form id="accountForm" novalidate>
          <input type="hidden" id="accountId" />
          <div class="form-group">
            <label for="accountName">Account Name</label>
            <input type="text" id="accountName" placeholder="e.g. Chase Checking" required />
          </div>
          <div class="form-group">
            <label for="accountType">Type</label>
            <select id="accountType">
      ${ACCOUNT_TYPES.map(t => `<option value="${t}">${t}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="accountBalance">Current Balance</label>
            <input type="number" id="accountBalance" inputmode="decimal" placeholder="0.00" required />
          </div>
          <div class="form-group">
            <label for="accountNotes">Notes <span class="optional">(optional)</span></label>
            <input type="text" id="accountNotes" />
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="accountCancel">Cancel</button>
            <button type="submit" class="btn btn--primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const modal = container.querySelector("#accountModal");
  const form  = container.querySelector("#accountForm");

  function openModal(account = null) {
    form.reset();
    container.querySelector("#accountId").value = account?.id || "";
    container.querySelector("#accountModalTitle").textContent = account ? "Edit Account" : "Add Account";
    if (account) {
      container.querySelector("#accountName").value    = account.name;
      container.querySelector("#accountType").value    = account.type;
      container.querySelector("#accountBalance").value = account.balance;
      container.querySelector("#accountNotes").value   = account.notes || "";
    }
    modal.classList.remove("hidden");
    container.querySelector("#accountName").focus();
  }

  container.querySelector("#addAccountBtn").addEventListener("click", () => openModal());
  container.querySelector("#transferBtn").addEventListener("click", () => {
    openTransferModal(container, () => renderAccounts(container));
  });
  container.querySelector("#accountCancel").addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", e => { if (e.target === modal) modal.classList.add("hidden"); });

  container.querySelector("#accountsGrid").addEventListener("click", async e => {
    const editBtn = e.target.closest("[data-edit]");
    const delBtn  = e.target.closest("[data-delete]");
    if (editBtn) {
      const a = accounts.find(x => x.id === editBtn.dataset.edit);
      if (a) openModal(a);
    }
    if (delBtn) {
      if (!confirm("Delete this account?")) return;
      await api.delete(`/accounts/${delBtn.dataset.delete}/`);
      renderAccounts(container);
    }
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const id = container.querySelector("#accountId").value;
    const payload = {
      name:    container.querySelector("#accountName").value,
      type:    container.querySelector("#accountType").value,
      balance: parseFloat(container.querySelector("#accountBalance").value),
      notes:   container.querySelector("#accountNotes").value,
    };
    try {
      if (id) await api.put(`/accounts/${id}/`, payload);
      else    await api.post("/accounts/", payload);
      modal.classList.add("hidden");
      renderAccounts(container);
    } catch (err) { alert("Could not save: " + err.message); }
  });
}

function renderAccountCard(a) {
  const iconName = ACCOUNT_ICON_MAP[a.type] || "other";
  const neg = parseFloat(a.balance) < 0;
  return `
    <div class="card account-card">
      <div class="account-card__header">
        <div class="account-card__icon">${icon(iconName)}</div>
        <div>
          <div class="account-card__name">${a.name}</div>
          <div class="account-card__type">${a.type}</div>
        </div>
        <div class="account-card__actions">
          <button class="icon-btn" data-edit="${a.id}" aria-label="Edit account">${icon("edit")}</button>
          <button class="icon-btn" data-delete="${a.id}" aria-label="Delete account">${icon("delete")}</button>
        </div>
      </div>
      <div class="account-card__balance ${neg ? 'account-card__balance--neg' : ''}">${fmt(a.balance)}</div>
      ${a.notes ? `<div class="account-card__notes">${a.notes}</div>` : ""}
    </div>`;
}
