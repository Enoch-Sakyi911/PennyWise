import { api } from "../api.js";
import { fmt, DEFAULT_CATEGORIES } from "../utils.js";
import { icon } from "../icons.js";

export async function renderBudgets(container) {
  container.innerHTML = `<p class="empty-state">Loading…</p>`;
  let budgets = [];
  try { budgets = await api.get("/budgets/summary/"); } catch {}

  container.innerHTML = `
    <div class="page-header">
      <h1>Budgets</h1>
      <button class="btn btn--primary" id="addBudgetBtn">+ Add Budget</button>
    </div>
    <div class="card">
      <ul class="budget-list" id="budgetList">${renderList(budgets)}</ul>
    </div>

    <!-- Add/Edit Budget Modal -->
    <div class="modal-overlay hidden" id="budgetModal" role="dialog" aria-modal="true" aria-labelledby="budgetModalTitle">
      <div class="modal">
        <h2 class="modal__title" id="budgetModalTitle">Add Budget</h2>
        <form id="budgetForm" novalidate>
          <input type="hidden" id="budgetId" />
          <div class="form-group">
            <label for="budgetCategory">Category</label>
            <select id="budgetCategory" required>
              ${DEFAULT_CATEGORIES.map(c => `<option value="${c.id}">${c.id}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="budgetAmount">Monthly Budget Amount</label>
            <input type="number" id="budgetAmount" inputmode="decimal" placeholder="0.00" min="0" required />
          </div>
          <div class="form-group">
            <label class="checkbox-label">
              <input type="checkbox" id="budgetRollover" />
              Enable rollover (unused budget carries to next month)
            </label>
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="budgetModalCancel">Cancel</button>
            <button type="submit" class="btn btn--primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const modal   = container.querySelector("#budgetModal");
  const form    = container.querySelector("#budgetForm");
  const title   = container.querySelector("#budgetModalTitle");

  function openModal(budget = null) {
    form.reset();
    container.querySelector("#budgetId").value = budget?.id || "";
    if (budget) {
      title.textContent = "Edit Budget";
      container.querySelector("#budgetCategory").value = budget.categoryId;
      container.querySelector("#budgetAmount").value   = budget.amount;
      container.querySelector("#budgetRollover").checked = !!budget.rollover;
    } else {
      title.textContent = "Add Budget";
    }
    modal.classList.remove("hidden");
    container.querySelector("#budgetAmount").focus();
  }

  function closeModal() { modal.classList.add("hidden"); }

  container.querySelector("#addBudgetBtn").addEventListener("click", () => openModal());
  container.querySelector("#budgetModalCancel").addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });

  // Edit / Delete via list
  container.querySelector("#budgetList").addEventListener("click", async e => {
    const editBtn = e.target.closest("[data-edit]");
    const delBtn  = e.target.closest("[data-delete]");
    if (editBtn) {
      const id = editBtn.dataset.edit;
      const b  = budgets.find(x => x.id === id);
      if (b) openModal(b);
    }
    if (delBtn) {
      if (!confirm("Delete this budget?")) return;
      await api.delete(`/budgets/${delBtn.dataset.delete}/`);
      renderBudgets(container);
    }
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const id       = container.querySelector("#budgetId").value;
    const now      = new Date();
    const payload  = {
      categoryId: container.querySelector("#budgetCategory").value,
      amount:     parseFloat(container.querySelector("#budgetAmount").value),
      rollover:   container.querySelector("#budgetRollover").checked,
      month:      now.getMonth() + 1,
      year:       now.getFullYear(),
    };
    try {
      if (id) await api.put(`/budgets/${id}/`, payload);
      else    await api.post("/budgets/", payload);
      closeModal();
      renderBudgets(container);
    } catch (err) { alert("Could not save budget: " + err.message); }
  });
}

function progressColor(pct) {
  if (pct < 75)  return "var(--progress-green)";
  if (pct < 90)  return "var(--progress-yellow)";
  if (pct < 100) return "var(--progress-orange)";
  return "var(--progress-red)";
}

function renderList(budgets) {
  if (!budgets.length) return `
    <li class="empty-state">
      <div class="empty-state__icon">${icon("budgets")}</div>
      No budgets set — add one to start tracking
    </li>`;
  return budgets.map(b => {
    const spent  = parseFloat(b.spent  || 0);
    const amount = parseFloat(b.amount || 0);
    const pct    = amount > 0 ? Math.min((spent / amount) * 100, 100) : 0;
    const over   = spent > amount;
    return `
      <li class="budget-item">
        <div class="budget-item__header">
          <span>${b.categoryId}</span>
          <div style="display:flex;gap:.5rem;align-items:center">
            <span>${fmt(spent)} / ${fmt(amount)}</span>
            <button class="icon-btn" data-edit="${b.id}" aria-label="Edit budget">${icon("edit")}</button>
            <button class="icon-btn" data-delete="${b.id}" aria-label="Delete budget">${icon("delete")}</button>
          </div>
        </div>
        <div class="progress-bar">
          <div class="progress-bar__fill" style="width:${pct}%; background:${progressColor(pct)}"></div>
        </div>
        <div class="budget-item__remaining ${over ? 'over' : ''}">
          ${over ? `⚠️ Over by ${fmt(spent - amount)}` : `${fmt(amount - spent)} remaining`}
          ${b.rollover ? ' · rollover on' : ''}
        </div>
      </li>`;
  }).join("");
}
