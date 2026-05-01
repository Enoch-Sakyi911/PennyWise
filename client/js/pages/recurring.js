import { api } from "../api.js";
import { fmt, fmtDate, DEFAULT_CATEGORIES } from "../utils.js";
import { icon } from "../icons.js";

const FREQUENCIES = ["weekly", "bi-weekly", "monthly", "quarterly", "annually"];

export async function renderRecurring(container) {
  container.innerHTML = `<p class="empty-state">Loading…</p>`;
  let items = [];
  try { items = await api.get("/recurring/"); } catch {}

  const today    = new Date().toISOString().split("T")[0];
  const overdue  = items.filter(r => r.isActive && r.nextDueDate && r.nextDueDate < today);
  const upcoming = items.filter(r => r.isActive && (!r.nextDueDate || r.nextDueDate >= today));
  const paused   = items.filter(r => !r.isActive);

  container.innerHTML = `
    <div class="page-header">
      <h1>Recurring Bills</h1>
      <button class="btn btn--primary" id="addRecurringBtn">+ Add Bill</button>
    </div>

    <div class="card">
      <ul class="recurring-list" id="recurringList">
        ${[
          ...overdue.map(r  => renderItem(r, true)),
          ...upcoming.map(r => renderItem(r, false)),
          ...paused.map(r   => renderItem(r, false, true)),
        ].join("") || `<li class="empty-state"><div class="empty-state__icon">${icon("recurring")}</div>No recurring bills</li>`}
      </ul>
    </div>

    <!-- Add/Edit Modal -->
    <div class="modal-overlay hidden" id="recurringModal" role="dialog" aria-modal="true" aria-labelledby="recurringModalTitle">
      <div class="modal">
        <h2 class="modal__title" id="recurringModalTitle">Add Recurring Bill</h2>
        <form id="recurringForm" novalidate>
          <input type="hidden" id="recurringId" />
          <div class="form-group">
            <label for="recName">Name</label>
            <input type="text" id="recName" placeholder="e.g. Netflix" required />
          </div>
          <div class="form-group">
            <label for="recAmount">Amount</label>
            <input type="number" id="recAmount" inputmode="decimal" placeholder="0.00" min="0" required />
          </div>
          <div class="form-group">
            <label for="recCategory">Category</label>
            <select id="recCategory">
              ${DEFAULT_CATEGORIES.map(c => `<option value="${c.id}">${c.id}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="recFrequency">Frequency</label>
            <select id="recFrequency">
              ${FREQUENCIES.map(f => `<option value="${f}">${f.charAt(0).toUpperCase() + f.slice(1)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="recDueDate">Next Due Date</label>
            <input type="date" id="recDueDate" required />
          </div>
          <div class="form-group">
            <label for="recNotes">Notes <span class="optional">(optional)</span></label>
            <input type="text" id="recNotes" placeholder="Optional notes" />
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="recurringModalCancel">Cancel</button>
            <button type="submit" class="btn btn--primary">Save</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Mark Paid Modal -->
    <div class="modal-overlay hidden" id="markPaidModal" role="dialog" aria-modal="true" aria-labelledby="markPaidTitle">
      <div class="modal">
        <h2 class="modal__title" id="markPaidTitle">Mark as Paid</h2>
        <form id="markPaidForm" novalidate>
          <input type="hidden" id="markPaidId" />
          <div class="form-group">
            <label for="markPaidAmount">Amount Paid</label>
            <input type="number" id="markPaidAmount" inputmode="decimal" required />
          </div>
          <div class="form-group">
            <label for="markPaidDate">Date</label>
            <input type="date" id="markPaidDate" required />
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="markPaidCancel">Cancel</button>
            <button type="submit" class="btn btn--primary">Confirm</button>
          </div>
        </form>
      </div>
    </div>
  `;

  // --- Add/Edit ---
  const recModal = container.querySelector("#recurringModal");
  const recForm  = container.querySelector("#recurringForm");

  function openRecModal(item = null) {
    recForm.reset();
    container.querySelector("#recurringId").value = item?.id || "";
    container.querySelector("#recurringModalTitle").textContent = item ? "Edit Bill" : "Add Recurring Bill";
    if (item) {
      container.querySelector("#recName").value      = item.name;
      container.querySelector("#recAmount").value    = item.amount;
      container.querySelector("#recCategory").value  = item.categoryId;
      container.querySelector("#recFrequency").value = item.frequency;
      container.querySelector("#recDueDate").value   = item.nextDueDate || "";
      container.querySelector("#recNotes").value     = item.notes || "";
    } else {
      container.querySelector("#recDueDate").value = new Date().toISOString().split("T")[0];
    }
    recModal.classList.remove("hidden");
    container.querySelector("#recName").focus();
  }

  container.querySelector("#addRecurringBtn").addEventListener("click", () => openRecModal());
  container.querySelector("#recurringModalCancel").addEventListener("click", () => recModal.classList.add("hidden"));
  recModal.addEventListener("click", e => { if (e.target === recModal) recModal.classList.add("hidden"); });

  recForm.addEventListener("submit", async e => {
    e.preventDefault();
    const id = container.querySelector("#recurringId").value;
    const payload = {
      name:        container.querySelector("#recName").value,
      amount:      parseFloat(container.querySelector("#recAmount").value),
      categoryId:  container.querySelector("#recCategory").value,
      frequency:   container.querySelector("#recFrequency").value,
      nextDueDate: container.querySelector("#recDueDate").value,
      notes:       container.querySelector("#recNotes").value,
      isActive:    true,
    };
    try {
      if (id) await api.put(`/recurring/${id}/`, payload);
      else    await api.post("/recurring/", payload);
      recModal.classList.add("hidden");
      renderRecurring(container);
    } catch (err) { alert("Could not save: " + err.message); }
  });

  // --- Mark Paid ---
  const paidModal = container.querySelector("#markPaidModal");
  const paidForm  = container.querySelector("#markPaidForm");

  container.querySelector("#markPaidCancel").addEventListener("click", () => paidModal.classList.add("hidden"));
  paidModal.addEventListener("click", e => { if (e.target === paidModal) paidModal.classList.add("hidden"); });

  paidForm.addEventListener("submit", async e => {
    e.preventDefault();
    const id = container.querySelector("#markPaidId").value;
    try {
      await api.post(`/recurring/${id}/mark-paid/`, {
        amount: parseFloat(container.querySelector("#markPaidAmount").value),
        date:   container.querySelector("#markPaidDate").value,
      });
      paidModal.classList.add("hidden");
      renderRecurring(container);
    } catch (err) { alert("Could not mark paid: " + err.message); }
  });

  // --- List actions ---
  container.querySelector("#recurringList").addEventListener("click", async e => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const id   = btn.dataset.id;
    const item = items.find(r => r.id === id);

    switch (btn.dataset.action) {
      case "mark-paid":
        container.querySelector("#markPaidId").value     = id;
        container.querySelector("#markPaidAmount").value = item?.amount || "";
        container.querySelector("#markPaidDate").value   = new Date().toISOString().split("T")[0];
        paidModal.classList.remove("hidden");
        break;
      case "skip":
        await api.post(`/recurring/${id}/skip/`, {});
        renderRecurring(container);
        break;
      case "edit":
        if (item) openRecModal(item);
        break;
      case "delete":
        if (confirm(`Delete "${item?.name}"?`)) {
          await api.delete(`/recurring/${id}/`);
          renderRecurring(container);
        }
        break;
      case "pause":
        await api.put(`/recurring/${id}/`, { ...item, isActive: false });
        renderRecurring(container);
        break;
      case "resume":
        await api.put(`/recurring/${id}/`, { ...item, isActive: true });
        renderRecurring(container);
        break;
    }
  });
}

function renderItem(r, overdue, paused = false) {
  return `
    <li class="recurring-item ${overdue ? 'recurring-item--overdue' : ''} ${paused ? 'recurring-item--paused' : ''}">
      <div class="recurring-item__info">
        <div class="recurring-item__name">${r.name} ${overdue ? '⚠️' : ''} ${paused ? '⏸' : ''}</div>
        <div class="recurring-item__meta">
          ${fmt(r.amount)} · ${r.frequency} · Due ${fmtDate(r.nextDueDate)}
        </div>
      </div>
      <div class="recurring-item__actions">
        ${!paused ? `
          <button class="btn btn--primary" style="font-size:.8rem;padding:.35rem .7rem"
            data-action="mark-paid" data-id="${r.id}">Mark Paid</button>
          <button class="btn btn--ghost" style="font-size:.8rem;padding:.35rem .7rem"
            data-action="skip" data-id="${r.id}">Skip</button>
          <button class="icon-btn" data-action="pause" data-id="${r.id}" aria-label="Pause">${icon("pause")}</button>
        ` : `
          <button class="btn btn--ghost" style="font-size:.8rem;padding:.35rem .7rem"
            data-action="resume" data-id="${r.id}">Resume</button>
        `}
        <button class="icon-btn" data-action="edit"   data-id="${r.id}" aria-label="Edit">${icon("edit")}</button>
        <button class="icon-btn" data-action="delete" data-id="${r.id}" aria-label="Delete">${icon("delete")}</button>
      </div>
    </li>`;
}
