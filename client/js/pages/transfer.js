import { api } from "../api.js";
import { fmt } from "../utils.js";

/**
 * Renders a Transfer modal trigger on the Accounts page.
 * Called from accounts.js — exported so it can also be triggered from the FAB area.
 */
export async function openTransferModal(container, onDone) {
  let accounts = [];
  try { accounts = await api.get("/accounts/"); } catch {}

  // Remove any existing modal
  container.querySelector("#transferModal")?.remove();

  const modal = document.createElement("div");
  modal.className = "modal-overlay";
  modal.id = "transferModal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "transferTitle");

  modal.innerHTML = `
    <div class="modal">
      <h2 class="modal__title" id="transferTitle">Transfer Between Accounts</h2>
      <form id="transferForm" novalidate>
        <div class="form-group">
          <label for="tfFrom">From Account</label>
          <select id="tfFrom" required>
            <option value="">Select account…</option>
            ${accounts.map(a => `<option value="${a.id}">${a.name} — ${fmt(a.balance)}</option>`).join("")}
          </select>
          <span class="field-error" id="tfFromErr"></span>
        </div>
        <div class="form-group">
          <label for="tfTo">To Account</label>
          <select id="tfTo" required>
            <option value="">Select account…</option>
            ${accounts.map(a => `<option value="${a.id}">${a.name} — ${fmt(a.balance)}</option>`).join("")}
          </select>
          <span class="field-error" id="tfToErr"></span>
        </div>
        <div class="form-group">
          <label for="tfAmount">Amount</label>
          <input type="number" id="tfAmount" inputmode="decimal" placeholder="0.00" min="0.01" required />
          <span class="field-error" id="tfAmountErr"></span>
        </div>
        <div class="form-group">
          <label for="tfDate">Date</label>
          <input type="date" id="tfDate" required />
        </div>
        <div class="form-group">
          <label for="tfNote">Note <span class="optional">(optional)</span></label>
          <input type="text" id="tfNote" placeholder="e.g. Moving to savings" />
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" id="tfCancel">Cancel</button>
          <button type="submit" class="btn btn--primary" id="tfSubmit">Transfer</button>
        </div>
      </form>
    </div>
  `;

  // Default date to today
  modal.querySelector("#tfDate").value = new Date().toISOString().split("T")[0];

  // Close
  const close = () => modal.remove();
  modal.querySelector("#tfCancel").addEventListener("click", close);
  modal.addEventListener("click", e => { if (e.target === modal) close(); });

  // Submit
  modal.querySelector("#transferForm").addEventListener("submit", async e => {
    e.preventDefault();
    const fromId  = modal.querySelector("#tfFrom").value;
    const toId    = modal.querySelector("#tfTo").value;
    const amount  = parseFloat(modal.querySelector("#tfAmount").value);
    const date    = modal.querySelector("#tfDate").value;
    const note    = modal.querySelector("#tfNote").value;

    // Validate
    let valid = true;
    if (!fromId) { modal.querySelector("#tfFromErr").textContent = "Select a source account"; valid = false; }
    if (!toId)   { modal.querySelector("#tfToErr").textContent   = "Select a destination account"; valid = false; }
    if (fromId && toId && fromId === toId) {
      modal.querySelector("#tfToErr").textContent = "Source and destination must be different";
      valid = false;
    }
    if (!amount || amount <= 0) { modal.querySelector("#tfAmountErr").textContent = "Enter a valid amount"; valid = false; }
    if (!valid) return;

    const btn = modal.querySelector("#tfSubmit");
    btn.disabled = true;
    btn.textContent = "Transferring…";

    try {
      await api.post("/transactions/transfer/", {
        sourceAccountId:      fromId,
        destinationAccountId: toId,
        amount,
        date,
        description: note || "Account transfer",
      });

      // Update balances locally on both accounts
      const fromAcc = accounts.find(a => a.id === fromId);
      const toAcc   = accounts.find(a => a.id === toId);
      if (fromAcc) await api.put(`/accounts/${fromId}/`, { ...fromAcc, balance: parseFloat(fromAcc.balance) - amount });
      if (toAcc)   await api.put(`/accounts/${toId}/`,   { ...toAcc,   balance: parseFloat(toAcc.balance)   + amount });

      close();
      onDone?.();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = "Transfer";
      modal.querySelector("#tfAmountErr").textContent = err.message;
    }
  });

  container.appendChild(modal);
  modal.querySelector("#tfFrom").focus();
}
