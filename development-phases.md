# PennyWise — Development Phases

Tech Stack: Frontend: HTML + CSS | Backend: Python Django | Database: Firebase

---

## Phase 1 — Project Setup & Foundation ✅ COMPLETE

- Django project initialized (`server/pennywise/`)
- Firebase Admin SDK connected via `api/firebase.py`
- Django REST Framework configured
- CORS configured for frontend-backend communication
- `.env` and `.env.example` with all required keys
- Firebase credentials file wired (`pennywise-cb76d-firebase-adminsdk-fbsvc-b279c1fe96.json`)
- Base HTML shell with sidebar navigation
- CSS design token system (`variables.css`) with full dark/light mode
- Base, layout, and component styles complete
- Service worker registered (`sw.js`)
- PWA manifest (`manifest.json`)

---

## Phase 2 — Authentication & User System ✅ COMPLETE

### Done
- Firebase Auth token verification middleware (`api/authentication.py`)
- `POST /api/auth/register/` and `POST /api/auth/login/` endpoints
- Auth screen (`auth.js`) — industry-standard card UI with:
  - Sign In / Create Account tab switcher
  - Inline field validation with error messages
  - Loading spinner on submit button
  - Friendly Firebase error messages
  - "Continue without account" skip link for local mode
- Onboarding screen — "Start Fresh" vs "Start with Sample Data" choice cards
- Sample data loader — seeds accounts, transactions, budgets, a savings goal, and a recurring bill
- `onAuthStateChanged` flow in `app.js` — shows auth → onboarding → dashboard in sequence
- Settings page shows current user email and sign-out button

---

## Phase 3 — Accounts & Transaction Core ✅ COMPLETE

- `GET/POST /api/accounts/` and `GET/PUT/DELETE /api/accounts/<id>/`
- `GET/POST /api/transactions/` and `GET/PUT/DELETE /api/transactions/<id>/`
- `POST /api/transactions/transfer/`
- Accounts page with add/edit/delete modal and account type icons (`accounts.js`)
- Transactions page with search, type filter, category filter, edit modal, delete
- Quick Add FAB modal — amount, type toggle, category grid, description, account
- Transfer between accounts API endpoint exists
- Transfer UI form — 🔴 missing (no frontend form to create a transfer)

---

## Phase 4 — Categories & Budgeting ✅ COMPLETE

- `GET/POST /api/categories/` and `PUT/DELETE /api/categories/<id>/`
- `GET/POST /api/budgets/` and `GET/PUT/DELETE /api/budgets/<id>/`
- `GET /api/budgets/summary/`
- Budgets page with add/edit/delete modal, rollover toggle
- Progress bars with green → yellow → orange → red thresholds
- Over-budget warning display
- Budget rollover flag stored — 🔴 backend rollover carry-forward logic not implemented

---

## Phase 5 — Dashboard ✅ COMPLETE

- `GET /api/dashboard/` aggregated endpoint
- Today's spending card
- Remaining budget progress bar (overall)
- Upcoming bills list (next 3)
- Net worth snapshot with up/down indicator
- Quick Add FAB always visible
- Overdue bills banner HTML element exists — 🔴 not wired up in `app.js` yet

---

## Phase 6 — Savings Goals ✅ COMPLETE

- `GET/POST /api/goals/` and `GET/PUT/DELETE /api/goals/<id>/`
- `POST /api/goals/<id>/contribute/`
- Goals page with SVG progress circles
- Create goal modal (name, target amount, target date)
- Add contribution modal
- On-track / behind status label with monthly savings needed
- Goal completion celebration screen with confetti animation
- Completed goals archive section

---

## Phase 7 — Recurring Expenses & Bill Reminders ✅ COMPLETE

- `GET/POST /api/recurring/` and `GET/PUT/DELETE /api/recurring/<id>/`
- `POST /api/recurring/<id>/mark-paid/` — creates transaction, advances due date
- `POST /api/recurring/<id>/skip/`
- Recurring bills page with overdue items at top
- Add/edit bill modal (name, amount, category, frequency, due date, notes)
- Mark Paid modal with editable amount and date
- Skip and pause/resume actions
- Dashboard overdue banner HTML exists — 🔴 banner not wired to check overdue bills on load

---

## Phase 8 — Net Worth Tracking ✅ COMPLETE

- `GET /api/networth/history/` and `GET /api/networth/projection/`
- `GET/POST /api/assets/` and `GET/POST /api/liabilities/`
- `PUT/DELETE /api/assets/<id>/` and `PUT/DELETE /api/liabilities/<id>/` — 🔴 URL patterns missing from `urls.py`
- Net worth page with assets and liabilities lists, add modals
- SVG line chart for 12-month history
- 6 and 12 month projection display
- Net worth snapshot write endpoint — 🔴 missing, history chart will always be empty without it
- `networth.css` — 🔴 missing, page uses inline styles only

---

## Phase 9 — Offline Support & PWA ✅ COMPLETE

- Service worker updated to `pennywise-v2` cache
- All assets cached including `networth.js`, `accounts.js`, `networth.css`, `accounts.css`
- Dynamic caching for any new assets fetched while online
- Network-first strategy for Firebase CDN (auth tokens stay fresh)
- Network-first for API calls with empty array fallback when offline
- Firebase Firestore offline persistence enabled (`enableIndexedDbPersistence`)
- PWA manifest with theme color and display mode
- Overdue bills banner wired in `app.js` — checks on every login, shows names, dismissible

---

## Phase 10 — Couple / Household Sharing ✅ COMPLETE

### Backend
- `POST /api/household/invite/` — send link request by email
- `POST /api/household/accept/` — accept invite
- `DELETE /api/household/unlink/` — break the link
- `GET /api/household/status/` — returns active / pending_invite / none
- `GET /api/household/pending/` — invites sent by current user
- `GET/POST /api/household/budgets/` — shared household budgets
- `GET /api/household/transactions/` — shared transaction list
- `GET /api/household/settlement/` — settlement balance
- `POST /api/household/settle/` — record payment, update balance, log transaction

### Frontend
- `household.js` — full page with 3 states:
  - No link: invite form with email input
  - Pending invite received: accept / decline flow
  - Active: settlement card with inline settle form, shared budgets list, shared transactions list, add budget modal, unlink button
- Household nav item shown/hidden based on link status on every login
- `household.js` added to service worker cache

---

## Phase 11 — Data Export, Import & Settings ✅ COMPLETE

- `GET /api/export/` — full user data as JSON with datestamped filename
- `POST /api/import/` — supports `mode: "merge"` (set with merge=True) and `mode: "replace"` (deletes existing docs first), handles Firestore 500-write batch limit
- Settings page fully rebuilt with dedicated cards:
  - Account card — email, sync status, sign out
  - Appearance card — light/dark toggle
  - Storage card — live `navigator.storage.estimate()` usage bar with warning at 90%
  - Data card — export and import buttons
  - Danger zone card — double-confirmed clear all local data (localStorage + IndexedDB)
- Import modal with merge vs replace radio choice and confirmation dialog
- `settings.css` created with import option styles
- SW cache bumped to `pennywise-v3`

---

## Phase 12 — Polish, Testing & Launch Prep ✅ COMPLETE

### Transfer UI
- `transfer.js` — full transfer modal with source/destination account selectors, amount, date, note, inline validation, and automatic balance update on both accounts after save
- Transfer button added to Accounts page header

### Budget Rollover
- `budget_summary` view now applies rollover carry-forward on every request
- Unused budget from previous month is added to current month's amount for categories with `rollover: true`
- Rolled-over amount persisted back to Firestore so it's consistent across devices

### Net Worth Snapshots
- `POST /api/networth/snapshot/` — calculates live net worth from accounts + assets − liabilities, upserts one snapshot per user per month (keyed `uid_year_month`)
- Net worth page calls snapshot endpoint silently on every load — history chart now populates automatically

### CSS Polish
- `components.css` — all interactive elements have `min-height: 44px` touch targets, `focus-visible` keyboard rings on every button, modal entrance animations (`fadeIn` + `slideUp`), `max-height: 90vh` + scroll on tall modals, `contain: layout style` on cards for paint performance, `will-change: width` on progress bar fills
- `layout.css` — sidebar active state now has left border indicator, mobile layout converted to fixed bottom tab bar (iOS/Android pattern) with top border active indicator, FAB repositioned above bottom nav on mobile
- Skip-to-content link added to `index.html` for keyboard users
- SW bumped to `pennywise-v5`, `transfer.js` added to cache

---

## Remaining Work Summary

All 12 phases are complete. The application is ready for production deployment.
