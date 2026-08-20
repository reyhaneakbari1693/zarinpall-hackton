from typing import Optional
from fastapi import APIRouter, Query
from backend.services.deep_analytics import get_peer_benchmark

router = APIRouter(prefix="/api", tags=["benchmark"])


@router.get("/benchmark")
def benchmark(
    merchant_key: str = "M145",
    period: Optional[str] = Query("30d"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None)
):
    data = get_peer_benchmark(merchant_key, period=period, start_date=start_date, end_date=end_date)
    return {"merchant_key": merchant_key, "period": period, "benchmark": data}
