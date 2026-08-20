from typing import Optional
from fastapi import APIRouter, Query
from backend.services.analytics import get_merchant_opportunities

router = APIRouter(prefix="/api", tags=["opportunities"])


@router.get("/opportunities")
def get_opportunities(
    merchant_key: str = "M145",
    period: Optional[str] = Query("30d"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None)
):
    opportunities = get_merchant_opportunities(merchant_key, period=period, start_date=start_date, end_date=end_date)
    return {
        "merchant_key": merchant_key,
        "period": period,
        "start_date": start_date,
        "end_date": end_date,
        "opportunities": opportunities
    }
