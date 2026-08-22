from fastapi import APIRouter, Depends
from backend.auth.security import require_merchant
from backend.services.agent_integration import (
    get_agent_full_context,
    get_agent_code_snippets,
    AGENT_TOOLS_SCHEMA,
)

router = APIRouter(prefix="/api/v1/agent", tags=["agent_integration"])

@router.get("/intelligence")
def agent_intelligence(current_user: dict = Depends(require_merchant)):
    """Semantic intelligence feed for external AI agents."""
    return get_agent_full_context(current_user["merchant_key"])

@router.get("/tools")
def agent_tools(_user: dict = Depends(require_merchant)):
    """OpenAPI & LLM Function Calling tool definitions."""
    return {"tools": AGENT_TOOLS_SCHEMA}

@router.get("/code-snippets")
def agent_code_snippets(current_user: dict = Depends(require_merchant)):
    """SDK code snippets in Python, TypeScript, and cURL."""
    return get_agent_code_snippets(current_user["merchant_key"])
