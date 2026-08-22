from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from typing import Literal
from backend.services.ai_service import process_chat
from backend.auth.security import require_merchant

router = APIRouter(prefix="/api/ai", tags=["ai"])


class AIHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class AIChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[AIHistoryItem] = Field(default_factory=list, max_length=8)


@router.post("/chat")
async def ai_chat(req: AIChatRequest, current_user: dict = Depends(require_merchant)):
    previous_questions = [item.content for item in req.history if item.role == "user"]
    response = await process_chat(req.message, current_user["merchant_key"], previous_questions)
    return response
