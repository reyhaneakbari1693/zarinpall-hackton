from fastapi import APIRouter, Depends

from backend.auth.security import require_merchant
from backend.database.connection import get_db

router = APIRouter(prefix="/api", tags=["traceability"])

FORMULAS = {
    "QRY_FAILED_SESSION_LAST_PSP": "جمع مبلغ هر سشن ناموفق دقیقاً یک‌بار، بر اساس PSP آخرین تلاش بانکی",
    "QRY_ZERO_ATTEMPT_RECOVERY": "جمع مبلغ سشن‌های بدون تلاش × نرخ بازیابی مشاهده‌شده در سشن‌های چندتلاش",
    "QRY_PEAK_HOUR_ACTUAL": "جمع مبلغ سشن‌های موفق به تفکیک ساعت ایجاد سشن",
}


@router.get("/traceability/{query_id}")
def get_traceability(query_id: str, current_user: dict = Depends(require_merchant)):
    merchant_key = current_user["merchant_key"]
    db = get_db()
    try:
        if query_id == "QRY_ZERO_ATTEMPT_RECOVERY":
            count = db.execute(
                """SELECT COUNT(*) AS c FROM fact_payment_sessions s WHERE s.merchant_key=? AND s.session_status='Failed'
                   AND NOT EXISTS (SELECT 1 FROM fact_payment_attempts a WHERE a.session_key=s.session_key AND a.try_seq>0)""",
                (merchant_key,),
            ).fetchone()["c"]
            rows = db.execute(
                """SELECT s.session_key, 0 AS try_seq, s.amount, s.session_status, 'NoAttempt' AS try_status,
                          NULL AS psp_code, NULL AS issuer_bank_code, s.created_at
                   FROM fact_payment_sessions s WHERE s.merchant_key=? AND s.session_status='Failed'
                   AND NOT EXISTS (SELECT 1 FROM fact_payment_attempts a WHERE a.session_key=s.session_key AND a.try_seq>0)
                   ORDER BY s.created_at DESC LIMIT 10""", (merchant_key,)).fetchall()
        else:
            count = db.execute("SELECT COUNT(*) AS c FROM fact_payment_attempts WHERE merchant_key=?", (merchant_key,)).fetchone()["c"]
            rows = db.execute(
                """SELECT session_key, try_seq, amount, session_status, try_status, psp_code,
                          issuer_bank_code, created_at FROM fact_payment_attempts
                   WHERE merchant_key=? ORDER BY created_at DESC, try_seq DESC LIMIT 10""", (merchant_key,)).fetchall()
        return {
            "query_id": query_id, "formula": FORMULAS.get(query_id, "محاسبه پارامتری از جداول سشن و تلاش"),
            "affected_rows_count": count, "time_window": "کل بازه موجود در پایگاه داده",
            "filters_applied": {"merchant_key": merchant_key, "tenant_source": "JWT"},
            "sample_records": [dict(row) for row in rows],
        }
    finally:
        db.close()
