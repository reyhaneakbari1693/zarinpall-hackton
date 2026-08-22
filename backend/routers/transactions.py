from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query

from backend.auth.security import require_admin, require_merchant
from backend.database.connection import format_irr, get_db

router = APIRouter(tags=["transactions"])
ALLOWED_STATUSES = {"Verified", "Failed", "Paid", "Reversed"}
ALLOWED_TRY_STATUSES = {"Verified", "Failed", "InBank", "NoAttempt", "Paid", "Reversed"}


def _mask_card(value: Optional[str]) -> Optional[str]:
    if not value:
        return None
    if len(value) <= 8:
        return value[:2] + "***" + value[-2:]
    return value[:4] + "••••" + value[-4:]


def _list_transactions(
    merchant_key: Optional[str], search: Optional[str], status: Optional[str], try_status: Optional[str],
    psp_code: Optional[str], min_amount: Optional[int], max_amount: Optional[int],
    start_date: Optional[str], end_date: Optional[str], page: int, limit: int,
) -> dict:
    where = ["1=1"]
    params: list[object] = []
    if merchant_key:
        where.append("s.merchant_key=?")
        params.append(merchant_key)
    if search:
        clean = search.strip()[:64]
        if clean.isdigit():
            where.append("s.session_key=?")
            params.append(int(clean))
        else:
            escaped = clean.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            where.append("(s.merchant_key LIKE ? ESCAPE '\\' OR s.terminal_key LIKE ? ESCAPE '\\')")
            params.extend([f"%{escaped}%", f"%{escaped}%"])
    if status in ALLOWED_STATUSES:
        where.append("s.session_status=?")
        params.append(status)
    if try_status in ALLOWED_TRY_STATUSES:
        where.append("EXISTS (SELECT 1 FROM fact_payment_attempts ax WHERE ax.session_key=s.session_key AND ax.try_status=?)")
        params.append(try_status)
    if psp_code:
        where.append("EXISTS (SELECT 1 FROM fact_payment_attempts ap WHERE ap.session_key=s.session_key AND ap.psp_code=?)")
        params.append(psp_code[:32])
    if min_amount is not None:
        where.append("s.amount>=?")
        params.append(min_amount)
    if max_amount is not None:
        where.append("s.amount<=?")
        params.append(max_amount)
    if start_date:
        where.append("s.created_at>=?")
        params.append(start_date[:10])
    if end_date:
        where.append("s.created_at<date(?, '+1 day')")
        params.append(end_date[:10])
    where_sql = " AND ".join(where)
    db = get_db()
    try:
        total = db.execute(f"SELECT COUNT(*) AS c FROM fact_payment_sessions s WHERE {where_sql}", params).fetchone()["c"]
        offset = (page - 1) * limit
        rows = db.execute(
            f"""WITH selected AS (
                  SELECT s.* FROM fact_payment_sessions s WHERE {where_sql}
                  ORDER BY s.created_at DESC, s.session_key DESC LIMIT ? OFFSET ?)
                SELECT selected.*,
                       (SELECT COUNT(*) FROM fact_payment_attempts a WHERE a.session_key=selected.session_key AND a.merchant_key=selected.merchant_key AND a.try_seq>0) AS actual_attempts,
                       (SELECT a.try_seq FROM fact_payment_attempts a WHERE a.session_key=selected.session_key AND a.merchant_key=selected.merchant_key ORDER BY a.try_seq DESC LIMIT 1) AS last_try_seq,
                       (SELECT a.try_status FROM fact_payment_attempts a WHERE a.session_key=selected.session_key AND a.merchant_key=selected.merchant_key ORDER BY a.try_seq DESC LIMIT 1) AS last_try_status,
                       (SELECT a.psp_code FROM fact_payment_attempts a WHERE a.session_key=selected.session_key AND a.merchant_key=selected.merchant_key ORDER BY a.try_seq DESC LIMIT 1) AS last_psp_code,
                       (SELECT a.issuer_bank_code FROM fact_payment_attempts a WHERE a.session_key=selected.session_key AND a.merchant_key=selected.merchant_key ORDER BY a.try_seq DESC LIMIT 1) AS issuer_bank_code,
                       (SELECT a.switch_response_code FROM fact_payment_attempts a WHERE a.session_key=selected.session_key AND a.merchant_key=selected.merchant_key ORDER BY a.try_seq DESC LIMIT 1) AS switch_response_code
                FROM selected ORDER BY selected.created_at DESC, selected.session_key DESC""",
            (*params, limit, offset),
        ).fetchall()
        items = []
        for row in rows:
            items.append({
                "session_key": str(row["session_key"]), "merchant_key": row["merchant_key"],
                "terminal_key": row["terminal_key"], "category_title": row["category_title"],
                "amount_irr": row["amount"], "amount_formatted": format_irr(row["amount"]),
                "session_status": row["session_status"], "created_at": row["created_at"],
                "verified_at": row["verified_at"], "attempts_count": row["actual_attempts"],
                "last_try_seq": row["last_try_seq"], "last_try_status": row["last_try_status"] or "NoAttempt",
                "psp_code": row["last_psp_code"], "issuer_bank_code": row["issuer_bank_code"],
                "switch_response_code": row["switch_response_code"], "payer_card_key_masked": _mask_card(row["payer_card_key"]),
            })
        return {"items": items, "pagination": {"page": page, "limit": limit, "total": total, "total_pages": max(1, (total + limit - 1) // limit)}}
    finally:
        db.close()


@router.get("/api/transactions")
def merchant_transactions(
    search: Optional[str] = Query(None, max_length=64), status: Optional[str] = None,
    try_status: Optional[str] = None, psp_code: Optional[str] = Query(None, max_length=32),
    min_amount: Optional[int] = Query(None, ge=0), max_amount: Optional[int] = Query(None, ge=0),
    start_date: Optional[str] = None, end_date: Optional[str] = None,
    page: int = Query(1, ge=1), limit: int = Query(25, ge=1, le=100),
    current_user: dict = Depends(require_merchant),
):
    return _list_transactions(current_user["merchant_key"], search, status, try_status, psp_code, min_amount, max_amount, start_date, end_date, page, limit)


@router.get("/api/admin/transactions")
def admin_transactions(
    merchant_key: Optional[str] = Query(None, max_length=64), search: Optional[str] = Query(None, max_length=64),
    status: Optional[str] = None, try_status: Optional[str] = None, psp_code: Optional[str] = Query(None, max_length=32),
    min_amount: Optional[int] = Query(None, ge=0), max_amount: Optional[int] = Query(None, ge=0),
    start_date: Optional[str] = None, end_date: Optional[str] = None,
    page: int = Query(1, ge=1), limit: int = Query(25, ge=1, le=100),
    _admin: dict = Depends(require_admin),
):
    return _list_transactions(merchant_key, search, status, try_status, psp_code, min_amount, max_amount, start_date, end_date, page, limit)
