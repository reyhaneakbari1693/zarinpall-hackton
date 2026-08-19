from fastapi import APIRouter
from backend.services.analytics import get_merchant_opportunities

router = APIRouter(prefix="/api", tags=["opportunities"])


@router.get("/opportunities")
def get_opportunities(merchant_key: str = "M145"):
    opportunities = get_merchant_opportunities(merchant_key)
    return {"merchant_key": merchant_key, "opportunities": opportunities}
