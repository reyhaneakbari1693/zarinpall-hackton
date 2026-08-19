from fastapi import APIRouter
from backend.services.deep_analytics import get_payment_funnel, get_psp_performance, get_retry_intelligence

router = APIRouter(prefix="/api/payments", tags=["payments"])


@router.get("/funnel")
def funnel(merchant_key: str = "M145"):
    data = get_payment_funnel(merchant_key)
    return {"merchant_key": merchant_key, "funnel": data}


@router.get("/psp")
def psp(merchant_key: str = "M145"):
    data = get_psp_performance(merchant_key)
    return {"merchant_key": merchant_key, "psp_performance": data}


@router.get("/retry")
def retry(merchant_key: str = "M145"):
    data = get_retry_intelligence(merchant_key)
    return {"merchant_key": merchant_key, "retry_journey": data}
