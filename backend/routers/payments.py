from typing import Optional
from fastapi import APIRouter, Query
from backend.services.deep_analytics import get_payment_funnel, get_psp_performance, get_retry_intelligence

router = APIRouter(prefix="/api/payments", tags=["payments"])


@router.get("/funnel")
def funnel(
    merchant_key: str = "M145",
    period: Optional[str] = Query("30d"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None)
):
    data = get_payment_funnel(merchant_key, period=period, start_date=start_date, end_date=end_date)
    return {"merchant_key": merchant_key, "period": period, "funnel": data}


@router.get("/psp")
def psp(
    merchant_key: str = "M145",
    period: Optional[str] = Query("30d"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None)
):
    data = get_psp_performance(merchant_key, period=period, start_date=start_date, end_date=end_date)
    return {"merchant_key": merchant_key, "period": period, "psp_performance": data}


@router.get("/retry")
def retry(
    merchant_key: str = "M145",
    period: Optional[str] = Query("30d"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None)
):
    data = get_retry_intelligence(merchant_key, period=period, start_date=start_date, end_date=end_date)
    return {"merchant_key": merchant_key, "period": period, "retry_journey": data}
