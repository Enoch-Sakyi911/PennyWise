import { api } from "./api.js";
import { store } from "./store.js";
import { DEFAULT_CATEGORIES } from "./utils.js";
import { icon } from "./icons.js";

const overlay  = document.getElementById("quickAddOverlay");
const form     = document.getElementById("quickAddForm");
const catGrid  = document.getElementById("qa-categories");
const accountSel = document.getElementById("qa-account");

let selectedType     = "expense";
let selectedCategory = null;

export function initQuickAdd(onSaved) {
  // Populate categories
  catGrid.innerHTML = DEFAULT_CATEGORIES.map(c => `
    <button type="button" class="cat-btn" data-cat="${c.id}" aria-label="${c.id}">
      ${icon(c.icon, "cat-btn__icon")}
      <span>${c.id}</span>
    </button>`).join("");

  catGrid.addEventListener("click", e => {
    const btn = e.target.closest(".cat-btn");
    if (!btn) return;
    catGrid.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selectedCategory = btn.dataset.cat;
  });

  // Type toggle
  document.querySelectorAll(".type-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".type-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      selectedType = btn.dataset.type;
    });
  });

  // Open / close
  document.getElementById("fabBtn").addEventListener("click", openModal);
  document.getElementById("quickAddCancel").addEventListener("click", closeModal);
  overlay.addEventListener("click", e => { if (e.target === overlay) closeModal(); });

  // Submit
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const amount = parseFloat(form.amount.value);
    if (!amount || !selectedCategory) {
      alert("Please enter an amount and select a category.");
      return;
    }
    try {
      await api.post("/transactions/", {
        type: selectedType,
        amount,
        categoryId: selectedCategory,
        description: form.description.value || "",
        accountId: accountSel.value || null,
        date: new Date().toISOString().split("T")[0],
      });
      closeModal();
      onSaved?.();
    } catch (err) {
      alert("Could not save: " + err.message);
    }
  });
}

async function openModal() {
  // Populate accounts
  try {
    const accounts = await api.get("/accounts/");
    accountSel.innerHTML = accounts.map(a => `<option value="${a.id}">${a.name}</option>`).join("");
  } catch { accountSel.innerHTML = `<option value="">No accounts</option>`; }

  form.reset();
  selectedCategory = null;
  catGrid.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("active"));
  overlay.classList.remove("hidden");
  document.getElementById("qa-amount").focus();
}

function closeModal() {
  overlay.classList.add("hidden");
}
