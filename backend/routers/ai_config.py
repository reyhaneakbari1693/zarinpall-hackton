import os
import json
import httpx
import time
from fastapi import APIRouter, Depends, HTTPException
from backend.auth.security import require_admin
from pydantic import BaseModel
from typing import Optional, List
from urllib.parse import urlparse

router = APIRouter(prefix="/api/admin/ai", tags=["admin_ai"], dependencies=[Depends(require_admin)])

CONFIG_FILE = os.path.join(os.path.dirname(__file__), "..", "..", "data", "ai_config.json")


def _is_allowed_provider_url(provider: str, value: str) -> bool:
    parsed = urlparse(value)
    if provider == "gemini":
        return parsed.scheme == "https" and parsed.hostname == "generativelanguage.googleapis.com"
    if provider == "openai":
        return parsed.scheme == "https" and parsed.hostname == "api.openai.com"
    if provider == "ollama":
        return parsed.scheme in {"http", "https"} and parsed.hostname in {"localhost", "127.0.0.1", "host.docker.internal"}
    return False

DEFAULT_CONFIG = {
    "provider": "gemini",
    "model": "gemini-3.6-flash",
    "api_key": "",
    "models_url": "https://generativelanguage.googleapis.com/v1beta/models",
    "base_url": "",
    "temperature": 0.3,
    "max_tokens": 1024,
    "system_prompt": "شما تحلیل‌گر هوش تجاری ارشد پلتفرم زرین‌پال هستید. پاسخ‌های دقیق، شفاف و مستند به زبان فارسی ارائه دهید.",
    "available_models": ["gemini-3.6-flash", "gemini-3.7-flash", "gemini-3.5-flash", "gemini-2.5-flash-lite"],
    "is_configured": False,
}

def load_ai_config() -> dict:
    if os.path.exists(CONFIG_FILE):
        try:
            with open(CONFIG_FILE, "r", encoding="utf-8") as f:
                stored = json.load(f)
                return {**DEFAULT_CONFIG, **{key: value for key, value in stored.items() if key in DEFAULT_CONFIG}}
        except Exception:
            return DEFAULT_CONFIG.copy()
    return DEFAULT_CONFIG.copy()

def save_ai_config(cfg: dict):
    os.makedirs(os.path.dirname(CONFIG_FILE), exist_ok=True)
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    try:
        os.chmod(CONFIG_FILE, 0o600)
    except OSError:
        pass

class AIConfigModel(BaseModel):
    provider: Optional[str] = None
    model: Optional[str] = None
    api_key: Optional[str] = None
    models_url: Optional[str] = None
    base_url: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    system_prompt: Optional[str] = None
    available_models: Optional[List[str]] = None

@router.get("/config")
def get_config():
    cfg = load_ai_config()
    raw_key = cfg.get("api_key", "")
    masked_key = f"...{raw_key[-4:]}" if len(raw_key) > 6 else ("****" if raw_key else "")
    safe_cfg = {key: value for key, value in cfg.items() if key != "api_key"}
    return {
        **safe_cfg,
        "masked_api_key": masked_key,
    }

@router.post("/config")
def update_config(model: AIConfigModel):
    existing = load_ai_config()
    provider = model.provider or existing.get("provider", "gemini")
    if provider not in {"gemini", "openai", "ollama"}:
        raise HTTPException(status_code=422, detail="ارائه‌دهنده هوش مصنوعی معتبر نیست.")
    models_url = model.models_url or existing.get("models_url", DEFAULT_CONFIG["models_url"])
    if not _is_allowed_provider_url(provider, models_url):
        raise HTTPException(status_code=422, detail="آدرس فهرست مدل‌ها خارج از فهرست مجاز است.")
    base_url = model.base_url if model.base_url is not None else existing.get("base_url", "")
    if base_url and not _is_allowed_provider_url(provider, base_url):
        raise HTTPException(status_code=422, detail="آدرس پایه ارائه‌دهنده خارج از فهرست مجاز است.")
    new_key = model.api_key if (model.api_key and not model.api_key.startswith("...")) else existing.get("api_key", "")
    new_cfg = {
        **existing,
        "provider": provider,
        "model": model.model or existing.get("model", "gemini-3.6-flash"),
        "api_key": new_key,
        "models_url": models_url,
        "base_url": base_url,
        "temperature": model.temperature if model.temperature is not None else existing.get("temperature", 0.3),
        "max_tokens": model.max_tokens if model.max_tokens is not None else existing.get("max_tokens", 1024),
        "system_prompt": model.system_prompt or DEFAULT_CONFIG["system_prompt"],
        "available_models": model.available_models or existing.get("available_models", DEFAULT_CONFIG["available_models"]),
        "is_configured": bool(new_key),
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
    if not _is_allowed_provider_url(req.provider, url):
        return {"status": "error", "message": "آدرس ارائه‌دهنده خارج از فهرست مجاز است."}
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            if req.provider == "gemini":
                target_url = f"{url}?key={api_key}" if "?" not in url else f"{url}&key={api_key}"
                res = await client.get(target_url)
                if res.status_code == 200:
                    data = res.json()
                    models = [
                        m["name"].replace("models/", "")
                        for m in data.get("models", [])
                        if "generateContent" in m.get("supportedGenerationMethods", [])
                    ]
                    preferred = ["gemini-3.6-flash", "gemini-3.7-flash", "gemini-3.5-flash", "gemini-2.5-flash-lite"]
                    models = [name for name in preferred if name in models] + sorted(
                        name for name in models if name not in preferred
                    )
                    if not models:
                        return {"status": "error", "message": "سرور هیچ مدل سازگار با generateContent برنگرداند."}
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
                        return {"status": "error", "message": "سرور هیچ مدل GPT/O1 برنگرداند."}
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
                        return {"status": "error", "message": "هیچ مدل نصب‌شده‌ای در Ollama یافت نشد."}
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
            started = time.perf_counter()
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
                        "latency_ms": round((time.perf_counter() - started) * 1000),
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
        if not _is_allowed_provider_url("openai", base):
            return {"status": "error", "message": "آدرس OpenAI خارج از فهرست مجاز است."}
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                started = time.perf_counter()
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
                        "latency_ms": round((time.perf_counter() - started) * 1000),
                        "model": req.model,
                        "message": "اتصال زنده به OpenAI با موفقیت برقرار شد."
                    }
                else:
                    return {"status": "error", "message": f"خطا از OpenAI: {res.text[:200]}"}
        except Exception as e:
            return {"status": "error", "message": f"خطا در اتصال به OpenAI: {str(e)}"}

    elif req.provider == "ollama":
        base = req.base_url or "http://localhost:11434"
        if not _is_allowed_provider_url("ollama", base):
            return {"status": "error", "message": "Ollama فقط روی میزبان محلی مجاز است."}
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
