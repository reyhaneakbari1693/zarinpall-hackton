from typing import Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from backend.auth.security import require_merchant
from backend.database.connection import get_db

router = APIRouter(prefix="/api", tags=["profile"])


class ProfileUpdateRequest(BaseModel):
    merchant_name: Optional[str] = Field(None, max_length=160)
    contact_email: Optional[str] = Field(None, max_length=254)
    contact_phone: Optional[str] = Field(None, max_length=24)
    settlement_iban: Optional[str] = Field(None, max_length=34)
    settlement_bank: Optional[str] = Field(None, max_length=100)
    auto_settlement: bool = True
    notifications_sms: bool = True
    notifications_email: bool = True


def _profile(merchant_key: str) -> dict:
    db = get_db()
    try:
        base = db.execute(
            "SELECT terminal_key, category_id, category_title FROM fact_payment_sessions WHERE merchant_key=? LIMIT 1",
            (merchant_key,),
        ).fetchone()
        saved = db.execute("SELECT * FROM merchant_profiles WHERE merchant_key=?", (merchant_key,)).fetchone()
        return {
            "merchant_key": merchant_key,
            "merchant_name": saved["merchant_name"] if saved else None,
            "contact_email": saved["contact_email"] if saved else None,
            "contact_phone": saved["contact_phone"] if saved else None,
            "terminal_key": base["terminal_key"] if base else None,
            "category_id": base["category_id"] if base else None,
            "category_title": base["category_title"] if base else None,
            "settlement_iban": saved["settlement_iban"] if saved else None,
            "settlement_bank": saved["settlement_bank"] if saved else None,
            "auto_settlement": bool(saved["auto_settlement"]) if saved else True,
            "notifications_sms": bool(saved["notifications_sms"]) if saved else True,
            "notifications_email": bool(saved["notifications_email"]) if saved else True,
            "profile_completed": saved is not None,
            "role": "MERCHANT",
        }
    finally:
        db.close()


@router.get("/profile")
def get_user_profile(current_user: dict = Depends(require_merchant)):
    return _profile(current_user["merchant_key"])


@router.put("/profile")
def update_user_profile(req: ProfileUpdateRequest, current_user: dict = Depends(require_merchant)):
    merchant_key = current_user["merchant_key"]
    db = get_db()
    try:
        db.execute(
            """INSERT INTO merchant_profiles (
                   merchant_key, merchant_name, contact_email, contact_phone, settlement_iban, settlement_bank,
                   auto_settlement, notifications_sms, notifications_email, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
               ON CONFLICT(merchant_key) DO UPDATE SET
                   merchant_name=excluded.merchant_name, contact_email=excluded.contact_email,
                   contact_phone=excluded.contact_phone, settlement_iban=excluded.settlement_iban,
                   settlement_bank=excluded.settlement_bank, auto_settlement=excluded.auto_settlement,
                   notifications_sms=excluded.notifications_sms, notifications_email=excluded.notifications_email,
                   updated_at=CURRENT_TIMESTAMP""",
            (merchant_key, req.merchant_name, req.contact_email, req.contact_phone, req.settlement_iban,
             req.settlement_bank, int(req.auto_settlement), int(req.notifications_sms), int(req.notifications_email)),
        )
        db.commit()
    finally:
        db.close()
    return {"status": "success", "message": "اطلاعات حساب با موفقیت ذخیره شد.", "profile": _profile(merchant_key)}
