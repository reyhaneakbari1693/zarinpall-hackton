from fastapi import APIRouter
from backend.services.agent_integration import (
    get_agent_full_context,
    get_agent_code_snippets,
    AGENT_TOOLS_SCHEMA,
)

router = APIRouter(prefix="/api/v1/agent", tags=["agent_integration"])

@router.get("/intelligence")
def agent_intelligence(merchant_key: str = "M145"):
    """Semantic intelligence feed for external AI agents."""
    return get_agent_full_context(merchant_key)

@router.get("/tools")
def agent_tools():
    """OpenAPI & LLM Function Calling tool definitions."""
    return {"tools": AGENT_TOOLS_SCHEMA}

@router.get("/code-snippets")
def agent_code_snippets(merchant_key: str = "M145"):
    """SDK code snippets in Python, TypeScript, and cURL."""
    return get_agent_code_snippets(merchant_key)
