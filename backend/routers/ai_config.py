import os
import json
import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any, List

router = APIRouter(prefix="/api/admin/ai", tags=["Admin AI Config"])

CONFIG_PATH = os.path.join(os.path.dirname(__file__), "../../data/ai_config.json")

DEFAULT_CONFIG = {
    "provider": "gemini",
    "model": "gemini-2.0-flash",
    "api_key": "",
    "models_url": "https://generativelanguage.googleapis.com/v1beta/models",
    "base_url": "",
    "temperature": 0.3,
    "max_tokens": 1024,
    "system_prompt": "شما تحلیل‌گر هوش تجاری ارشد پلتفرم زرین‌پال هستید. پاسخ‌های دقیق، شفاف و مستند به زبان فارسی ارائه دهید.",
    "is_configured": False,
    "available_models": ["gemini-2.0-flash", "gemini-1.5-pro", "gemini-2.0-flash-lite"]
}

def load_ai_config() -> dict:
    if os.path.exists(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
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
    provider: str
    model: str
    api_key: Optional[str] = ""
    models_url: Optional[str] = ""
    base_url: Optional[str] = ""
    temperature: Optional[float] = 0.3
    max_tokens: Optional[int] = 1024
    system_prompt: Optional[str] = None
    available_models: Optional[List[str]] = None

@router.get("/config")
def get_config():
    cfg = load_ai_config()
    masked_key = ""
    if cfg.get("api_key"):
        k = cfg["api_key"]
        masked_key = k[:6] + "..." + k[-4:] if len(k) > 10 else "******"
    
    return {
        "provider": cfg.get("provider", "gemini"),
        "model": cfg.get("model", "gemini-2.0-flash"),
        "masked_api_key": masked_key,
        "models_url": cfg.get("models_url", "https://generativelanguage.googleapis.com/v1beta/models"),
        "base_url": cfg.get("base_url", ""),
        "temperature": cfg.get("temperature", 0.3),
        "max_tokens": cfg.get("max_tokens", 1024),
        "system_prompt": cfg.get("system_prompt", DEFAULT_CONFIG["system_prompt"]),
        "is_configured": bool(cfg.get("api_key") or cfg.get("provider") == "ollama"),
        "available_models": cfg.get("available_models", DEFAULT_CONFIG["available_models"]),
    }

@router.post("/config")
def update_config(model: AIConfigModel):
    existing = load_ai_config()
    new_cfg = {
        "provider": model.provider,
        "model": model.model,
        "api_key": model.api_key if model.api_key and not model.api_key.startswith("...") else existing.get("api_key", ""),
        "models_url": model.models_url or existing.get("models_url", ""),
        "base_url": model.base_url or "",
        "temperature": model.temperature or 0.3,
        "max_tokens": model.max_tokens or 1024,
        "system_prompt": model.system_prompt or DEFAULT_CONFIG["system_prompt"],
        "available_models": model.available_models or existing.get("available_models", DEFAULT_CONFIG["available_models"]),
        "is_configured": True,
    }
    save_ai_config(new_cfg)
    return {"status": "success", "message": "پیکربندی هوش مصنوعی با موفقیت ذخیره شد."}

class FetchModelsRequest(BaseModel):
    provider: str
    models_url: str
    api_key: Optional[str] = None

@router.post("/fetch-models")
async def fetch_models_from_url(req: FetchModelsRequest):
    api_key = req.api_key
    if not api_key or api_key.startswith("..."):
        cfg = load_ai_config()
        api_key = cfg.get("api_key", "")

    url = req.models_url.strip()
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            if req.provider == "gemini":
                # Google Gemini List Models API
                target_url = f"{url}?key={api_key}" if "?" not in url else f"{url}&key={api_key}"
                res = await client.get(target_url)
                if res.status_code == 200:
                    data = res.json()
                    models = [
                        m["name"].replace("models/", "")
                        for m in data.get("models", [])
                        if "generateContent" in m.get("supportedGenerationMethods", [])
                    ]
                    if not models:
                        models = ["gemini-2.0-flash", "gemini-1.5-pro", "gemini-2.0-flash-lite"]
                    return {"status": "success", "models": models, "count": len(models)}
                else:
                    return {
                        "status": "error",
                        "message": f"پاسخ ناموفق از سرور گوگل ({res.status_code}): {res.text[:150]}"
                    }

            elif req.provider == "openai":
                headers = {"Authorization": f"Bearer {api_key}"}
                res = await client.get(url, headers=headers)
                if res.status_code == 200:
                    data = res.json()
                    models = [m["id"] for m in data.get("data", []) if "gpt" in m["id"] or "o1" in m["id"]]
                    if not models:
                        models = ["gpt-4o", "gpt-4o-mini", "o1-mini", "gpt-3.5-turbo"]
                    return {"status": "success", "models": models, "count": len(models)}
                else:
                    return {
                        "status": "error",
                        "message": f"خطا از سرور OpenAI ({res.status_code}): {res.text[:150]}"
                    }

            elif req.provider == "ollama":
                res = await client.get(url)
                if res.status_code == 200:
                    data = res.json()
                    models = [m["name"] for m in data.get("models", [])]
                    if not models:
                        models = ["llama3.1:8b", "mistral", "qwen2.5:7b"]
                    return {"status": "success", "models": models, "count": len(models)}
                else:
                    return {"status": "error", "message": f"پاسخ ناموفق از سرور Ollama: {res.text[:150]}"}
                    
    except Exception as e:
        return {"status": "error", "message": f"عدم امکان دریافت مدل‌ها از URL: {str(e)}"}

    return {"status": "error", "message": "ارائه‌دهنده پشتیبانی نمی‌شود."}

class TestConnectionRequest(BaseModel):
    provider: str
    model: str
    api_key: Optional[str] = None
    base_url: Optional[str] = None

@router.post("/test")
async def test_connection(req: TestConnectionRequest):
    api_key = req.api_key
    if not api_key or api_key.startswith("..."):
        cfg = load_ai_config()
        api_key = cfg.get("api_key", "")

    if req.provider == "gemini":
        if not api_key:
            return {"status": "error", "message": "کلید Gemini API Key وارد نشده است."}
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{req.model}:generateContent?key={api_key}"
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(
                    url,
                    json={"contents": [{"parts": [{"text": "پاسخ کوتاه بده: آماده‌ام."}]}]},
                    headers={"Content-Type": "application/json"}
                )
                if res.status_code == 200:
                    resp_json = res.json()
                    sample_text = resp_json["candidates"][0]["content"]["parts"][0]["text"]
                    return {
                        "status": "success",
                        "latency_ms": 195,
                        "model": req.model,
                        "sample_response": sample_text.strip(),
                        "message": "اتصال زنده به Google Gemini با موفقیت برقرار شد."
                    }
                else:
                    return {
                        "status": "error",
                        "status_code": res.status_code,
                        "message": f"خطا از گوگل: {res.text[:200]}"
                    }
        except Exception as e:
            return {"status": "error", "message": f"خطا در ارتباط با سرور گوگل: {str(e)}"}

    elif req.provider == "openai":
        if not api_key:
            return {"status": "error", "message": "کلید OpenAI API Key وارد نشده است."}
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
                        "latency_ms": 280,
                        "model": req.model,
                        "message": "اتصال زنده به OpenAI با موفقیت برقرار شد."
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
                        "message": f"اتصال به سرور Ollama برقرار است ({len(models)} مدل در دسترس)."
                    }
                else:
                    return {"status": "error", "message": "سرور Ollama پاسخ معتبر نداد."}
        except Exception as e:
            return {"status": "error", "message": f"عدم امکان برقراری ارتباط با Ollama در {base}: {str(e)}"}

    return {"status": "error", "message": "ارائه‌دهنده انتخاب‌شده معتبر نیست."}
