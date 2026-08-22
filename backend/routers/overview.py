from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from backend.auth.security import require_merchant
from backend.database.connection import format_irr, format_toman, get_db
from backend.services.analytics import get_merchant_opportunities
from backend.services.query_filters import date_clause, resolve_period_bounds

router = APIRouter(prefix="/api", tags=["overview"])


def _empty(merchant_key: str, period: str, start: Optional[str], end: Optional[str], message: str) -> dict:
    return {
        "merchant_key": merchant_key, "has_data": False, "period": period,
        "start_date": start, "end_date": end, "empty_state_message": message,
        "kpis": {
            "total_sessions": 0, "verified_sessions": 0, "failed_sessions": 0, "other_status_sessions": 0,
            "conversion_rate_percent": 0.0, "verified_gmv_irr": 0,
            "verified_gmv_formatted": "۰ ریال", "verified_gmv_toman": "۰ تومان",
            "lost_gmv_irr": 0, "lost_gmv_formatted": "۰ ریال", "total_adjusted_fee_index": 0,
        },
        "top_opportunities": [],
    }


@router.get("/overview")
def get_overview(
    period: str = Query("30d"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: dict = Depends(require_merchant),
):
    merchant_key = current_user["merchant_key"]
    db = get_db()
    try:
        try:
            start, end, label = resolve_period_bounds(db, merchant_key, period, start_date, end_date)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        if not start or not end:
            return _empty(merchant_key, period, start_date, end_date, "هنوز هیچ داده‌ای برای این پذیرنده وارد نشده است.")
        row = db.execute(
            f"""SELECT COUNT(*) AS total_sessions,
                       SUM(CASE WHEN s.session_status='Verified' THEN 1 ELSE 0 END) AS verified_sessions,
                       SUM(CASE WHEN s.session_status='Failed' THEN 1 ELSE 0 END) AS failed_sessions,
                       SUM(CASE WHEN s.session_status='Verified' THEN s.amount ELSE 0 END) AS verified_gmv,
                       SUM(CASE WHEN s.session_status='Failed' THEN s.amount ELSE 0 END) AS lost_gmv,
                       SUM(COALESCE(s.adjusted_fee, 0)) AS total_fee_index
                FROM fact_payment_sessions s
                WHERE s.merchant_key=? AND {date_clause('s')}""",
            (merchant_key, start, end),
        ).fetchone()
        total = row["total_sessions"] or 0
        if total == 0:
            return _empty(merchant_key, period, start_date, end_date, f"در {label} هیچ تراکنشی ثبت نشده است.")
        verified = row["verified_sessions"] or 0
        failed = row["failed_sessions"] or 0
        verified_gmv, lost = row["verified_gmv"] or 0, row["lost_gmv"] or 0
        return {
            "merchant_key": merchant_key, "has_data": True, "period": period,
            "start_date": start, "end_date": end, "period_label": label,
            "kpis": {
                "total_sessions": total, "verified_sessions": verified, "failed_sessions": failed,
                "other_status_sessions": max(0, total - verified - failed),
                "conversion_rate_percent": round(verified / total * 100, 2),
                "verified_gmv_irr": verified_gmv, "verified_gmv_formatted": format_irr(verified_gmv),
                "verified_gmv_toman": format_toman(verified_gmv), "lost_gmv_irr": lost,
                "lost_gmv_formatted": format_irr(lost), "total_adjusted_fee_index": row["total_fee_index"] or 0,
            },
            "top_opportunities": get_merchant_opportunities(merchant_key, period, start_date, end_date)[:5],
        }
    finally:
        db.close()
