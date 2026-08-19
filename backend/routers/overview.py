from fastapi import APIRouter
from backend.database.connection import get_db, format_irr, format_toman
from backend.services.analytics import get_merchant_opportunities

router = APIRouter(prefix="/api", tags=["overview"])


@router.get("/overview")
def get_overview(merchant_key: str = "M145"):
    db = get_db()
    try:
        row = db.execute("""
            SELECT COUNT(DISTINCT session_key) as total_sessions,
                   COUNT(DISTINCT CASE WHEN session_status='Verified' THEN session_key END) as verified_sessions,
                   SUM(amount) as total_gmv,
                   SUM(CASE WHEN session_status='Verified' THEN amount ELSE 0 END) as verified_gmv,
                   SUM(adjusted_fee) as total_fee
            FROM fact_payment_sessions WHERE merchant_key=?
        """, (merchant_key,)).fetchone()

        total = row["total_sessions"] or 0
        verified = row["verified_sessions"] or 0
        conv_rate = round((verified / total) * 100, 1) if total > 0 else 0
        verified_gmv = row["verified_gmv"] or 0
        total_gmv = row["total_gmv"] or 0
        lost = max(0, total_gmv - verified_gmv)

        opportunities = get_merchant_opportunities(merchant_key)

        return {
            "merchant_key": merchant_key,
            "kpis": {
                "total_sessions": total,
                "verified_sessions": verified,
                "failed_sessions": max(0, total - verified),
                "conversion_rate_percent": conv_rate,
                "verified_gmv_irr": verified_gmv,
                "verified_gmv_formatted": format_irr(verified_gmv),
                "verified_gmv_toman": format_toman(verified_gmv),
                "lost_gmv_irr": lost,
                "lost_gmv_formatted": format_irr(lost),
                "total_adjusted_fee_index": row["total_fee"] or 0,
            },
            "top_opportunities": opportunities[:5],
        }
    except Exception as e:
        return {"error": str(e)}
    finally:
        db.close()
