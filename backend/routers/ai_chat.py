from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from backend.services.ai_service import process_chat, set_ai_config, get_ai_config

router = APIRouter(prefix="/api/ai", tags=["ai"])


class AIChatRequest(BaseModel):
    message: str
    merchant_key: Optional[str] = "M145"


class AIConfigRequest(BaseModel):
    provider: str  # 'gemini', 'openai', 'ollama'
    model_name: str
    api_key: Optional[str] = ""


@router.post("/chat")
async def ai_chat(req: AIChatRequest):
    response = await process_chat(req.message, req.merchant_key or "M145")
    return response


@router.get("/config")
def get_config():
    return get_ai_config()


@router.post("/config")
def set_config(req: AIConfigRequest):
    set_ai_config(req.provider, req.model_name, req.api_key or "")
    return {"message": "تنظیمات هوش مصنوعی با موفقیت به‌روزرسانی شد.", "config": get_ai_config()}
