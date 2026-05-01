# PennyWise — User Stories & Feature Relationships

> Currency: Ghanaian Cedi (₵)

---

## Personas

| Persona | Description |
|---|---|
| **Kofi** | A salaried professional in Accra tracking monthly income and expenses |
| **Ama** | A small business owner managing multiple accounts and savings goals |
| **Kwame & Abena** | A couple sharing household expenses and settling balances |
| **Guest** | A first-time visitor who wants to explore the app without signing up |

---

## 1. Authentication & Onboarding

### US-01 — Sign up with email
> As a new user, I want to create an account with my email and password so that my data is saved to the cloud and accessible from any device.

**Acceptance criteria:**
- Email and password fields with inline validation
- Password show/hide toggle
- Error messages for weak password, duplicate email, invalid format
- On success, redirected to onboarding screen

### US-02 — Sign in
> As a returning user, I want to sign in with my email and password so that I can access my financial data.

**Acceptance criteria:**
- Friendly error for wrong password or unrecognised email
- Loading state on the button while Firebase authenticates

### US-03 — Continue as guest
> As a curious visitor, I want to use the app without creating an account so that I can explore features before committing.

**Acceptance criteria:**
- "Continue as guest" button on the auth screen
- App works fully in local mode; data stored on device only
- Settings page shows "Local mode — create an account for cloud sync"

### US-04 — Onboarding choice
> As a new user, I want to choose between loading sample data or starting fresh so that I can either explore a pre-filled demo or begin with my own real data.

**Acceptance criteria:**
- Shown once after first sign-in
- "Load sample data" populates transactions, budgets, and goals
- "Start fresh" opens a clean dashboard
- Choice is remembered in localStorage; screen never shown again

**Feature relationships:** US-01 → US-04 → Dashboard (US-05)

---

## 2. Dashboard

### US-05 — At-a-glance financial summary
> As Kofi, I want to see today's spending, my remaining monthly budget, and my net worth on one screen so that I can quickly assess my financial health without navigating multiple pages.

**Acceptance criteria:**
- Today's total expense spending shown in ₵
- Remaining budget with a colour-coded progress bar (green → yellow → orange → red)
- Net worth figure (positive = green, negative = red)
- Upcoming bills list (next 3 active recurring items)

### US-06 — Overdue bill banner
> As Kofi, I want to see a warning banner when I have overdue bills so that I don't miss payments.

**Acceptance criteria:**
- Banner appears at the top of every page when at least one recurring bill is past its due date
- Lists up to 2 bill names with an overflow count
- Dismissible with a close button for the current session

**Feature relationships:** Dashboard pulls data from Budgets (US-14), Recurring Bills (US-20), and Net Worth (US-26).

---

## 3. Quick Add Transaction

### US-07 — Add a transaction from anywhere
> As Kofi, I want to tap a floating button on any page to quickly log a transaction so that I can record spending in seconds without leaving what I'm doing.

**Acceptance criteria:**
- FAB (floating action button) visible on all pages
- Modal with: amount, type toggle (Expense / Income), category grid, description, account selector
- Account dropdown populated from the user's saved accounts
- Saves to the backend and refreshes the current page on success

**Feature relationships:** Requires Accounts (US-29) to populate the dropdown. Saved transactions appear in Transactions (US-09) and affect Dashboard (US-05) and Budgets (US-14).

---

## 4. Transactions

### US-08 — View all transactions
> As Ama, I want to see a full list of my transactions sorted by date so that I can review my spending history.

**Acceptance criteria:**
- List shows description, category icon, date, account name, and amount with sign (+/−/↔)
- Expenses in red, income in green, transfers neutral

### US-09 — Filter and search transactions
> As Ama, I want to filter transactions by type and category and search by description so that I can quickly find a specific record.

**Acceptance criteria:**
- Search input filters by description or category in real time
- Type dropdown: All / Expense / Income / Transfer
- Category dropdown with all default categories

### US-10 — Edit a transaction
> As Kofi, I want to edit a transaction I logged incorrectly so that my records stay accurate.

**Acceptance criteria:**
- Edit button on each transaction opens a modal pre-filled with existing values
- All fields editable: amount, type, category, description, date, account
- Saved changes reflected immediately in the list

### US-11 — Delete a transaction
> As Kofi, I want to delete a transaction that was entered by mistake so that it doesn't skew my reports.

**Acceptance criteria:**
- Delete button with a confirmation prompt
- Transaction removed from list immediately on confirmation

**Feature relationships:** Transactions feed into Budget spending totals (US-14), Dashboard today's spending (US-05), and Net Worth account balances (US-26).

---

## 5. Accounts

### US-12 — Add a bank or cash account
> As Ama, I want to add my bank accounts and cash wallet so that I can track balances across all my money.

**Acceptance criteria:**
- Account types: Checking, Savings, Cash, Credit Card, Other
- Fields: name, type, current balance, optional notes
- Each account shown as a card with balance (negative balance in red)

### US-13 — Transfer between accounts
> As Ama, I want to record a transfer between two of my accounts so that my balances stay accurate when I move money.

**Acceptance criteria:**
- Transfer button on the Accounts page opens a modal
- Select source and destination accounts, enter amount and date
- Creates a transfer-type transaction linked to both accounts

### US-13b — Edit or delete an account
> As Ama, I want to update an account's balance or name, or remove an account I no longer use.

**Acceptance criteria:**
- Edit and delete buttons on each account card
- Delete requires confirmation

**Feature relationships:** Accounts are required by Quick Add (US-07), Transactions (US-08), and Net Worth (US-26). Account balances contribute to net worth calculations.

---

## 6. Budgets

### US-14 — Set a monthly budget per category
> As Kofi, I want to set a spending limit for each category (e.g. Food, Transport) so that I know when I'm approaching my limit.

**Acceptance criteria:**
- Add budget with: category, monthly amount, optional rollover toggle
- Budget is scoped to the current month and year

### US-15 — Track budget progress
> As Kofi, I want to see how much I've spent against each budget with a visual progress bar so that I can adjust my spending before I overshoot.

**Acceptance criteria:**
- Progress bar colour: green < 75%, yellow 75–90%, orange 90–100%, red > 100%
- Shows "₵X remaining" or "⚠️ Over by ₵X"
- Rollover indicator shown when enabled

### US-16 — Budget rollover
> As Kofi, I want unused budget from last month to carry over to this month so that I'm not penalised for spending less.

**Acceptance criteria:**
- Rollover checkbox on the budget form
- Backend adds unused amount from previous month to current month's budget
- Rolled-over amount persisted so it's consistent across sessions

### US-17 — Edit or delete a budget
> As Kofi, I want to adjust or remove a budget I no longer need.

**Acceptance criteria:**
- Edit and delete buttons on each budget item
- Delete requires confirmation

**Feature relationships:** Budget spending totals are calculated from Transactions (US-08). Dashboard remaining budget (US-05) reads from budget summary. Household shared budgets (US-34) mirror this feature.

---

## 7. Savings Goals

### US-18 — Create a savings goal
> As Ama, I want to set a savings goal with a target amount and optional deadline so that I have a clear target to work towards.

**Acceptance criteria:**
- Fields: goal name, target amount (₵), optional target date
- Goal starts with ₵0 saved and "Active" status

### US-19 — Track goal progress
> As Ama, I want to see a circular progress ring showing what percentage of my goal I've saved so that I can visualise how close I am.

**Acceptance criteria:**
- SVG ring fills proportionally to saved/target ratio
- Percentage shown in the centre
- Monthly contribution needed shown when a target date is set (e.g. "~₵200/mo needed")
- "⚠️ Past due date" shown if deadline has passed

### US-20 — Add a contribution to a goal
> As Ama, I want to record a contribution to a savings goal so that my progress is updated.

**Acceptance criteria:**
- "Add Contribution" button on each active goal card
- Modal with amount and optional note
- Progress ring and amounts update immediately

### US-21 — Goal completion celebration
> As Ama, I want to see a celebration when I reach my goal so that the achievement feels rewarding.

**Acceptance criteria:**
- Celebration modal with confetti emoji and a message showing the goal name and total saved
- Goal moves to "Completed" section with completion date

**Feature relationships:** Goals are standalone but contributions could be linked to account transfers in a future phase.

---

## 8. Recurring Bills

### US-22 — Add a recurring bill
> As Kofi, I want to add my regular bills (rent, utilities, subscriptions) so that I can track what's due and when.

**Acceptance criteria:**
- Fields: name, amount (₵), category, frequency (weekly / bi-weekly / monthly / quarterly / annually), next due date, optional notes
- Bill appears in the upcoming bills list on the Dashboard

### US-23 — Mark a bill as paid
> As Kofi, I want to mark a bill as paid so that a transaction is automatically created and the due date advances.

**Acceptance criteria:**
- "Mark Paid" button opens a modal to confirm amount and date
- Creates an expense transaction in the linked category
- Updates the bill's last occurrence date

### US-24 — Skip a bill
> As Kofi, I want to skip a bill for a cycle (e.g. a one-off waiver) without deleting it so that my schedule stays intact.

**Acceptance criteria:**
- "Skip" button advances the last occurrence without creating a transaction

### US-25 — Pause and resume a bill
> As Kofi, I want to pause a recurring bill temporarily (e.g. a subscription I've cancelled) without deleting it so that I can resume it later.

**Acceptance criteria:**
- Pause button moves bill to a "Paused" section
- Resume button reactivates it
- Paused bills don't appear in the overdue banner

**Feature relationships:** Recurring bills feed the Dashboard upcoming bills widget (US-05) and the overdue banner (US-06). Marking paid creates a Transaction (US-08).

---

## 9. Net Worth

### US-26 — View net worth summary
> As Ama, I want to see my total assets, total liabilities, and net worth in one place so that I understand my overall financial position.

**Acceptance criteria:**
- Three summary cards: Net Worth, Total Assets, Total Liabilities
- Net worth positive = green, negative = red

### US-27 — Add assets and liabilities
> As Ama, I want to add non-account assets (e.g. car, property) and liabilities (e.g. loans) so that my net worth reflects my full financial picture.

**Acceptance criteria:**
- Assets: name + value (₵)
- Liabilities: name + balance owed (₵)
- Edit and delete for each item

### US-28 — Net worth history chart
> As Ama, I want to see a line chart of my net worth over the last 12 months so that I can see whether I'm growing or declining.

**Acceptance criteria:**
- SVG polyline chart with data points
- Tooltip on each point showing month/year and value
- Monthly snapshot saved automatically when the page loads

### US-29 — Net worth projection
> As Ama, I want to see a 6-month and 12-month projection based on my recent trend so that I can plan ahead.

**Acceptance criteria:**
- Projection shown when at least 2 months of history exist
- Based on average monthly change over last 3 snapshots
- Disclaimer: "Estimate only — based on average monthly change"

**Feature relationships:** Net worth = account balances (US-12) + assets (US-27) − liabilities (US-27). Dashboard net worth card (US-05) reads the same calculation.

---

## 10. Household

### US-30 — Invite a partner
> As Kwame, I want to invite Abena by email so that we can track shared household expenses together.

**Acceptance criteria:**
- Input for partner's email address
- Invite sent and stored as "pending"
- Confirmation message shown after sending

### US-31 — Accept or decline an invite
> As Abena, I want to see a pending invite when I open PennyWise and choose to accept or decline so that I control whether my account is linked.

**Acceptance criteria:**
- Pending invite screen shown instead of the empty household page
- Accept links the two accounts; decline removes the invite
- Personal accounts and budgets remain private after linking

### US-32 — View shared transactions
> As Kwame, I want to see all transactions tagged as household expenses so that we have a shared view of what we've spent together.

**Acceptance criteria:**
- Shared transactions list on the Household page
- Shows description, category, date, and amount

### US-33 — Manage shared budgets
> As Kwame and Abena, I want to set shared monthly budgets for household categories so that we both know the limits.

**Acceptance criteria:**
- Add shared budget with category and monthly amount
- Progress bar showing shared spending vs. budget

### US-34 — Settle balances
> As Abena, I want to see who owes whom and record a settlement payment so that we stay financially fair.

**Acceptance criteria:**
- Settlement balance card: "You owe ₵X" or "Your partner owes you ₵X" or "All settled up"
- Settlement form to record a payment amount
- Balance updates immediately after settlement

### US-35 — Unlink household
> As Kwame, I want to unlink the household if we no longer want to share finances so that our accounts are fully independent again.

**Acceptance criteria:**
- Unlink button with double confirmation
- Household nav item hidden after unlinking
- Shared transactions become read-only

**Feature relationships:** Household budgets mirror the Budgets feature (US-14). Shared transactions are a subset of Transactions (US-08). Settlement creates a transfer transaction (US-13).

---

## 11. Settings

### US-36 — Switch between light and dark mode
> As any user, I want to toggle between light and dark themes so that the app is comfortable to use in any lighting condition.

**Acceptance criteria:**
- Theme toggle in the sidebar and on the Settings page
- Preference persisted in localStorage
- Applied immediately without page reload

### US-37 — Export data as JSON
> As Ama, I want to export all my data as a JSON file so that I have a backup I can store safely.

**Acceptance criteria:**
- Export button downloads a dated JSON file
- Includes all collections: accounts, transactions, categories, budgets, goals, recurring, assets, liabilities

### US-38 — Import data from JSON
> As Ama, I want to import a previously exported JSON file so that I can restore my data or migrate to a new device.

**Acceptance criteria:**
- File picker accepts `.json` files only
- Two modes: Merge (add alongside existing) or Replace (delete all then import)
- Replace mode requires double confirmation
- Success message shown after import

### US-39 — View storage usage
> As any user, I want to see how much device storage the app is using so that I know if I'm approaching the limit.

**Acceptance criteria:**
- Shows used MB and approximate quota
- Progress bar with colour coding (green / yellow / red)
- Warning shown at ≥ 90% usage

### US-40 — Sign out
> As Kofi, I want to sign out of my account so that my data is not accessible on a shared device.

**Acceptance criteria:**
- Sign Out button on Settings page
- Firebase session cleared; page reloads to the auth screen

### US-41 — Clear all local data
> As any user, I want to wipe all locally stored data so that I can start completely fresh or hand the device to someone else.

**Acceptance criteria:**
- Requires two confirmation prompts
- Clears localStorage and IndexedDB
- Page reloads after clearing

---

## Feature Relationship Map

```
Auth / Onboarding
    └── Dashboard
            ├── reads: Budgets (remaining budget)
            ├── reads: Recurring Bills (upcoming bills, overdue banner)
            └── reads: Net Worth (net worth figure)

Quick Add (FAB)
    ├── requires: Accounts (dropdown)
    └── writes to: Transactions → affects Budgets, Dashboard

Transactions
    ├── feeds: Budget spending totals
    ├── feeds: Dashboard today's spending
    └── feeds: Net Worth (via account balances)

Accounts
    ├── required by: Quick Add, Transactions, Net Worth
    └── transfers create: Transactions

Budgets
    ├── reads spending from: Transactions
    ├── feeds: Dashboard remaining budget
    └── mirrored by: Household shared budgets

Savings Goals
    └── standalone (future: link contributions to Accounts)

Recurring Bills
    ├── feeds: Dashboard upcoming bills & overdue banner
    └── mark-paid creates: Transactions

Net Worth
    ├── reads: Accounts (balances)
    ├── reads: Assets & Liabilities
    └── feeds: Dashboard net worth card

Household
    ├── shared budgets mirror: Budgets
    ├── shared transactions subset of: Transactions
    └── settlement creates: Transactions (transfer type)

Settings
    ├── theme affects: entire app
    ├── export reads: all collections
    └── import writes: all collections
```

---

## Priority Matrix

| Story | Priority | Complexity | Phase |
|---|---|---|---|
| US-01 to US-04 (Auth & Onboarding) | Must have | Medium | 1 |
| US-05, US-06 (Dashboard) | Must have | Medium | 1 |
| US-07 (Quick Add) | Must have | Low | 1 |
| US-08 to US-11 (Transactions) | Must have | Medium | 1 |
| US-12, US-13 (Accounts) | Must have | Low | 1 |
| US-14 to US-17 (Budgets) | Must have | Medium | 2 |
| US-18 to US-21 (Goals) | Should have | Medium | 2 |
| US-22 to US-25 (Recurring Bills) | Should have | Medium | 2 |
| US-26 to US-29 (Net Worth) | Should have | High | 3 |
| US-30 to US-35 (Household) | Nice to have | High | 3 |
| US-36 to US-41 (Settings) | Must have | Low | 1–2 |
