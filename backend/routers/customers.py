from fastapi import APIRouter
from backend.services.deep_analytics import get_rfm_segments

router = APIRouter(prefix="/api/customers", tags=["customers"])


@router.get("/rfm")
def rfm(merchant_key: str = "M145"):
    segments = get_rfm_segments(merchant_key)
    return {"merchant_key": merchant_key, "segments": segments}
