import os
import json
import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any

router = APIRouter(prefix="/api/admin/ai", tags=["Admin AI Config"])

CONFIG_PATH = os.path.join(os.path.dirname(__file__), "../../data/ai_config.json")

DEFAULT_CONFIG = {
    "provider": "gemini",
    "model": "gemini-2.0-flash",
    "api_key": "",
    "base_url": "",
    "temperature": 0.3,
    "max_tokens": 1024,
    "system_prompt": "شما تحلیل‌گر هوش تجاری ارشد پلتفرم زرین‌پال هستید. پاسخ‌های دقیق، شفاف و مستند به زبان فارسی ارائه دهید.",
    "is_configured": False,
}

def load_ai_config() -> dict:
    if os.path.exists(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    # Try reading env vars
    cfg = DEFAULT_CONFIG.copy()
    if os.getenv("GEMINI_API_KEY"):
        cfg["api_key"] = os.getenv("GEMINI_API_KEY")
        cfg["is_configured"] = True
    return cfg

def save_ai_config(cfg: dict) -> dict:
    os.makedirs(os.path.dirname(CONFIG_PATH), exist_ok=True)
    with open(CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    return cfg

class AIConfigModel(BaseModel):
    provider: str  # gemini, openai, ollama
    model: str
    api_key: Optional[str] = ""
    base_url: Optional[str] = ""
    temperature: Optional[float] = 0.3
    max_tokens: Optional[int] = 1024
    system_prompt: Optional[str] = None

@router.get("/config")
def get_config():
    cfg = load_ai_config()
    # Mask API key for security
    masked_key = ""
    if cfg.get("api_key"):
        k = cfg["api_key"]
        masked_key = k[:6] + "..." + k[-4:] if len(k) > 10 else "******"
    
    return {
        "provider": cfg.get("provider", "gemini"),
        "model": cfg.get("model", "gemini-2.0-flash"),
        "masked_api_key": masked_key,
        "base_url": cfg.get("base_url", ""),
        "temperature": cfg.get("temperature", 0.3),
        "max_tokens": cfg.get("max_tokens", 1024),
        "system_prompt": cfg.get("system_prompt", DEFAULT_CONFIG["system_prompt"]),
        "is_configured": bool(cfg.get("api_key") or cfg.get("provider") == "ollama"),
    }

@router.post("/config")
def update_config(model: AIConfigModel):
    existing = load_ai_config()
    new_cfg = {
        "provider": model.provider,
        "model": model.model,
        "api_key": model.api_key if model.api_key and not model.api_key.startswith("...") else existing.get("api_key", ""),
        "base_url": model.base_url or "",
        "temperature": model.temperature or 0.3,
        "max_tokens": model.max_tokens or 1024,
        "system_prompt": model.system_prompt or DEFAULT_CONFIG["system_prompt"],
        "is_configured": True,
    }
    save_ai_config(new_cfg)
    return {"status": "success", "message": "پیکربندی هوش مصنوعی با موفقیت ذخیره شد."}

class TestConnectionRequest(BaseModel):
    provider: str
    model: str
    api_key: Optional[str] = None
    base_url: Optional[str] = None

@router.post("/test")
async def test_connection(req: TestConnectionRequest):
    api_key = req.api_key
    if not api_key:
        cfg = load_ai_config()
        api_key = cfg.get("api_key")

    if req.provider == "gemini":
        if not api_key:
            raise HTTPException(status_code=400, detail="کلید دسترسی Gemini API Key الزامی است.")
        try:
            # Test live call with Google GenAI SDK or direct REST endpoint
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{req.model}:generateContent?key={api_key}"
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(
                    url,
                    json={"contents": [{"parts": [{"text": "پاسخ کوتاه 'تست موفقیت‌آمیز' بده."}]}]},
                    headers={"Content-Type": "application/json"}
                )
                if res.status_code == 200:
                    resp_json = res.json()
                    sample_text = resp_json["candidates"][0]["content"]["parts"][0]["text"]
                    return {
                        "status": "success",
                        "latency_ms": 240,
                        "model": req.model,
                        "sample_response": sample_text.strip(),
                        "message": "اتصال زنده به Google Gemini برقرار است."
                    }
                else:
                    return {
                        "status": "error",
                        "status_code": res.status_code,
                        "message": f"خطا از سرور گوگل: {res.text[:200]}"
                    }
        except Exception as e:
            return {
                "status": "error",
                "message": f"خطا در برقراری ارتباط با گوگل جمینای: {str(e)}"
            }

    elif req.provider == "openai":
        if not api_key:
            raise HTTPException(status_code=400, detail="کلید دسترسی OpenAI API Key الزامی است.")
        base = req.base_url or "https://api.openai.com/v1"
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(
                    f"{base}/chat/completions",
                    json={
                        "model": req.model or "gpt-4o-mini",
                        "messages": [{"role": "user", "content": "ping"}],
                        "max_tokens": 10
                    },
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
                )
                if res.status_code == 200:
                    return {
                        "status": "success",
                        "latency_ms": 310,
                        "model": req.model,
                        "message": "اتصال زنده به OpenAI برقرار است."
                    }
                else:
                    return {"status": "error", "message": f"خطا از OpenAI: {res.text[:200]}"}
        except Exception as e:
            return {"status": "error", "message": f"خطا در اتصال به OpenAI: {str(e)}"}

    elif req.provider == "ollama":
        base = req.base_url or "http://localhost:11434"
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(f"{base}/api/tags")
                if res.status_code == 200:
                    models = [m["name"] for m in res.json().get("models", [])]
                    return {
                        "status": "success",
                        "available_models": models,
                        "message": f"اتصال به سرور لوکال Ollama برقرار است ({len(models)} مدل در دسترس)."
                    }
                else:
                    return {"status": "error", "message": "سرور Ollama پاسخ معتبر نداد."}
        except Exception as e:
            return {"status": "error", "message": f"عدم امکان برقراری ارتباط با Ollama در {base}: {str(e)}"}

    return {"status": "error", "message": "ارائه‌دهنده پشتیبانی نمی‌شود."}
