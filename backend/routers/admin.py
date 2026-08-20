from fastapi import APIRouter
from backend.services.admin_service import get_platform_admin_overview

router = APIRouter(prefix="/api/admin", tags=["admin"])

@router.get("/overview")
def admin_overview():
    return get_platform_admin_overview()
