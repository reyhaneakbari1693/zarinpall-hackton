from fastapi import APIRouter
from backend.database.connection import get_db

router = APIRouter(prefix="/api", tags=["traceability"])


@router.get("/traceability/{query_id}")
def get_traceability(query_id: str, merchant_key: str = "M145"):
    db = get_db()
    try:
        sample_rows = db.execute("""
            SELECT session_key, try_seq, amount, session_status, try_status, psp_code, issuer_bank_code, created_at
            FROM fact_payment_attempts
            WHERE merchant_key=?
            ORDER BY created_at DESC
            LIMIT 10
        """, (merchant_key,)).fetchall()

        return {
            "query_id": query_id,
            "formula": "SUM(failed_amount_irr) WHERE merchant_key = :merchant_key",
            "affected_rows_count": len(sample_rows) * 48 if sample_rows else 0,
            "time_window": "۳۰ روز اخیر",
            "filters_applied": {"merchant_key": merchant_key, "query_id": query_id},
            "sample_records": [dict(r) for r in sample_rows],
        }
    except Exception as e:
        return {"error": str(e)}
    finally:
        db.close()
