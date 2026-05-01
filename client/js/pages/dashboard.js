import { api } from "../api.js";
import { store } from "../store.js";
import { fmt } from "../utils.js";

export async function renderDashboard(container) {
  container.innerHTML = `<p class="empty-state">Loading dashboard…</p>`;
  try {
    const data = await api.get("/dashboard/");
    const budgets = await api.get("/budgets/summary/");
    const totalBudget = budgets.reduce((s, b) => s + parseFloat(b.amount || 0), 0);
    const totalSpent  = budgets.reduce((s, b) => s + parseFloat(b.spent  || 0), 0);
    const remaining   = totalBudget - totalSpent;
    const pct         = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0;

    container.innerHTML = `
      <div class="page-header"><h1>Dashboard</h1></div>

      <div class="dashboard-grid">
        <div class="card dashboard-card">
          <div class="card__label">Today's Spending</div>
          <div class="card__value amount--expense">${fmt(data.todaySpending)}</div>
        </div>

        <div class="card dashboard-card">
          <div class="card__label">Remaining Budget</div>
          <div class="card__value">${fmt(remaining)}</div>
          <div class="progress-bar">
            <div class="progress-bar__fill" style="width:${pct}%; background:${progressColor(pct)}"></div>
          </div>
        </div>

        <div class="card dashboard-card">
          <div class="card__label">Net Worth</div>
          <div class="card__value ${data.netWorth >= 0 ? 'card__value--up' : 'card__value--down'}">${fmt(data.netWorth)}</div>
        </div>
      </div>

      <div class="card">
        <div class="card__label">Upcoming Bills</div>
        ${renderBills(data.upcomingBills)}
      </div>
    `;
  } catch (e) {
    container.innerHTML = `<p class="empty-state">Could not load dashboard. ${e.message}</p>`;
  }
}

function progressColor(pct) {
  if (pct < 75)  return "var(--progress-green)";
  if (pct < 90)  return "var(--progress-yellow)";
  if (pct < 100) return "var(--progress-orange)";
  return "var(--progress-red)";
}

function renderBills(bills) {
  if (!bills?.length) return `<p class="empty-state" style="padding:1rem 0">No upcoming bills</p>`;
  return `<ul class="bills-list">${bills.map(b => `
    <li class="bill-item">
      <span>${b.name}</span>
      <span>${fmt(b.amount)} — ${b.nextDueDate || ""}</span>
    </li>`).join("")}</ul>`;
}
