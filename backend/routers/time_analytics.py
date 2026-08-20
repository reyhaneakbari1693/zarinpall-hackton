from fastapi import APIRouter
from backend.services.time_analytics import get_merchant_time_analytics

router = APIRouter(prefix="/api/analytics", tags=["time_analytics"])

@router.get("/time")
def time_analytics(merchant_key: str = "M145"):
    data = get_merchant_time_analytics(merchant_key)
    return data
