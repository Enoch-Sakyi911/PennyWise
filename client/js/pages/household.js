import { api } from "../api.js";
import { fmt, fmtDate } from "../utils.js";

/**
 * Household page — handles all states:
 *  - none:           no link, show invite form
 *  - pending_sent:   invite sent, waiting for partner
 *  - pending_invite: partner invited this user, show accept/decline
 *  - active:         linked, show shared budgets, transactions, settlement
 */
export async function renderHousehold(container) {
  container.innerHTML = `<p class="empty-state">Loading…</p>`;

  let status = { status: "none" };
  try { status = await api.get("/household/status/"); } catch {}

  switch (status.status) {
    case "active":         return renderActive(container, status);
    case "pending_invite": return renderPendingInvite(container, status);
    default:               return renderNone(container);
  }
}

// ---------------------------------------------------------------------------
// State: no link
// ---------------------------------------------------------------------------
function renderNone(container) {
  container.innerHTML = `
    <div class="page-header"><h1>Household</h1></div>
    <div class="card" style="max-width:480px">
      <p style="margin-bottom:1rem;color:var(--color-text-muted);font-size:.95rem">
        Link with a partner or housemate to track shared expenses and settle balances.
        Both users must have a PennyWise account.
      </p>
      <form id="inviteForm" novalidate>
        <div class="form-group">
          <label for="inviteEmail">Partner's email address</label>
          <input type="email" id="inviteEmail" placeholder="partner@example.com" required />
        </div>
        <button type="submit" class="btn btn--primary" style="width:100%">Send Invite</button>
      </form>
      <p id="inviteMsg" class="hidden" style="margin-top:.75rem;color:var(--color-success);font-size:.9rem"></p>
    </div>
  `;

  container.querySelector("#inviteForm").addEventListener("submit", async e => {
    e.preventDefault();
    const email = container.querySelector("#inviteEmail").value.trim();
    const msg   = container.querySelector("#inviteMsg");
    try {
      await api.post("/household/invite/", { email });
      msg.textContent = `✅ Invite sent to ${email}. Ask them to open PennyWise to accept.`;
      msg.classList.remove("hidden");
      container.querySelector("#inviteForm").reset();
    } catch (err) {
      msg.textContent = `❌ ${err.message}`;
      msg.style.color = "var(--color-danger)";
      msg.classList.remove("hidden");
    }
  });
}

// ---------------------------------------------------------------------------
// State: pending invite received
// ---------------------------------------------------------------------------
function renderPendingInvite(container, status) {
  container.innerHTML = `
    <div class="page-header"><h1>Household</h1></div>
    <div class="card" style="max-width:480px">
      <div style="font-size:2rem;margin-bottom:.75rem">🏠</div>
      <p style="font-weight:600;margin-bottom:.5rem">You have a household invite!</p>
      <p style="color:var(--color-text-muted);font-size:.9rem;margin-bottom:1.25rem">
        Accepting will let you and your partner share a household budget and track
        shared expenses. Your personal accounts and budgets stay private.
      </p>
      <div style="display:flex;gap:.75rem">
        <button class="btn btn--primary" id="acceptBtn" style="flex:1">Accept</button>
        <button class="btn btn--ghost"   id="declineBtn" style="flex:1">Decline</button>
      </div>
      <p id="inviteActionMsg" class="hidden" style="margin-top:.75rem;font-size:.9rem"></p>
    </div>
  `;

  const msg = container.querySelector("#inviteActionMsg");

  container.querySelector("#acceptBtn").addEventListener("click", async () => {
    try {
      await api.post("/household/accept/", { linkId: status.linkId });
      renderHousehold(container);
    } catch (err) {
      msg.textContent = `❌ ${err.message}`;
      msg.style.color = "var(--color-danger)";
      msg.classList.remove("hidden");
    }
  });

  container.querySelector("#declineBtn").addEventListener("click", async () => {
    try {
      await api.delete("/household/unlink/");
      renderHousehold(container);
    } catch (err) {
      msg.textContent = `❌ ${err.message}`;
      msg.style.color = "var(--color-danger)";
      msg.classList.remove("hidden");
    }
  });
}

// ---------------------------------------------------------------------------
// State: active link
// ---------------------------------------------------------------------------
async function renderActive(container, status) {
  let budgets = [], txs = [], settlement = { settlementBalance: 0 };
  try {
    [budgets, txs, settlement] = await Promise.all([
      api.get("/household/budgets/"),
      api.get("/household/transactions/"),
      api.get("/household/settlement/"),
    ]);
  } catch {}

  const balance = parseFloat(settlement.settlementBalance || 0);
  const balanceLabel = balance === 0
    ? "All settled up 🎉"
    : balance > 0
      ? `Your partner owes you ${fmt(Math.abs(balance))}`
      : `You owe your partner ${fmt(Math.abs(balance))}`;

  container.innerHTML = `
    <div class="page-header">
      <h1>Household</h1>
      <button class="btn btn--ghost btn--danger-ghost" id="unlinkBtn" style="font-size:.85rem">Unlink</button>
    </div>

    <!-- Settlement card -->
    <div class="card household-settlement-card" style="margin-bottom:1rem">
      <div class="card__label">Settlement Balance</div>
      <div class="card__value ${balance === 0 ? '' : balance > 0 ? 'card__value--up' : 'card__value--down'}">
        ${balanceLabel}
      </div>
      ${balance !== 0 ? `
        <form id="settleForm" style="display:flex;gap:.5rem;margin-top:.75rem;align-items:flex-end">
          <div class="form-group" style="flex:1;margin-bottom:0">
            <label for="settleAmount">Mark payment</label>
            <input type="number" id="settleAmount" inputmode="decimal"
              placeholder="${fmt(Math.abs(balance))}" min="0.01" />
          </div>
          <button type="submit" class="btn btn--primary">Settle</button>
        </form>` : ""}
    </div>

    <!-- Shared budgets -->
    <div class="card" style="margin-bottom:1rem">
      <div class="page-header" style="margin-bottom:.75rem">
        <span style="font-weight:600">Shared Budgets</span>
        <button class="btn btn--ghost" style="font-size:.8rem" id="addHouseholdBudgetBtn">+ Add</button>
      </div>
      <ul class="budget-list">
        ${budgets.length ? budgets.map(renderBudgetItem).join("") : `
          <li class="empty-state" style="padding:.75rem 0">No shared budgets yet</li>`}
      </ul>
    </div>

    <!-- Shared transactions -->
    <div class="card">
      <div style="font-weight:600;margin-bottom:.75rem">Shared Transactions</div>
      <ul class="tx-list">
        ${txs.length ? txs.map(renderTxItem).join("") : `
          <li class="empty-state" style="padding:.75rem 0">No shared transactions yet</li>`}
      </ul>
    </div>

    <!-- Add household budget modal -->
    <div class="modal-overlay hidden" id="householdBudgetModal" role="dialog" aria-modal="true" aria-labelledby="hbTitle">
      <div class="modal">
        <h2 class="modal__title" id="hbTitle">Add Shared Budget</h2>
        <form id="householdBudgetForm" novalidate>
          <div class="form-group">
            <label for="hbCategory">Category</label>
            <input type="text" id="hbCategory" placeholder="e.g. Groceries" required />
          </div>
          <div class="form-group">
            <label for="hbAmount">Monthly Amount</label>
            <input type="number" id="hbAmount" inputmode="decimal" placeholder="0.00" required />
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="hbCancel">Cancel</button>
            <button type="submit" class="btn btn--primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  `;

  // Unlink
  container.querySelector("#unlinkBtn").addEventListener("click", async () => {
    if (!confirm("Unlink household? Shared transactions will become read-only.")) return;
    try {
      await api.delete("/household/unlink/");
      // Hide household nav item
      document.getElementById("household-nav").classList.add("hidden");
      renderHousehold(container);
    } catch (err) { alert(err.message); }
  });

  // Settle form
  container.querySelector("#settleForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const amount = parseFloat(container.querySelector("#settleAmount").value);
    if (!amount) return;
    try {
      await api.post("/household/settle/", {
        amount,
        date: new Date().toISOString().split("T")[0],
      });
      renderActive(container, status);
    } catch (err) { alert(err.message); }
  });

  // Add household budget modal
  const hbModal = container.querySelector("#householdBudgetModal");
  const hbForm  = container.querySelector("#householdBudgetForm");
  container.querySelector("#addHouseholdBudgetBtn").addEventListener("click", () => {
    hbForm.reset();
    hbModal.classList.remove("hidden");
  });
  container.querySelector("#hbCancel").addEventListener("click", () => hbModal.classList.add("hidden"));
  hbModal.addEventListener("click", e => { if (e.target === hbModal) hbModal.classList.add("hidden"); });

  hbForm.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      await api.post("/household/budgets/", {
        categoryId: container.querySelector("#hbCategory").value,
        amount:     parseFloat(container.querySelector("#hbAmount").value),
      });
      hbModal.classList.add("hidden");
      renderActive(container, status);
    } catch (err) { alert(err.message); }
  });
}

// ---------------------------------------------------------------------------
// Render helpers
// ---------------------------------------------------------------------------
function renderBudgetItem(b) {
  const spent  = parseFloat(b.spent  || 0);
  const amount = parseFloat(b.amount || 0);
  const pct    = amount > 0 ? Math.min((spent / amount) * 100, 100) : 0;
  const color  = pct < 75 ? "var(--progress-green)"
               : pct < 90 ? "var(--progress-yellow)"
               : pct < 100 ? "var(--progress-orange)"
               : "var(--progress-red)";
  return `
    <li class="budget-item">
      <div class="budget-item__header">
        <span>${b.categoryId}</span>
        <span>${fmt(spent)} / ${fmt(amount)}</span>
      </div>
      <div class="progress-bar">
        <div class="progress-bar__fill" style="width:${pct}%;background:${color}"></div>
      </div>
    </li>`;
}

function renderTxItem(tx) {
  const sign = tx.type === "income" ? "+" : "-";
  const cls  = `amount--${tx.type}`;
  return `
    <li class="tx-item">
      <span class="tx-item__icon" aria-hidden="true">🏠</span>
      <div class="tx-item__info">
        <div class="tx-item__desc">${tx.description || tx.categoryId || "Shared expense"}</div>
        <div class="tx-item__meta">${fmtDate(tx.date)} · ${tx.categoryId || ""}</div>
      </div>
      <span class="tx-item__amount ${cls}">${sign}${fmt(tx.amount)}</span>
    </li>`;
}
