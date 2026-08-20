from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
from backend.database.connection import get_db

router = APIRouter(prefix="/api", tags=["profile"])

# In-memory storage for merchant overrides
PROFILE_OVERRIDES: Dict[str, Dict[str, Any]] = {}

class ProfileUpdateRequest(BaseModel):
    merchant_key: str = "M145"
    merchant_name: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    settlement_iban: Optional[str] = None
    settlement_bank: Optional[str] = None
    auto_settlement: Optional[bool] = True
    notifications_sms: Optional[bool] = True
    notifications_email: Optional[bool] = True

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

        overrides = PROFILE_OVERRIDES.get(merchant_key, {})

        return {
            "merchant_key": merchant_key,
            "merchant_name": overrides.get("merchant_name", f"فروشگاه رسمی پذیرنده {merchant_key}"),
            "contact_email": overrides.get("contact_email", f"info@{merchant_key.lower()}-shop.ir"),
            "contact_phone": overrides.get("contact_phone", "09123456789"),
            "terminal_key": row["terminal_key"] if row else "T318",
            "category_id": row["category_id"] if row else "48160002",
            "category_title": row["category_title"] if row else "ارائه دهنده خدمات اینترنت",
            "settlement_iban": overrides.get("settlement_iban", "IR820540102880001892019283"),
            "settlement_bank": overrides.get("settlement_bank", "بانک پاسارگاد"),
            "fee_tier": "پذیرنده طلایی (کارمزد اختصاصی ۰.۰۱٪)",
            "kyc_status": "تأیید هویت کامل (سطح ۳ تجاری)",
            "auto_settlement": overrides.get("auto_settlement", True),
            "notifications_sms": overrides.get("notifications_sms", True),
            "notifications_email": overrides.get("notifications_email", True),
            "role": "MERCHANT",
        }
    except Exception as e:
        return {"error": str(e)}
    finally:
        db.close()

@router.put("/profile")
def update_user_profile(req: ProfileUpdateRequest):
    m_key = req.merchant_key or "M145"
    if m_key not in PROFILE_OVERRIDES:
        PROFILE_OVERRIDES[m_key] = {}
    
    if req.merchant_name:
        PROFILE_OVERRIDES[m_key]["merchant_name"] = req.merchant_name
    if req.contact_email:
        PROFILE_OVERRIDES[m_key]["contact_email"] = req.contact_email
    if req.contact_phone:
        PROFILE_OVERRIDES[m_key]["contact_phone"] = req.contact_phone
    if req.settlement_iban:
        PROFILE_OVERRIDES[m_key]["settlement_iban"] = req.settlement_iban
    if req.settlement_bank:
        PROFILE_OVERRIDES[m_key]["settlement_bank"] = req.settlement_bank
    if req.auto_settlement is not None:
        PROFILE_OVERRIDES[m_key]["auto_settlement"] = req.auto_settlement
    if req.notifications_sms is not None:
        PROFILE_OVERRIDES[m_key]["notifications_sms"] = req.notifications_sms
    if req.notifications_email is not None:
        PROFILE_OVERRIDES[m_key]["notifications_email"] = req.notifications_email

    return {
        "status": "success",
        "message": "اطلاعات حساب کاربری با موفقیت به‌روزرسانی شد.",
        "profile": get_user_profile(m_key)
    }
