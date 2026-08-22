from typing import Optional
from fastapi import APIRouter, Depends, Query
from backend.auth.security import require_merchant
from backend.services.deep_analytics import get_rfm_segments

router = APIRouter(prefix="/api/customers", tags=["customers"])


@router.get("/rfm")
def rfm(
    period: Optional[str] = Query("30d"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: dict = Depends(require_merchant),
):
    merchant_key = current_user["merchant_key"]
    segments = get_rfm_segments(merchant_key, period=period, start_date=start_date, end_date=end_date)
    return {"merchant_key": merchant_key, "period": period, "segments": segments}
