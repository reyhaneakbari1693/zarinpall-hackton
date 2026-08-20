from fastapi import APIRouter
from backend.database.connection import get_db

router = APIRouter(prefix="/api", tags=["profile"])

@router.get("/profile")
def get_user_profile(merchant_key: str = "M145"):
    db = get_db()
    try:
        row = db.execute("""
            SELECT terminal_key, category_id, category_title
            FROM fact_payment_sessions
            WHERE merchant_key = ?
            LIMIT 1
        """, (merchant_key,)).fetchone()

        return {
            "merchant_key": merchant_key,
            "merchant_name": f"فروشگاه پذیرنده {merchant_key}",
            "terminal_key": row["terminal_key"] if row else "TERM_77810",
            "category_id": row["category_id"] if row else "48160002",
            "category_title": row["category_title"] if row else "ارائه دهنده خدمات اینترنت",
            "settlement_iban": "IR820540102880001892019283",
            "settlement_bank": "بانک پاسارگاد",
            "fee_tier": "پذیرنده طلایی (کارمزد اختصاصی)",
            "kyc_status": "تأییدشده (سطح ۳ نقره‌ای)",
            "api_key_masked": f"zp_live_{merchant_key[:3]}****9281a",
            "role": "MERCHANT",
        }
    except Exception as e:
        return {"error": str(e)}
    finally:
        db.close()
