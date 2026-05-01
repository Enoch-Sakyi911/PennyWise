import { api } from "./api.js";

const STORAGE_KEY = "pw_ai_history";
const MAX_HISTORY = 40;
let history = [];
let isOpen  = false;

const SUGGESTIONS = [
  "How am I doing with my budget this month?",
  "Where am I overspending?",
  "How can I reach my savings goals faster?",
  "Give me a summary of my finances.",
  "What bills do I have coming up?",
];

const SEND_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
const BOT_SVG  = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>`;
const CLOSE_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
const TRASH_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`;

export function initAI() {
  try {
    history = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch { history = []; }

  const widget = document.createElement("div");
  widget.id = "aiWidget";

  // FAB button
  const fab = document.createElement("button");
  fab.id = "aiFab";
  fab.className = "ai-fab";
  fab.setAttribute("aria-label", "Open PennyWise AI");
  fab.innerHTML = BOT_SVG + '<span class="ai-fab__label">AI Advisor</span>';
  widget.appendChild(fab);

  document.body.appendChild(widget);

  // Build panel separately so it's always in DOM
  const panel = document.createElement("div");
  panel.id = "aiPanel";
  panel.className = "ai-panel";
  panel.style.display = "none";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "PennyWise AI Advisor");

  panel.innerHTML =
    '<div class="ai-panel__header">' +
      '<div class="ai-panel__title">' + BOT_SVG + ' PennyWise AI</div>' +
      '<div class="ai-panel__header-actions">' +
        '<button class="ai-icon-btn" id="aiClearBtn" aria-label="Clear chat" title="Clear chat">' + TRASH_SVG + '</button>' +
        '<button class="ai-icon-btn" id="aiCloseBtn" aria-label="Close">' + CLOSE_SVG + '</button>' +
      '</div>' +
    '</div>' +
    '<div class="ai-messages" id="aiMessages" aria-live="polite"></div>' +
    '<div class="ai-suggestions" id="aiSuggestions">' +
      SUGGESTIONS.map(function(s) {
        return '<button class="ai-suggestion" data-msg="' + s.replace(/"/g, '&quot;') + '">' + s + '</button>';
      }).join('') +
    '</div>' +
    '<form class="ai-input-row" id="aiForm" novalidate>' +
      '<input type="text" id="aiInput" class="ai-input" placeholder="Ask about your finances…" autocomplete="off" maxlength="500" />' +
      '<button type="submit" class="ai-send-btn" id="aiSendBtn" aria-label="Send">' + SEND_SVG + '</button>' +
    '</form>';

  document.body.appendChild(panel);

  // Events
  fab.addEventListener("click", togglePanel);
  document.getElementById("aiCloseBtn").addEventListener("click", closePanel);
  document.getElementById("aiClearBtn").addEventListener("click", clearChat);
  document.getElementById("aiForm").addEventListener("submit", handleSubmit);
  document.getElementById("aiSuggestions").addEventListener("click", function(e) {
    const btn = e.target.closest(".ai-suggestion");
    if (btn) sendMessage(btn.dataset.msg);
  });

  renderHistory();
}

function togglePanel() { isOpen ? closePanel() : openPanel(); }

function openPanel() {
  isOpen = true;
  document.getElementById("aiPanel").style.display = "flex";
  document.getElementById("aiFab").classList.add("ai-fab--open");
  if (history.length === 0) showSuggestions();
  scrollToBottom();
  setTimeout(function() { document.getElementById("aiInput").focus(); }, 50);
}

function closePanel() {
  isOpen = false;
  document.getElementById("aiPanel").style.display = "none";
  document.getElementById("aiFab").classList.remove("ai-fab--open");
}

function clearChat() {
  history = [];
  localStorage.removeItem(STORAGE_KEY);
  document.getElementById("aiMessages").innerHTML = "";
  showSuggestions();
}

function showSuggestions() {
  const el = document.getElementById("aiSuggestions");
  if (el) el.style.display = "flex";
}
function hideSuggestions() {
  const el = document.getElementById("aiSuggestions");
  if (el) el.style.display = "none";
}

function renderHistory() {
  const container = document.getElementById("aiMessages");
  if (!container) return;
  container.innerHTML = "";
  if (history.length === 0) { showSuggestions(); return; }
  hideSuggestions();
  history.forEach(function(m) { appendBubble(m.role, m.content, false); });
  scrollToBottom();
}

function appendBubble(role, content, animate) {
  if (animate === undefined) animate = true;
  const container = document.getElementById("aiMessages");
  const div = document.createElement("div");
  div.className = "ai-bubble ai-bubble--" + role + (animate ? " ai-bubble--in" : "");
  if (role === "assistant") {
    div.innerHTML = formatMarkdown(content);
  } else {
    div.textContent = content;
  }
  container.appendChild(div);
  scrollToBottom();
  return div;
}

function formatMarkdown(text) {
  return text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\n/g, "<br>");
}

function showTyping() {
  const container = document.getElementById("aiMessages");
  const div = document.createElement("div");
  div.className = "ai-bubble ai-bubble--assistant ai-bubble--typing";
  div.id = "aiTyping";
  div.innerHTML = "<span></span><span></span><span></span>";
  container.appendChild(div);
  scrollToBottom();
}

function removeTyping() {
  const el = document.getElementById("aiTyping");
  if (el) el.remove();
}

function scrollToBottom() {
  const el = document.getElementById("aiMessages");
  if (el) el.scrollTop = el.scrollHeight;
}

function handleSubmit(e) {
  e.preventDefault();
  const input = document.getElementById("aiInput");
  const msg = input.value.trim();
  if (!msg) return;
  input.value = "";
  sendMessage(msg);
}

async function sendMessage(msg) {
  hideSuggestions();
  appendBubble("user", msg);
  history.push({ role: "user", content: msg });
  if (history.length > MAX_HISTORY) history = history.slice(-MAX_HISTORY);

  const sendBtn = document.getElementById("aiSendBtn");
  if (sendBtn) sendBtn.disabled = true;
  showTyping();

  try {
    const res = await api.post("/ai/chat/", {
      message: msg,
      history: history.slice(0, -1),
    });
    removeTyping();
    const reply = (res && res.reply) ? res.reply : "Sorry, I could not generate a response.";
    appendBubble("assistant", reply);
    history.push({ role: "assistant", content: reply });
    if (history.length > MAX_HISTORY) history = history.slice(-MAX_HISTORY);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (err) {
    removeTyping();
    appendBubble("assistant", "Sorry, something went wrong: " + err.message);
  } finally {
    if (sendBtn) sendBtn.disabled = false;
    const input = document.getElementById("aiInput");
    if (input) input.focus();
  }
}
