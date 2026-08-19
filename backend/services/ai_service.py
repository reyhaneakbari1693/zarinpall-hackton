import os
import httpx
from backend.database.connection import format_irr
from backend.services.analytics import get_merchant_opportunities
from backend.services.deep_analytics import get_rfm_segments, get_peer_benchmark

# In-memory AI configuration store
_ai_config = {
    "provider": "gemini",
    "model_name": "gemini-2.5-flash",
    "api_key": os.environ.get("GEMINI_API_KEY", ""),
}


def get_ai_config() -> dict:
    return dict(_ai_config)


def set_ai_config(provider: str, model_name: str, api_key: str):
    _ai_config["provider"] = provider
    _ai_config["model_name"] = model_name
    _ai_config["api_key"] = api_key


async def _call_gemini(prompt: str) -> str | None:
    api_key = _ai_config.get("api_key")
    if not api_key:
        return None
    model = _ai_config.get("model_name", "gemini-2.5-flash")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {"contents": [{"parts": [{"text": prompt}]}]}
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                return data.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text")
    except Exception as e:
        print(f"[Gemini Error] {e}")
    return None


async def _call_openai(prompt: str) -> str | None:
    api_key = _ai_config.get("api_key")
    if not api_key:
        return None
    model = _ai_config.get("model_name", "gpt-4o-mini")
    url = "https://api.openai.com/v1/chat/completions"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    payload = {"model": model, "messages": [{"role": "user", "content": prompt}], "max_tokens": 2000}
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(url, json=payload, headers=headers)
            if resp.status_code == 200:
                return resp.json()["choices"][0]["message"]["content"]
    except Exception as e:
        print(f"[OpenAI Error] {e}")
    return None


async def _call_ollama(prompt: str) -> str | None:
    model = _ai_config.get("model_name", "llama3")
    base_url = _ai_config.get("api_key") or "http://localhost:11434"
    url = f"{base_url}/api/generate"
    payload = {"model": model, "prompt": prompt, "stream": False}
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code == 200:
                return resp.json().get("response")
    except Exception as e:
        print(f"[Ollama Error] {e}")
    return None


async def process_chat(message: str, merchant_key: str = "M145") -> dict:
    import time

    opportunities = get_merchant_opportunities(merchant_key)
    rfm = get_rfm_segments(merchant_key)
    benchmark = get_peer_benchmark(merchant_key)
    top_opp = opportunities[0] if opportunities else None

    # Build context prompt with real data
    context_prompt = f"""شما دستیار هوش مصنوعی مالی پذیرندگان زرین‌پال هستید.
پاسخ را کاملاً به فارسی و دقیقاً در ۵ مؤلفه زیر بدهید:
1. عنوان رخداد (Observation)
2. شواهد عددی (Evidence)
3. اثر مالی (Business Impact)
4. اقدام اجرایی پیشنهادی (Recommended Action)
5. ردیابی‌پذیری (Traceability)

داده‌های واقعی دیتابیس پذیرنده {merchant_key}:
- فرصت‌ها: {str(opportunities[:3])}
- بنچمارک: {str(benchmark)}

پرسش کاربر: {message}"""

    # Try calling the configured LLM provider
    provider = _ai_config.get("provider", "gemini")
    llm_response = None

    if provider == "gemini":
        llm_response = await _call_gemini(context_prompt)
    elif provider == "openai":
        llm_response = await _call_openai(context_prompt)
    elif provider == "ollama":
        llm_response = await _call_ollama(context_prompt)

    if llm_response:
        return {
            "id": f"msg_llm_{int(time.time() * 1000)}",
            "sender": "assistant",
            "text": llm_response,
            "timestamp": __import__("datetime").datetime.now().isoformat(),
            "structured_card": top_opp,
        }

    # Fallback: Semantic Tool Analyst (rule-based with real data)
    prompt_lower = message.lower()

    if any(w in prompt_lower for w in ["افت", "درگاه", "خطا", "ریزش"]):
        opp = next((o for o in opportunities if o["type"] == "PSP_FAILOVER_RISK"), top_opp)
        if opp:
            text = f"""تحلیل دستیار هوش مصنوعی مالی زرین‌پال:

1. عنوان رخداد: افت نرخ موفقیت درگاه {opp['evidence'].get('culprit_psp', 'اصلی')}
2. شواهد عددی: {opp['evidence'].get('failed_attempts', 0)} تراکنش ناموفق با نرخ {opp['evidence'].get('success_rate_percent', 0)}٪
3. اثر مالی: {opp['financial_impact_formatted']} فروش از دست رفته
4. اقدام پیشنهادی: {opp['recommended_action']}
5. ردیابی‌پذیری: شناسه کوئری {opp['traceability']['query_id']}"""
            return {"id": f"msg_{int(time.time()*1000)}", "sender": "assistant", "text": text, "timestamp": __import__("datetime").datetime.now().isoformat(), "structured_card": opp}

    if any(w in prompt_lower for w in ["مشتری", "وفادار", "ریزش", "rfm"]):
        champ = next((s for s in rfm if s["segment_id"] == "champions"), None)
        text = f"""تحلیل رفتارسنجی مشتریان (RFM):

1. عنوان رخداد: بخش‌بندی خریداران
2. شواهد عددی: {champ['customer_count'] if champ else 0} مشتری طلایی با ارزش {format_irr(champ['total_revenue_irr']) if champ else '۰ ریال'}
3. اثر مالی: حفظ مشتریان وفادار ارزش قابل توجهی ایجاد می‌کند
4. اقدام پیشنهادی: ارسال کد تخفیف اختصاصی برای مشتریان در معرض ریزش
5. ردیابی‌پذیری: شناسه کوئری QRY_AI_RFM_2026"""
        return {"id": f"msg_{int(time.time()*1000)}", "sender": "assistant", "text": text, "timestamp": __import__("datetime").datetime.now().isoformat(), "structured_card": None}

    # Default response
    text = f"""درود! من دستیار هوشمند مالی پذیرندگان زرین‌پال هستم.

1. عنوان رخداد: {top_opp['title'] if top_opp else 'بررسی وضعیت'}
2. شواهد عددی: {top_opp['observation'] if top_opp else 'تحلیل شاخص‌ها'}
3. اثر مالی: {top_opp['financial_impact_formatted'] if top_opp else '۰ ریال'}
4. اقدام پیشنهادی: {top_opp['recommended_action'] if top_opp else 'مشاهده داشبورد'}
5. ردیابی‌پذیری: شناسه {top_opp['traceability']['query_id'] if top_opp else 'QRY_OVERVIEW'}"""
    return {"id": f"msg_{int(time.time()*1000)}", "sender": "assistant", "text": text, "timestamp": __import__("datetime").datetime.now().isoformat(), "structured_card": top_opp}
