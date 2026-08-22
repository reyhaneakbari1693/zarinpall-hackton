from fastapi import APIRouter, Depends, Query
from backend.auth.security import require_merchant
from typing import Optional
from backend.services.time_analytics import get_merchant_time_analytics

router = APIRouter(prefix="/api/analytics", tags=["Time Analytics"])

@router.get("/time")
def get_time_analytics(
    start_date: Optional[str] = Query(None, description="Start date (e.g. 1403/01/01)"),
    end_date: Optional[str] = Query(None, description="End date (e.g. 1403/12/29)"),
    period: str = Query("30d", description="Time period view"),
    current_user: dict = Depends(require_merchant),
):
    return get_merchant_time_analytics(
        merchant_key=current_user["merchant_key"],
        start_date=start_date,
        end_date=end_date,
        period=period
    )
