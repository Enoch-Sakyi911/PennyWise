from django.urls import path
from . import views

urlpatterns = [
    # Auth
    path("auth/register/", views.register, name="register"),
    path("auth/login/", views.login_view, name="login"),

    # Accounts
    path("accounts/", views.accounts_list, name="accounts-list"),
    path("accounts/<str:account_id>/", views.account_detail, name="account-detail"),

    # Transactions
    path("transactions/", views.transactions_list, name="transactions-list"),
    path("transactions/transfer/", views.transfer, name="transfer"),
    path("transactions/<str:tx_id>/", views.transaction_detail, name="transaction-detail"),

    # Categories
    path("categories/", views.categories_list, name="categories-list"),
    path("categories/<str:cat_id>/", views.category_detail, name="category-detail"),

    # Budgets
    path("budgets/", views.budgets_list, name="budgets-list"),
    path("budgets/summary/", views.budget_summary, name="budget-summary"),
    path("budgets/<str:budget_id>/", views.budget_detail, name="budget-detail"),

    # Dashboard
    path("dashboard/", views.dashboard, name="dashboard"),

    # Savings Goals
    path("goals/", views.goals_list, name="goals-list"),
    path("goals/<str:goal_id>/", views.goal_detail, name="goal-detail"),
    path("goals/<str:goal_id>/contribute/", views.goal_contribute, name="goal-contribute"),

    # Recurring Expenses
    path("recurring/", views.recurring_list, name="recurring-list"),
    path("recurring/<str:rec_id>/", views.recurring_detail, name="recurring-detail"),
    path("recurring/<str:rec_id>/mark-paid/", views.recurring_mark_paid, name="recurring-mark-paid"),
    path("recurring/<str:rec_id>/skip/", views.recurring_skip, name="recurring-skip"),

    # Net Worth
    path("networth/history/", views.networth_history, name="networth-history"),
    path("networth/snapshot/", views.networth_snapshot, name="networth-snapshot"),
    path("networth/projection/", views.networth_projection, name="networth-projection"),
    path("assets/", views.assets_list, name="assets-list"),
    path("assets/<str:asset_id>/", views.asset_detail, name="asset-detail"),
    path("liabilities/", views.liabilities_list, name="liabilities-list"),
    path("liabilities/<str:liab_id>/", views.liability_detail, name="liability-detail"),

    # Household
    path("household/invite/", views.household_invite, name="household-invite"),
    path("household/accept/", views.household_accept, name="household-accept"),
    path("household/unlink/", views.household_unlink, name="household-unlink"),
    path("household/budgets/", views.household_budgets, name="household-budgets"),
    path("household/transactions/", views.household_transactions, name="household-transactions"),
    path("household/settlement/", views.household_settlement, name="household-settlement"),
    path("household/settle/", views.household_settle, name="household-settle"),
    path("household/pending/", views.household_pending, name="household-pending"),
    path("household/status/", views.household_status, name="household-status"),

    # Export / Import
    path("export/", views.export_data, name="export"),
    path("import/", views.import_data, name="import"),

    # AI
    path("ai/chat/", views.ai_chat, name="ai-chat"),
]
