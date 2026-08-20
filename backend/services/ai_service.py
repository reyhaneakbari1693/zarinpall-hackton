import os
import httpx
from backend.database.connection import format_irr
from backend.services.analytics import get_merchant_opportunities
from backend.services.deep_analytics import get_rfm_segments, get_peer_benchmark

# In-memory AI configuration store
_ai_config = {
    "provider": "gemini",
    "model_name": "gemini-2.0-flash",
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
    model = _ai_config.get("model_name", "gemini-2.0-flash")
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
    model = _ai_config.get("model_name", "llama3.1:8b")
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
    import datetime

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
            "reply": llm_response,
            "sender": "assistant",
            "text": llm_response,
            "timestamp": datetime.datetime.now().isoformat(),
            "structured_card": top_opp,
        }

    # Fallback: Semantic Tool Analyst (rule-based with real data)
    prompt_lower = message.lower()

    if any(w in prompt_lower for w in ["افت", "درگاه", "خطا", "ریزش"]):
        opp = next((o for o in opportunities if "PSP" in o.get("type", "")), top_opp)
        if opp:
            title = opp.get("title_fa") or opp.get("title") or "گلوگاه افت تراکنش‌های درگاه"
            obs = opp.get("observation_fa") or opp.get("observation") or "افت نرخ تراکنش‌ها"
            ev = opp.get("evidence_fa") or "شواهد آماری تراکنش‌ها"
            impact = opp.get("impact_fa") or opp.get("financial_impact_formatted") or "۰ ریال"
            action = opp.get("action_fa") or opp.get("recommended_action") or "مسیردهی به درگاه پایدار"
            trace = opp.get("traceability", {}).get("query_id", "QRY_PSP_2026")

            text = f"""تحلیل دستیار هوش تجاری مالی زرین‌پال:

۱. عنوان رخداد: {title}
۲. شواهد عددی: {ev}
۳. اثر مالی: {impact} پتانسیل بهبود درآمد
۴. اقدام پیشنهادی: {action}
۵. ردیابی‌پذیری: مستندات کوئری {trace}"""
            return {
                "id": f"msg_{int(time.time()*1000)}",
                "reply": text,
                "sender": "assistant",
                "text": text,
                "timestamp": datetime.datetime.now().isoformat(),
                "structured_card": opp
            }

    if any(w in prompt_lower for w in ["مشتری", "وفادار", "ریزش", "rfm"]):
        champ = next((s for s in rfm if s["segment_id"] == "champions"), None)
        text = f"""تحلیل رفتارسنجی مشتریان (RFM):

۱. عنوان رخداد: بخش‌بندی خریداران و ارزش دوره عمر
۲. شواهد عددی: {champ['customer_count'] if champ else 0} مشتری طلایی با ارزش {format_irr(champ['total_revenue_irr']) if champ else '۰ ریال'}
۳. اثر مالی: حفظ مشتریان وفادار پایداری جریان نقدینگی را تضمین می‌کند
۴. اقدام پیشنهادی: ارائه پشتیبانی VIP و ارسال کد تخفیف اختصاصی برای مشتریان در معرض ریزش
۵. ردیابی‌پذیری: شناسه محاسباتی QRY_AI_RFM_2026"""
        return {
            "id": f"msg_{int(time.time()*1000)}",
            "reply": text,
            "sender": "assistant",
            "text": text,
            "timestamp": datetime.datetime.now().isoformat(),
            "structured_card": None
        }

    # Default 5-component response
    title = top_opp.get("title_fa") or top_opp.get("title") if top_opp else "خلاصه وضعیت فروشگاه"
    obs = top_opp.get("observation_fa") or top_opp.get("observation") if top_opp else "پایش شاخص‌های کلیدی پرداخت"
    impact = top_opp.get("impact_fa") or top_opp.get("financial_impact_formatted") if top_opp else "۰ ریال"
    action = top_opp.get("action_fa") or top_opp.get("recommended_action") if top_opp else "مشاهده داشبورد تحلیلی"
    trace = top_opp.get("traceability", {}).get("query_id") if top_opp else "QRY_OVERVIEW_2026"

    text = f"""درود! من دستیار هوشمند مالی و تصمیم‌گیری پذیرندگان زرین‌پال هستم.

۱. عنوان رخداد: {title}
۲. شواهد عددی: {obs}
۳. اثر مالی: {impact}
۴. اقدام پیشنهادی: {action}
۵. ردیابی‌پذیری: شناسه منبع داده {trace}"""

    return {
        "id": f"msg_{int(time.time()*1000)}",
        "reply": text,
        "sender": "assistant",
        "text": text,
        "timestamp": datetime.datetime.now().isoformat(),
        "structured_card": top_opp
    }
