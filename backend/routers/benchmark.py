from fastapi import APIRouter
from backend.services.deep_analytics import get_peer_benchmark

router = APIRouter(prefix="/api", tags=["benchmark"])


@router.get("/benchmark")
def benchmark(merchant_key: str = "M145"):
    data = get_peer_benchmark(merchant_key)
    return {"merchant_key": merchant_key, "benchmark": data}
