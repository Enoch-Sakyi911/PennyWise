from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from firebase_admin import auth as firebase_auth
from .firebase import get_db
import uuid
from datetime import datetime
import os


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _uid(request):
    return request.user.uid

def _now():
    return datetime.utcnow().isoformat()

def _doc_to_dict(doc):
    d = doc.to_dict()
    d["id"] = doc.id
    return d


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

@api_view(["POST"])
@permission_classes([AllowAny])
@authentication_classes([])
def register(request):
    email = request.data.get("email")
    password = request.data.get("password")
    display_name = request.data.get("displayName", "")
    if not email or not password:
        return Response({"error": "email and password required"}, status=400)
    try:
        user = firebase_auth.create_user(email=email, password=password, display_name=display_name)
        db = get_db()
        db.collection("users").document(user.uid).set({
            "email": email,
            "displayName": display_name,
            "createdAt": _now(),
            "syncEnabled": True,
        })
        return Response({"uid": user.uid}, status=201)
    except Exception as e:
        return Response({"error": str(e)}, status=400)


@api_view(["POST"])
@permission_classes([AllowAny])
@authentication_classes([])
def login_view(request):
    # Token verification happens client-side via Firebase SDK.
    # This endpoint is a placeholder for any server-side session logic.
    return Response({"detail": "Use Firebase client SDK to obtain an ID token."})


# ---------------------------------------------------------------------------
# Accounts
# ---------------------------------------------------------------------------

@api_view(["GET", "POST"])
def accounts_list(request):
    db = get_db()
    uid = _uid(request)
    if request.method == "GET":
        docs = db.collection("accounts").where("userId", "==", uid).stream()
        return Response([_doc_to_dict(d) for d in docs])
    data = {
        "name":    request.data.get("name", ""),
        "type":    request.data.get("type", "Other"),
        "balance": float(request.data.get("balance", 0)),
        "notes":   request.data.get("notes", ""),
        "userId":  uid,
        "createdAt": _now(),
    }
    ref = db.collection("accounts").document()
    ref.set(data)
    return Response({"id": ref.id, **data}, status=201)


@api_view(["GET", "PUT", "DELETE"])
def account_detail(request, account_id):
    db = get_db()
    ref = db.collection("accounts").document(account_id)
    if request.method == "GET":
        doc = ref.get()
        return Response(_doc_to_dict(doc)) if doc.exists else Response(status=404)
    if request.method == "PUT":
        ref.update(request.data)
        return Response({"id": account_id, **request.data})
    ref.delete()
    return Response(status=204)


# ---------------------------------------------------------------------------
# Transactions
# ---------------------------------------------------------------------------

@api_view(["GET", "POST"])
def transactions_list(request):
    db = get_db()
    uid = _uid(request)
    if request.method == "GET":
        docs = db.collection("transactions").where("userId", "==", uid).stream()
        txs  = [_doc_to_dict(d) for d in docs]
        txs.sort(key=lambda t: t.get("date", ""), reverse=True)
        return Response(txs)
    data = {
        "type":        request.data.get("type", "expense"),
        "amount":      float(request.data.get("amount", 0)),
        "categoryId":  request.data.get("categoryId", ""),
        "description": request.data.get("description", ""),
        "accountId":   request.data.get("accountId") or None,
        "date":        request.data.get("date", datetime.utcnow().date().isoformat()),
        "userId":      uid,
        "createdAt":   _now(),
        "updatedAt":   _now(),
    }
    ref = db.collection("transactions").document()
    ref.set(data)
    return Response({"id": ref.id, **data}, status=201)


@api_view(["GET", "PUT", "DELETE"])
def transaction_detail(request, tx_id):
    db = get_db()
    ref = db.collection("transactions").document(tx_id)
    if request.method == "GET":
        doc = ref.get()
        return Response(_doc_to_dict(doc)) if doc.exists else Response(status=404)
    if request.method == "PUT":
        request.data["updatedAt"] = _now()
        ref.update(request.data)
        return Response({"id": tx_id, **request.data})
    ref.delete()
    return Response(status=204)


@api_view(["POST"])
def transfer(request):
    db = get_db()
    uid = _uid(request)
    data = dict(request.data)
    data.update({"userId": uid, "type": "transfer", "createdAt": _now(), "updatedAt": _now()})
    ref = db.collection("transactions").document()
    ref.set(data)
    return Response({"id": ref.id, **data}, status=201)


# ---------------------------------------------------------------------------
# Categories
# ---------------------------------------------------------------------------

@api_view(["GET", "POST"])
def categories_list(request):
    db = get_db()
    uid = _uid(request)
    if request.method == "GET":
        docs = db.collection("categories").where("userId", "==", uid).stream()
        return Response([_doc_to_dict(d) for d in docs])
    data = dict(request.data)
    data.update({"userId": uid, "isSystem": False})
    ref = db.collection("categories").document()
    ref.set(data)
    return Response({"id": ref.id, **data}, status=201)


@api_view(["PUT", "DELETE"])
def category_detail(request, cat_id):
    db = get_db()
    ref = db.collection("categories").document(cat_id)
    if request.method == "PUT":
        ref.update(request.data)
        return Response({"id": cat_id, **request.data})
    ref.delete()
    return Response(status=204)


# ---------------------------------------------------------------------------
# Budgets
# ---------------------------------------------------------------------------

@api_view(["GET", "POST"])
def budgets_list(request):
    db = get_db()
    uid = _uid(request)
    if request.method == "GET":
        docs = db.collection("budgets").where("userId", "==", uid).stream()
        return Response([_doc_to_dict(d) for d in docs])
    data = {
        "categoryId": request.data.get("categoryId", ""),
        "amount":     float(request.data.get("amount", 0)),
        "rollover":   bool(request.data.get("rollover", False)),
        "month":      int(request.data.get("month", datetime.utcnow().month)),
        "year":       int(request.data.get("year",  datetime.utcnow().year)),
        "userId":     uid,
    }
    ref = db.collection("budgets").document()
    ref.set(data)
    return Response({"id": ref.id, **data}, status=201)


@api_view(["PUT", "DELETE"])
def budget_detail(request, budget_id):
    db = get_db()
    ref = db.collection("budgets").document(budget_id)
    if request.method == "PUT":
        ref.update(request.data)
        return Response({"id": budget_id, **request.data})
    ref.delete()
    return Response(status=204)


@api_view(["GET"])
def budget_summary(request):
    db = get_db()
    uid = _uid(request)
    now = datetime.utcnow()

    month_start    = f"{now.year}-{now.month:02d}-01"
    next_month_num = now.month + 1 if now.month < 12 else 1
    next_month_yr  = now.year if now.month < 12 else now.year + 1
    next_month_start = f"{next_month_yr}-{next_month_num:02d}-01"

    budgets = [_doc_to_dict(d) for d in
               db.collection("budgets").where("userId", "==", uid).stream()]
    budgets = [b for b in budgets if b.get("month") == now.month and b.get("year") == now.year]

    # Fetch ALL user transactions, filter in Python to avoid composite index requirement
    all_txs = [d.to_dict() for d in
               db.collection("transactions").where("userId", "==", uid).stream()]

    month_expenses = [
        t for t in all_txs
        if t.get("type") == "expense"
        and month_start <= (t.get("date") or "") < next_month_start
    ]

    spent_by_cat = {}
    for tx in month_expenses:
        cat = tx.get("categoryId", "")
        spent_by_cat[cat] = spent_by_cat.get(cat, 0.0) + float(tx.get("amount", 0))

    for b in budgets:
        b["spent"] = spent_by_cat.get(b.get("categoryId", ""), 0.0)

        if not b.get("rollover"):
            continue
        prev_month = now.month - 1 if now.month > 1 else 12
        prev_year  = now.year if now.month > 1 else now.year - 1
        prev_start = f"{prev_year}-{prev_month:02d}-01"
        prev_end   = f"{now.year}-{now.month:02d}-01"
        prev_spent = sum(
            float(t.get("amount", 0)) for t in all_txs
            if t.get("type") == "expense"
            and t.get("categoryId") == b.get("categoryId")
            and prev_start <= (t.get("date") or "") < prev_end
        )
        prev_budgets = [t for t in
                        db.collection("budgets").where("userId", "==", uid).stream()
                        if t.to_dict().get("categoryId") == b.get("categoryId")
                        and t.to_dict().get("month") == prev_month
                        and t.to_dict().get("year") == prev_year]
        for prev in prev_budgets:
            unused = float(prev.to_dict().get("amount", 0)) - prev_spent
            if unused > 0:
                b["amount"] = float(b.get("amount", 0)) + unused
            break

    return Response(budgets)


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------

@api_view(["GET"])
def dashboard(request):
    db = get_db()
    uid = _uid(request)
    today = datetime.utcnow().date().isoformat()

    # Today's transactions
    today_txs = [_doc_to_dict(d) for d in
                 db.collection("transactions").where("userId", "==", uid)
                 .where("date", "==", today).stream()]
    today_total = sum(float(t.get("amount", 0)) for t in today_txs if t.get("type") == "expense")

    # Upcoming bills (next 7 days) — simplified: return first 3
    bills = [_doc_to_dict(d) for d in
             db.collection("recurringExpenses").where("userId", "==", uid)
             .where("isActive", "==", True).limit(3).stream()]

    # Net worth
    accounts = [_doc_to_dict(d) for d in
                db.collection("accounts").where("userId", "==", uid).stream()]
    assets = [_doc_to_dict(d) for d in
              db.collection("assets").where("userId", "==", uid).stream()]
    liabilities = [_doc_to_dict(d) for d in
                   db.collection("liabilities").where("userId", "==", uid).stream()]

    net_worth = (
        sum(float(a.get("balance", 0)) for a in accounts) +
        sum(float(a.get("value", 0)) for a in assets) -
        sum(float(l.get("balance", 0)) for l in liabilities)
    )

    return Response({
        "todaySpending": today_total,
        "upcomingBills": bills,
        "netWorth": net_worth,
    })


# ---------------------------------------------------------------------------
# Savings Goals
# ---------------------------------------------------------------------------

@api_view(["GET", "POST"])
def goals_list(request):
    db = get_db()
    uid = _uid(request)
    if request.method == "GET":
        docs = db.collection("savingsGoals").where("userId", "==", uid).stream()
        return Response([_doc_to_dict(d) for d in docs])
    data = {
        "name":         request.data.get("name", ""),
        "targetAmount": float(request.data.get("targetAmount", 0)),
        "targetDate":   request.data.get("targetDate") or None,
        "savedAmount":  0.0,
        "status":       "Active",
        "userId":       uid,
        "createdAt":    _now(),
    }
    ref = db.collection("savingsGoals").document()
    ref.set(data)
    return Response({"id": ref.id, **data}, status=201)


@api_view(["GET", "PUT", "DELETE"])
def goal_detail(request, goal_id):
    db = get_db()
    ref = db.collection("savingsGoals").document(goal_id)
    if request.method == "GET":
        doc = ref.get()
        return Response(_doc_to_dict(doc)) if doc.exists else Response(status=404)
    if request.method == "PUT":
        ref.update(request.data)
        return Response({"id": goal_id, **request.data})
    ref.delete()
    return Response(status=204)


@api_view(["POST"])
def goal_contribute(request, goal_id):
    db = get_db()
    ref = db.collection("savingsGoals").document(goal_id)
    doc = ref.get()
    if not doc.exists:
        return Response(status=404)
    goal = doc.to_dict()
    amount = float(request.data.get("amount", 0))
    new_saved = float(goal.get("savedAmount", 0)) + amount
    updates = {"savedAmount": new_saved}
    if new_saved >= float(goal.get("targetAmount", 0)):
        updates["status"] = "Completed"
        updates["completedAt"] = _now()
    ref.update(updates)
    return Response({"id": goal_id, "savedAmount": new_saved})


# ---------------------------------------------------------------------------
# Recurring Expenses
# ---------------------------------------------------------------------------

@api_view(["GET", "POST"])
def recurring_list(request):
    db = get_db()
    uid = _uid(request)
    if request.method == "GET":
        docs = db.collection("recurringExpenses").where("userId", "==", uid).stream()
        return Response([_doc_to_dict(d) for d in docs])
    data = {
        "name":        request.data.get("name", ""),
        "amount":      float(request.data.get("amount", 0)),
        "categoryId":  request.data.get("categoryId", ""),
        "frequency":   request.data.get("frequency", "monthly"),
        "nextDueDate": request.data.get("nextDueDate", ""),
        "notes":       request.data.get("notes", ""),
        "userId":      uid,
        "isActive":    True,
    }
    ref = db.collection("recurringExpenses").document()
    ref.set(data)
    return Response({"id": ref.id, **data}, status=201)


@api_view(["GET", "PUT", "DELETE"])
def recurring_detail(request, rec_id):
    db = get_db()
    ref = db.collection("recurringExpenses").document(rec_id)
    if request.method == "GET":
        doc = ref.get()
        return Response(_doc_to_dict(doc)) if doc.exists else Response(status=404)
    if request.method == "PUT":
        ref.update(request.data)
        return Response({"id": rec_id, **request.data})
    ref.delete()
    return Response(status=204)


@api_view(["POST"])
def recurring_mark_paid(request, rec_id):
    db = get_db()
    uid = _uid(request)
    ref = db.collection("recurringExpenses").document(rec_id)
    doc = ref.get()
    if not doc.exists:
        return Response(status=404)
    rec = doc.to_dict()
    # Create a transaction for this payment
    tx_data = {
        "userId": uid,
        "type": "expense",
        "amount": request.data.get("amount", rec.get("amount")),
        "date": request.data.get("date", datetime.utcnow().date().isoformat()),
        "categoryId": rec.get("categoryId"),
        "accountId": rec.get("accountId"),
        "description": rec.get("name"),
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    tx_ref = db.collection("transactions").document()
    tx_ref.set(tx_data)
    ref.update({"lastOccurrence": tx_data["date"]})
    return Response({"transactionId": tx_ref.id}, status=201)


@api_view(["POST"])
def recurring_skip(request, rec_id):
    db = get_db()
    ref = db.collection("recurringExpenses").document(rec_id)
    ref.update({"lastOccurrence": datetime.utcnow().date().isoformat()})
    return Response({"detail": "Skipped."})


# ---------------------------------------------------------------------------
# Net Worth
# ---------------------------------------------------------------------------

@api_view(["GET", "POST"])
def assets_list(request):
    db = get_db()
    uid = _uid(request)
    if request.method == "GET":
        docs = db.collection("assets").where("userId", "==", uid).stream()
        return Response([_doc_to_dict(d) for d in docs])
    data = dict(request.data)
    data.update({"userId": uid, "updatedAt": _now()})
    ref = db.collection("assets").document()
    ref.set(data)
    return Response({"id": ref.id, **data}, status=201)


@api_view(["PUT", "DELETE"])
def asset_detail(request, asset_id):
    db = get_db()
    ref = db.collection("assets").document(asset_id)
    if request.method == "PUT":
        data = dict(request.data)
        data["updatedAt"] = _now()
        ref.update(data)
        return Response({"id": asset_id, **data})
    ref.delete()
    return Response(status=204)


@api_view(["GET", "POST"])
def liabilities_list(request):
    db = get_db()
    uid = _uid(request)
    if request.method == "GET":
        docs = db.collection("liabilities").where("userId", "==", uid).stream()
        return Response([_doc_to_dict(d) for d in docs])
    data = dict(request.data)
    data.update({"userId": uid, "updatedAt": _now()})
    ref = db.collection("liabilities").document()
    ref.set(data)
    return Response({"id": ref.id, **data}, status=201)


@api_view(["PUT", "DELETE"])
def liability_detail(request, liab_id):
    db = get_db()
    ref = db.collection("liabilities").document(liab_id)
    if request.method == "PUT":
        data = dict(request.data)
        data["updatedAt"] = _now()
        ref.update(data)
        return Response({"id": liab_id, **data})
    ref.delete()
    return Response(status=204)


@api_view(["GET"])
def networth_history(request):
    db = get_db()
    uid = _uid(request)
    docs = db.collection("networthSnapshots").where("userId", "==", uid).stream()
    snaps = [_doc_to_dict(d) for d in docs]
    snaps.sort(key=lambda s: (s.get("year", 0), s.get("month", 0)))
    return Response(snaps)


@api_view(["POST"])
def networth_snapshot(request):
    """
    Save or update the net worth snapshot for the current month.
    Called automatically by the frontend when the net worth page loads.
    """
    db = get_db()
    uid = _uid(request)
    now = datetime.utcnow()

    # Calculate current net worth from live data
    accounts    = list(db.collection("accounts").where("userId", "==", uid).stream())
    assets      = list(db.collection("assets").where("userId", "==", uid).stream())
    liabilities = list(db.collection("liabilities").where("userId", "==", uid).stream())

    net_worth = (
        sum(float(d.to_dict().get("balance", 0)) for d in accounts) +
        sum(float(d.to_dict().get("value",   0)) for d in assets) -
        sum(float(d.to_dict().get("balance", 0)) for d in liabilities)
    )

    # Upsert: one snapshot per user per month
    snap_id = f"{uid}_{now.year}_{now.month:02d}"
    db.collection("networthSnapshots").document(snap_id).set({
        "userId":    uid,
        "year":      now.year,
        "month":     now.month,
        "value":     net_worth,
        "updatedAt": _now(),
    })
    return Response({"value": net_worth, "month": now.month, "year": now.year})


@api_view(["GET"])
def networth_projection(request):
    db = get_db()
    uid = _uid(request)
    docs = db.collection("networthSnapshots").where("userId", "==", uid).stream()
    snaps = [_doc_to_dict(d) for d in docs]
    snaps.sort(key=lambda s: (s.get("year", 0), s.get("month", 0)), reverse=True)
    snapshots = snaps[:3]
    if len(snapshots) < 2:
        return Response({"projection6m": None, "projection12m": None})
    values = [float(s.get("value", 0)) for s in reversed(snapshots)]
    avg_change = (values[-1] - values[0]) / (len(values) - 1)
    current = values[-1]
    return Response({
        "projection6m": current + avg_change * 6,
        "projection12m": current + avg_change * 12,
    })


# ---------------------------------------------------------------------------
# Household
# ---------------------------------------------------------------------------

@api_view(["POST"])
def household_invite(request):
    db = get_db()
    uid = _uid(request)
    target_email = request.data.get("email")
    if not target_email:
        return Response({"error": "email required"}, status=400)
    ref = db.collection("householdLinks").document()
    ref.set({"initiatorId": uid, "targetEmail": target_email, "status": "pending", "createdAt": _now()})
    return Response({"id": ref.id}, status=201)


@api_view(["GET"])
def household_status(request):
    """Return the current user's active household link, or pending invites sent to their email."""
    db = get_db()
    uid = _uid(request)
    user_email = getattr(request.user, "email", "") or ""

    docs = db.collection("householdLinks").where("status", "==", "active").stream()
    for doc in docs:
        d = doc.to_dict()
        if d.get("initiatorId") == uid or d.get("user2Id") == uid:
            return Response({"status": "active", "linkId": doc.id, **d})

    pending = db.collection("householdLinks").where("status", "==", "pending") \
                .where("targetEmail", "==", user_email).stream()
    for doc in pending:
        d = doc.to_dict()
        return Response({"status": "pending_invite", "linkId": doc.id, **d})

    return Response({"status": "none"})


@api_view(["GET"])
def household_pending(request):
    """Return pending invites the current user has sent."""
    db = get_db()
    uid = _uid(request)
    docs = db.collection("householdLinks").where("initiatorId", "==", uid) \
             .where("status", "==", "pending").stream()
    return Response([_doc_to_dict(d) for d in docs])


@api_view(["POST"])
def household_accept(request):
    db = get_db()
    uid = _uid(request)
    link_id = request.data.get("linkId")
    ref = db.collection("householdLinks").document(link_id)
    ref.update({"user2Id": uid, "status": "active"})
    return Response({"detail": "Linked."})


@api_view(["DELETE"])
def household_unlink(request):
    db = get_db()
    uid = _uid(request)
    docs = db.collection("householdLinks").where("status", "==", "active").stream()
    for doc in docs:
        d = doc.to_dict()
        if d.get("initiatorId") == uid or d.get("user2Id") == uid:
            doc.reference.update({"status": "unlinked"})
    return Response(status=204)


@api_view(["GET", "POST"])
def household_budgets(request):
    db = get_db()
    uid = _uid(request)
    if request.method == "GET":
        docs = db.collection("householdBudgets").where("memberIds", "array_contains", uid).stream()
        return Response([_doc_to_dict(d) for d in docs])
    data = dict(request.data)
    data.update({"createdBy": uid, "createdAt": _now()})
    ref = db.collection("householdBudgets").document()
    ref.set(data)
    return Response({"id": ref.id, **data}, status=201)


@api_view(["GET"])
def household_transactions(request):
    db = get_db()
    uid = _uid(request)
    docs = (db.collection("transactions")
            .where("householdMemberIds", "array_contains", uid)
            .where("isHousehold", "==", True)
            .order_by("date", direction="DESCENDING").stream())
    return Response([_doc_to_dict(d) for d in docs])


@api_view(["GET"])
def household_settlement(request):
    db = get_db()
    uid = _uid(request)
    docs = db.collection("householdLinks").where("status", "==", "active").stream()
    for doc in docs:
        d = doc.to_dict()
        if d.get("initiatorId") == uid or d.get("user2Id") == uid:
            return Response({"linkId": doc.id, "settlementBalance": d.get("settlementBalance", 0)})
    return Response({"settlementBalance": 0})


@api_view(["POST"])
def household_settle(request):
    """Record a settlement payment and update the balance on the householdLink."""
    db = get_db()
    uid = _uid(request)
    amount = float(request.data.get("amount", 0))

    docs = db.collection("householdLinks").where("status", "==", "active").stream()
    for doc in docs:
        d = doc.to_dict()
        if d.get("initiatorId") == uid or d.get("user2Id") == uid:
            current = float(d.get("settlementBalance", 0))
            # Positive balance means user2 owes initiator; paying reduces it
            new_balance = current - amount
            doc.reference.update({"settlementBalance": new_balance})

            # Also log a transfer transaction for the record
            tx_data = {
                "userId": uid,
                "type": "transfer",
                "amount": amount,
                "date": request.data.get("date", datetime.utcnow().date().isoformat()),
                "categoryId": "Uncategorized",
                "description": "Household settlement payment",
                "isHousehold": True,
                "createdAt": _now(),
                "updatedAt": _now(),
            }
            db.collection("transactions").document().set(tx_data)
            return Response({"linkId": doc.id, "settlementBalance": new_balance}, status=201)

    return Response({"error": "No active household link found."}, status=404)


# ---------------------------------------------------------------------------
# Export / Import
# ---------------------------------------------------------------------------

@api_view(["GET"])
def export_data(request):
    db = get_db()
    uid = _uid(request)
    collections = ["accounts", "transactions", "categories", "budgets",
                   "savingsGoals", "recurringExpenses", "assets", "liabilities"]
    export = {}
    for col in collections:
        export[col] = [_doc_to_dict(d) for d in
                       db.collection(col).where("userId", "==", uid).stream()]
    return Response(export)


@api_view(["POST"])
def import_data(request):
    db = get_db()
    uid = _uid(request)
    payload = request.data
    mode    = payload.get("mode", "merge")   # "merge" or "replace"
    data    = payload.get("data", payload)   # support both {data:..., mode:...} and raw

    COLLECTIONS = ["accounts", "transactions", "categories", "budgets",
                   "savingsGoals", "recurringExpenses", "assets", "liabilities"]

    # Replace mode: delete all existing user docs first
    if mode == "replace":
        batch = db.batch()
        for col in COLLECTIONS:
            docs = db.collection(col).where("userId", "==", uid).stream()
            for doc in docs:
                batch.delete(doc.reference)
        batch.commit()

    # Import records
    batch = db.batch()
    count = 0
    for col in COLLECTIONS:
        records = data.get(col, [])
        for record in records:
            record = dict(record)
            record["userId"] = uid  # always enforce ownership
            doc_id = record.get("id", str(uuid.uuid4()))
            ref = db.collection(col).document(doc_id)
            if mode == "merge":
                batch.set(ref, record, merge=True)
            else:
                batch.set(ref, record)
            count += 1
            # Firestore batch limit is 500 writes
            if count % 499 == 0:
                batch.commit()
                batch = db.batch()

    batch.commit()
    return Response({"detail": f"Import complete. {count} records processed.", "mode": mode})


# ---------------------------------------------------------------------------
# PennyWise AI — Financial Advisor (Groq)
# ---------------------------------------------------------------------------

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL   = "llama-3.3-70b-versatile"

SYSTEM_PROMPT = """You are PennyWise AI, a friendly and knowledgeable personal finance advisor \
for Ghanaian users. You speak clearly and practically. All monetary values are in Ghanaian Cedis (₵).

Your role:
- Analyse the user's financial data (transactions, budgets, goals, accounts) provided in context
- Give specific, actionable advice based on their actual numbers
- Help with budgeting, saving, debt management, and financial planning
- Explain financial concepts in simple terms
- Be encouraging but honest about overspending or risky patterns

Rules:
- Always reference the user's real data when it is provided
- Never make up numbers that aren't in the context
- Keep responses concise (under 300 words unless a detailed breakdown is requested)
- Use ₵ for all currency amounts
- Do not give investment advice on specific stocks or crypto
"""


def _build_financial_context(uid, db):
    """Fetch a snapshot of the user's finances to inject into the AI prompt."""
    now = datetime.utcnow()
    month_start = f"{now.year}-{now.month:02d}-01"
    next_m = now.month + 1 if now.month < 12 else 1
    next_y = now.year if now.month < 12 else now.year + 1
    next_month_start = f"{next_y}-{next_m:02d}-01"

    try:
        # Accounts
        accounts = [d.to_dict() for d in
                    db.collection("accounts").where("userId", "==", uid).stream()]
        total_balance = sum(float(a.get("balance", 0)) for a in accounts)

        # This month's transactions
        all_txs = [d.to_dict() for d in
                   db.collection("transactions").where("userId", "==", uid).stream()]
        month_txs = [t for t in all_txs
                     if month_start <= (t.get("date") or "") < next_month_start]
        income  = sum(float(t.get("amount", 0)) for t in month_txs if t.get("type") == "income")
        expense = sum(float(t.get("amount", 0)) for t in month_txs if t.get("type") == "expense")

        # Spending by category this month
        cat_spend = {}
        for t in month_txs:
            if t.get("type") == "expense":
                c = t.get("categoryId", "Other")
                cat_spend[c] = cat_spend.get(c, 0) + float(t.get("amount", 0))
        top_cats = sorted(cat_spend.items(), key=lambda x: x[1], reverse=True)[:5]

        # Budgets
        budgets = [d.to_dict() for d in
                   db.collection("budgets").where("userId", "==", uid).stream()]
        budgets = [b for b in budgets
                   if b.get("month") == now.month and b.get("year") == now.year]
        budget_lines = []
        for b in budgets:
            spent = cat_spend.get(b.get("categoryId", ""), 0)
            budget_lines.append(
                "  {}: spent GHS{:.2f} of GHS{:.2f}".format(
                    b.get("categoryId", ""), spent, float(b.get("amount", 0)))
            )

        # Goals
        goals = [d.to_dict() for d in
                 db.collection("savingsGoals").where("userId", "==", uid).stream()]
        active_goals = [g for g in goals if g.get("status") == "Active"]

        # Overdue bills
        today = now.date().isoformat()
        bills = [d.to_dict() for d in
                 db.collection("recurringExpenses").where("userId", "==", uid).stream()]
        overdue = [b for b in bills
                   if b.get("isActive") and (b.get("nextDueDate") or "") < today]

        acct_summary = ", ".join(
            "{} (GHS{:.2f})".format(a.get("name", ""), float(a.get("balance", 0)))
            for a in accounts
        ) or "none"

        lines = [
            "=== User Financial Snapshot ({}) ===".format(now.strftime("%B %Y")),
            "Total account balance: GHS{:.2f}".format(total_balance),
            "Accounts: {}".format(acct_summary),
            "This month income:  GHS{:.2f}".format(income),
            "This month expense: GHS{:.2f}".format(expense),
            "Net this month: GHS{:.2f}".format(income - expense),
            "",
            "Top spending categories this month:",
        ]
        for cat, amt in top_cats:
            lines.append("  {}: GHS{:.2f}".format(cat, amt))

        if budget_lines:
            lines.append("\nBudget status:")
            lines.extend(budget_lines)

        if active_goals:
            lines.append("\nActive savings goals:")
            for g in active_goals:
                saved  = float(g.get("savedAmount", 0))
                target = float(g.get("targetAmount", 1))
                pct    = min(saved / target * 100, 100)
                lines.append("  {}: GHS{:.2f} / GHS{:.2f} ({:.0f}%)".format(
                    g.get("name", ""), saved, target, pct))

        if overdue:
            lines.append("\nOverdue bills ({}):".format(len(overdue)))
            for b in overdue:
                lines.append("  {}: GHS{:.2f} (due {})".format(
                    b.get("name", ""), float(b.get("amount", 0)), b.get("nextDueDate", "")))

        return "\n".join(lines)

    except Exception as e:
        return f"(Financial context unavailable: {e})"


@api_view(["POST"])
@permission_classes([AllowAny])
@authentication_classes([])
def ai_chat(request):
    api_key = os.getenv("GROQ_API_KEY", "")
    if not api_key:
        return Response({"error": "AI service not configured."}, status=503)

    user_message = (request.data.get("message") or "").strip()
    history      = request.data.get("history", [])

    if not user_message:
        return Response({"error": "message is required"}, status=400)

    # Build financial context if user is authenticated
    financial_ctx = ""
    try:
        from .authentication import FirebaseAuthentication
        auth_result = FirebaseAuthentication().authenticate(request)
        if auth_result:
            user_obj = auth_result[0]
            db = get_db()
            financial_ctx = _build_financial_context(user_obj.uid, db)
    except Exception:
        pass

    system_content = SYSTEM_PROMPT
    if financial_ctx:
        system_content += "\n\n" + financial_ctx

    messages = [{"role": "system", "content": system_content}]
    for turn in history[-10:]:
        if turn.get("role") in ("user", "assistant") and turn.get("content"):
            messages.append({"role": turn["role"], "content": turn["content"]})
    messages.append({"role": "user", "content": user_message})

    try:
        from groq import Groq
        client = Groq(api_key=api_key)
        completion = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=messages,
            max_tokens=512,
            temperature=0.7,
        )
        reply = completion.choices[0].message.content
        return Response({"reply": reply})
    except Exception as e:
        return Response({"error": str(e)}, status=502)
