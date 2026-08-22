from fastapi import APIRouter, Depends, Query
from backend.auth.security import require_admin
from typing import Optional
from backend.services.admin_service import get_platform_admin_overview

router = APIRouter(prefix="/api/admin", tags=["admin"])

@router.get("/overview")
def get_admin_overview(
    search: Optional[str] = Query(None, description="Search merchant key or category"),
    status: Optional[str] = Query(None, description="Filter by health status (healthy, warning, critical)"),
    category: Optional[str] = Query(None, description="Filter by category title"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(15, ge=1, le=100, description="Items per page"),
    _admin: dict = Depends(require_admin),
):
    return get_platform_admin_overview(
        search=search,
        status_filter=status,
        category_filter=category,
        page=page,
        limit=limit
    )
