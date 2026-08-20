from backend.services.analytics import get_merchant_opportunities
from backend.services.deep_analytics import (
    get_payment_funnel,
    get_rfm_segments,
    get_peer_benchmark,
    get_retry_intelligence,
    get_psp_performance,
)
from backend.services.time_analytics import get_merchant_time_analytics

AGENT_TOOLS_SCHEMA = [
    {
        "name": "get_merchant_kpi_summary",
        "description": "دریافت شاخص‌های کلیدی عملکرد پذیرنده زرین‌پال شامل حجم فروش GMV، نرخ تبدیل، سشن‌های موفق و فروش در معرض ریزش",
        "parameters": {
            "type": "object",
            "properties": {
                "merchant_key": {"type": "string", "description": "شناسه یکتای پذیرنده (پیش‌فرض: M145)"}
            },
            "required": ["merchant_key"]
        }
    },
    {
        "name": "get_merchant_opportunities",
        "description": "استخراج ۵ کارت تصمیم‌گیری حیاتی و اولویت‌دار جهت ارتقای فروش و رفع خطاهای درگاه",
        "parameters": {
            "type": "object",
            "properties": {
                "merchant_key": {"type": "string", "description": "شناسه یکتای پذیرنده"}
            },
            "required": ["merchant_key"]
        }
    },
    {
        "name": "get_psp_gateway_health",
        "description": "بررسی پایداری و نرخ موفقیت تک‌تک درگاه‌های پرداخت بانکی (PSP) و خطاهای سوئیچ",
        "parameters": {
            "type": "object",
            "properties": {
                "merchant_key": {"type": "string", "description": "شناسه پذیرنده"}
            },
            "required": ["merchant_key"]
        }
    },
    {
        "name": "get_time_dynamics_and_peak_hours",
        "description": "تحلیل ساعات اوج فروش (Golden Hours) و الگوهای زمانی در طول شبانه‌روز و ایام هفته",
        "parameters": {
            "type": "object",
            "properties": {
                "merchant_key": {"type": "string", "description": "شناسه پذیرنده"}
            },
            "required": ["merchant_key"]
        }
    },
    {
        "name": "get_rfm_customer_segments",
        "description": "بخش‌بندی مشتریان بر اساس مدل RFM برای شناسایی خریداران طلایی و مشتریان در معرض ریزش",
        "parameters": {
            "type": "object",
            "properties": {
                "merchant_key": {"type": "string", "description": "شناسه پذیرنده"}
            },
            "required": ["merchant_key"]
        }
    },
    {
        "name": "get_peer_benchmarking_gap",
        "description": "مقایسه عملکرد و نرخ تبدیل فروشگاه با میانگین و چارک برتر هم‌صنفان با رعایت کامل محرمانگی",
        "parameters": {
            "type": "object",
            "properties": {
                "merchant_key": {"type": "string", "description": "شناسه پذیرنده"}
            },
            "required": ["merchant_key"]
        }
    }
]

def get_agent_full_context(merchant_key: str = "M145") -> dict:
    """Returns complete semantic intelligence context formatted for external AI agents."""
    return {
        "status": "success",
        "merchant_key": merchant_key,
        "platform": "Zarinpal Merchant Intelligence Platform",
        "semantic_data": {
            "opportunities": get_merchant_opportunities(merchant_key),
            "payment_funnel": get_payment_funnel(merchant_key),
            "psp_health": get_psp_performance(merchant_key),
            "time_dynamics": get_merchant_time_analytics(merchant_key),
            "rfm_customer_segments": get_rfm_segments(merchant_key),
            "peer_benchmark": get_peer_benchmark(merchant_key),
            "retry_journey": get_retry_intelligence(merchant_key),
        },
        "available_tools": AGENT_TOOLS_SCHEMA,
    }

def get_agent_code_snippets(merchant_key: str = "M145") -> dict:
    return {
        "python": f"""# Zarinpal Intelligence Agent Tool for Python (LangChain / OpenAI / CrewAI)
import requests

def get_zarinpal_intelligence(query_type: str = "all"):
    headers = {{"Authorization": "Bearer zp_live_agent_{merchant_key}_sec"}}
    url = f"http://localhost:4000/api/v1/agent/intelligence?merchant_key={merchant_key}"
    response = requests.get(url, headers=headers)
    return response.json()

# Example Tool Execution in LangChain
from langchain.tools import tool

@tool
def zarinpal_merchant_analyst(merchant_id: str = "{merchant_key}"):
    \"\"\"Fetches live business intelligence and revenue opportunities for Zarinpal merchants.\"\"\"
    return get_zarinpal_intelligence()
""",
        "typescript": f"""// Zarinpal Intelligence Agent Tool for TypeScript / Node.js
import axios from 'axios';

export async function fetchZarinpalInsights(merchantKey: string = '{merchant_key}') {{
  const response = await axios.get('http://localhost:4000/api/v1/agent/intelligence', {{
    params: {{ merchant_key: merchantKey }},
    headers: {{ Authorization: 'Bearer zp_live_agent_{merchant_key}_sec' }}
  }});
  return response.data;
}}
""",
        "curl": f"""# Query Zarinpal Merchant Intelligence REST API
curl -X GET "http://localhost:4000/api/v1/agent/intelligence?merchant_key={merchant_key}" \\
     -H "Authorization: Bearer zp_live_agent_{merchant_key}_sec" \\
     -H "Content-Type: application/json"
"""
    }
