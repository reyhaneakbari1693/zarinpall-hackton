from fastapi import APIRouter, Query
from typing import Optional
from backend.services.time_analytics import get_merchant_time_analytics

router = APIRouter(prefix="/api/analytics", tags=["Time Analytics"])

@router.get("/time")
def get_time_analytics(
    merchant_key: str = "M145",
    start_date: Optional[str] = Query(None, description="Start date (e.g. 1403/01/01)"),
    end_date: Optional[str] = Query(None, description="End date (e.g. 1403/12/29)"),
    period: str = Query("daily", description="Time period view (daily, weekly, seasonal, quarterly, custom)")
):
    return get_merchant_time_analytics(
        merchant_key=merchant_key,
        start_date=start_date,
        end_date=end_date,
        period=period
    )
