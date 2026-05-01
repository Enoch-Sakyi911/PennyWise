import { api } from "../api.js";
import { fmt, fmtDate } from "../utils.js";
import { icons } from "../icons.js";

const CIRCUMFERENCE = 2 * Math.PI * 37;

export async function renderGoals(container) {
  container.innerHTML = `<p class="empty-state">Loading…</p>`;
  let goals = [];
  try { goals = await api.get("/goals/"); } catch {}

  const active    = goals.filter(g => g.status === "Active");
  const completed = goals.filter(g => g.status === "Completed");

  container.innerHTML = `
    <div class="page-header">
      <h1>Savings Goals</h1>
      <button class="btn btn--primary" id="addGoalBtn">${icons.add} New Goal</button>
    </div>

    <div class="goals-grid" id="goalsGrid">
      ${active.length ? active.map(g => renderGoalCard(g)).join("") : emptyState()}
    </div>

    ${completed.length ? `
      <h2 style="margin:1.5rem 0 .75rem;font-size:1rem;color:var(--color-text-muted)">Completed Goals</h2>
      <div class="goals-grid">
        ${completed.map(g => renderGoalCard(g)).join("")}
      </div>` : ""}

    <!-- New Goal Modal -->
    <div class="modal-overlay hidden" id="goalModal" role="dialog" aria-modal="true" aria-labelledby="goalModalTitle">
      <div class="modal">
        <h2 class="modal__title" id="goalModalTitle">New Goal</h2>
        <form id="goalForm" novalidate>
          <div class="form-group">
            <label for="goalName">Goal Name</label>
            <input type="text" id="goalName" placeholder="e.g. New Laptop" required />
          </div>
          <div class="form-group">
            <label for="goalTarget">Target Amount</label>
            <input type="number" id="goalTarget" inputmode="decimal" placeholder="0.00" min="1" required />
          </div>
          <div class="form-group">
            <label for="goalDate">Target Date <span class="optional">(optional)</span></label>
            <input type="date" id="goalDate" />
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="goalModalCancel">Cancel</button>
            <button type="submit" class="btn btn--primary">Create Goal</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Contribute Modal -->
    <div class="modal-overlay hidden" id="contributeModal" role="dialog" aria-modal="true" aria-labelledby="contributeTitle">
      <div class="modal">
        <h2 class="modal__title" id="contributeTitle">Add Contribution</h2>
        <form id="contributeForm" novalidate>
          <input type="hidden" id="contributeGoalId" />
          <div class="form-group">
            <label for="contributeAmount">Amount</label>
            <input type="number" id="contributeAmount" inputmode="decimal" placeholder="0.00" min="0.01" required />
          </div>
          <div class="form-group">
            <label for="contributeNote">Note <span class="optional">(optional)</span></label>
            <input type="text" id="contributeNote" placeholder="e.g. Monthly transfer" />
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="contributeCancel">Cancel</button>
            <button type="submit" class="btn btn--primary">Add</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Celebration Modal -->
    <div class="modal-overlay hidden" id="celebrateModal" role="dialog" aria-modal="true" aria-labelledby="celebrateTitle">
      <div class="modal modal--celebration">
        <div class="confetti" aria-hidden="true">${icons.celebrate}</div>
        <h2 id="celebrateTitle">Goal Reached!</h2>
        <p id="celebrateMsg"></p>
        <button class="btn btn--primary" id="celebrateClose" style="margin-top:1rem">${icons.check} Awesome!</button>
      </div>
    </div>
  `;

  // --- New Goal ---
  const goalModal  = container.querySelector("#goalModal");
  const goalForm   = container.querySelector("#goalForm");
  container.querySelector("#addGoalBtn").addEventListener("click", () => {
    goalForm.reset();
    goalModal.classList.remove("hidden");
    container.querySelector("#goalName").focus();
  });
  container.querySelector("#goalModalCancel").addEventListener("click", () => goalModal.classList.add("hidden"));
  goalModal.addEventListener("click", e => { if (e.target === goalModal) goalModal.classList.add("hidden"); });

  goalForm.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      await api.post("/goals/", {
        name:         container.querySelector("#goalName").value,
        targetAmount: parseFloat(container.querySelector("#goalTarget").value),
        targetDate:   container.querySelector("#goalDate").value || null,
      });
      goalModal.classList.add("hidden");
      renderGoals(container);
    } catch (err) { alert("Could not create goal: " + err.message); }
  });

  // --- Contribute ---
  const contribModal  = container.querySelector("#contributeModal");
  const contribForm   = container.querySelector("#contributeForm");
  container.querySelector("#contributeCancel").addEventListener("click", () => contribModal.classList.add("hidden"));
  contribModal.addEventListener("click", e => { if (e.target === contribModal) contribModal.classList.add("hidden"); });

  container.querySelector("#goalsGrid").addEventListener("click", e => {
    const btn = e.target.closest("[data-contribute]");
    if (!btn) return;
    container.querySelector("#contributeGoalId").value = btn.dataset.contribute;
    contribForm.reset();
    contribModal.classList.remove("hidden");
    container.querySelector("#contributeAmount").focus();
  });

  contribForm.addEventListener("submit", async e => {
    e.preventDefault();
    const id     = container.querySelector("#contributeGoalId").value;
    const amount = parseFloat(container.querySelector("#contributeAmount").value);
    try {
      const result = await api.post(`/goals/${id}/contribute/`, { amount });
      contribModal.classList.add("hidden");
      // Check if goal just completed
      if (result.status === "Completed" || result.savedAmount >= result.targetAmount) {
        const goal = goals.find(g => g.id === id);
        container.querySelector("#celebrateMsg").textContent =
          `You saved ${fmt(result.savedAmount)} and reached your "${goal?.name}" goal!`;
        container.querySelector("#celebrateModal").classList.remove("hidden");
      }
      renderGoals(container);
    } catch (err) { alert("Could not add contribution: " + err.message); }
  });

  container.querySelector("#celebrateClose").addEventListener("click", () => {
    container.querySelector("#celebrateModal").classList.add("hidden");
  });
}

function renderGoalCard(g) {
  const saved  = parseFloat(g.savedAmount  || 0);
  const target = parseFloat(g.targetAmount || 1);
  const pct    = Math.min((saved / target) * 100, 100);
  const offset = CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE;
  const done   = g.status === "Completed";

  return `
    <div class="card goal-card">
      <div class="goal-card__circle">
        <svg viewBox="0 0 90 90" width="90" height="90" aria-hidden="true">
          <circle class="goal-card__circle-bg" cx="45" cy="45" r="37"/>
          <circle class="goal-card__circle-fill" cx="45" cy="45" r="37"
            stroke="${done ? 'var(--progress-green)' : 'var(--color-primary)'}"
            stroke-dasharray="${CIRCUMFERENCE}"
            stroke-dashoffset="${offset}"/>
        </svg>
        <div class="goal-card__pct">${Math.round(pct)}%</div>
      </div>
      <div class="goal-card__name">${g.name}</div>
      <div class="goal-card__amounts">${fmt(saved)} of ${fmt(target)}</div>
      <div class="goal-card__status ${statusClass(g)}">
        ${done ? icons.check : (statusClass(g) === 'behind' ? icons.warning : '')}
        ${statusLabel(g)}
      </div>
      ${!done ? `
        <button class="btn btn--ghost" style="margin-top:.75rem;font-size:.85rem;width:100%"
          data-contribute="${g.id}">${icons.add} Add Contribution</button>` : ""}
      ${g.completedAt ? `<div style="font-size:.75rem;color:var(--color-text-muted);margin-top:.35rem">Completed ${fmtDate(g.completedAt)}</div>` : ""}
    </div>`;
}

function statusLabel(g) {
  if (g.status === "Completed") return "Completed";
  if (!g.targetDate) return "";
  const daysLeft   = Math.ceil((new Date(g.targetDate) - Date.now()) / 86400000);
  if (daysLeft <= 0) return "Past due date";
  const monthsLeft = daysLeft / 30;
  const remaining  = parseFloat(g.targetAmount) - parseFloat(g.savedAmount || 0);
  const needed     = remaining / monthsLeft;
  if (needed <= 0) return "On track";
  return `~${fmt(needed)}/mo needed`;
}

function statusClass(g) {
  if (g.status === "Completed") return "on-track";
  if (!g.targetDate) return "";
  const daysLeft = Math.ceil((new Date(g.targetDate) - Date.now()) / 86400000);
  return daysLeft <= 0 ? "behind" : "on-track";
}

function emptyState() {
  return `<div class="empty-state" style="grid-column:1/-1">
    <div class="empty-state__icon">${icons.goals}</div>No goals yet — create one to start saving
  </div>`;
}
