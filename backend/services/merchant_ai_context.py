from __future__ import annotations

import re
from datetime import date, timedelta
from typing import Optional

from backend.database.connection import format_irr, get_db, to_persian_digits
from backend.services.analytics import get_merchant_opportunities
from backend.services.deep_analytics import (
    get_payment_funnel,
    get_peer_benchmark,
    get_psp_performance,
    get_retry_journey,
    get_rfm_segments,
)
from backend.services.query_filters import date_clause, resolve_period_bounds
from backend.services.time_analytics import get_merchant_time_analytics


PERSIAN_TRANSLATION = str.maketrans("يكى۰۱۲۳۴۵۶۷۸۹", "یکی0123456789")


def _normalize(text: str) -> str:
    return " ".join(text.translate(PERSIAN_TRANSLATION).lower().split())


def _has(text: str, *terms: str) -> bool:
    return any(term in text for term in terms)


def detect_intent(message: str) -> str:
    text = _normalize(message)
    if re.search(r"\b\d{3,}\b", text) and _has(text, "تراکنش", "پیگیری", "سشن", "پرداخت", "وضعیت"):
        return "transaction"
    if _has(text, "مشتری", "خریدار", "ریزش", "وفادار", "طلایی", "rfm"):
        return "customers"
    if _has(text, "هم صنف", "هم‌صنف", "صنف", "بنچمارک", "benchmark", "رقبا"):
        return "benchmark"
    if _has(text, "درگاه", "psp", "بانک", "خطا", "ناموفق", "شکست", "فیلد"):
        return "payments"
    if _has(text, "تلاش", "retry", "ریتری", "مجدد"):
        return "retry"
    if _has(text, "بهترین ساعت", "چه ساعتی", "ساعت اوج", "روز پرفروش", "بهترین روز", "چه روزی", "فصل پرفروش"):
        return "time"
    if _has(text, "فروش", "درآمد", "gmv", "تبدیل", "عملکرد", "وضعیت کلی", "افت", "رشد", "چقدر", "چند"):
        return "overview"
    if _has(text, "ساعت", "روز", "زمان", "فصل", "بازه", "اوج", "چه موقع", "کی"):
        return "time"
    if _has(text, "فرصت", "پیشنهاد", "اقدام", "بهبود", "چکار", "چه کار"):
        return "opportunities"
    if "وضعیت" in text:
        return "overview"
    return "general"


def _max_date(merchant_key: str) -> Optional[date]:
    db = get_db()
    try:
        row = db.execute(
            "SELECT MAX(date(created_at)) AS max_date FROM fact_payment_sessions WHERE merchant_key=?",
            (merchant_key,),
        ).fetchone()
        return date.fromisoformat(row["max_date"]) if row and row["max_date"] else None
    finally:
        db.close()


def resolve_question_period(message: str, merchant_key: str) -> tuple[str, Optional[str], Optional[str]]:
    text = _normalize(message)
    if "دیروز" in text or "امروز" in text:
        maximum = _max_date(merchant_key)
        if maximum:
            target = maximum - timedelta(days=1) if "دیروز" in text else maximum
            return "custom", target.isoformat(), target.isoformat()
    if "هفته قبل" in text and "مقایسه" not in text:
        maximum = _max_date(merchant_key)
        if maximum:
            return "custom", (maximum - timedelta(days=13)).isoformat(), (maximum - timedelta(days=7)).isoformat()
    if "ماه قبل" in text and "مقایسه" not in text:
        maximum = _max_date(merchant_key)
        if maximum:
            return "custom", (maximum - timedelta(days=59)).isoformat(), (maximum - timedelta(days=30)).isoformat()
    if _has(text, "کل بازه", "همه داده", "از اول"):
        return "all", None, None
    if _has(text, "هفته", "7 روز", "۷ روز"):
        return "7d", None, None
    if _has(text, "فصل", "سه ماهه", "سه‌ماهه"):
        return "q_current", None, None
    if _has(text, "سال", "سالانه"):
        return "ytd", None, None
    return "30d", None, None


def _fact(
    fact_id: str,
    topic: str,
    label: str,
    value: str,
    query_id: str,
    formula: str,
    *,
    signal: str = "NEUTRAL",
    impact: Optional[str] = None,
) -> dict:
    return {
        "id": fact_id,
        "topic": topic,
        "label": label,
        "value": value,
        "query_id": query_id,
        "formula": formula,
        "signal": signal,
        "impact": impact,
    }


def _percentage(value: float) -> str:
    return f"{to_persian_digits(f'{value:.2f}')}٪"


def _count(value: int) -> str:
    return to_persian_digits(f"{value:,}")


def _overview_facts(merchant_key: str, period: str, start_date: Optional[str], end_date: Optional[str]) -> list[dict]:
    db = get_db()
    try:
        start, end, label = resolve_period_bounds(db, merchant_key, period, start_date, end_date)
        if not start or not end:
            return []
        row = db.execute(
            f"""SELECT COUNT(*) AS sessions,
                       SUM(CASE WHEN s.session_status='Verified' THEN 1 ELSE 0 END) AS verified,
                       SUM(CASE WHEN s.session_status='Failed' THEN 1 ELSE 0 END) AS failed,
                       SUM(CASE WHEN s.session_status='Verified' THEN s.amount ELSE 0 END) AS revenue,
                       SUM(CASE WHEN s.session_status='Failed' THEN s.amount ELSE 0 END) AS failed_value,
                       AVG(CASE WHEN s.session_status='Verified' THEN s.amount END) AS aov
                FROM fact_payment_sessions s
                WHERE s.merchant_key=? AND {date_clause('s')}""",
            (merchant_key, start, end),
        ).fetchone()
        sessions, verified = row["sessions"] or 0, row["verified"] or 0
        if not sessions:
            return []
        failed, revenue = row["failed"] or 0, row["revenue"] or 0
        failed_value, aov = row["failed_value"] or 0, round(row["aov"] or 0)
        conversion = verified / sessions * 100
        facts = [
            _fact("overview_period", "overview", "بازه محاسبه", label, "QRY_MERCHANT_OVERVIEW", "MIN/MAX تاریخ داده همان پذیرنده و فیلتر بازه"),
            _fact("overview_revenue", "overview", "فروش ناخالص موفق", format_irr(revenue), "QRY_MERCHANT_OVERVIEW", "SUM(amount) برای سشن‌های Verified همان پذیرنده"),
            _fact("overview_conversion", "overview", "نرخ تبدیل سشن", _percentage(conversion), "QRY_MERCHANT_OVERVIEW", "COUNT(session_status=Verified) ÷ COUNT(session_key)"),
            _fact("overview_sessions", "overview", "کل سشن‌های خرید", _count(sessions), "QRY_MERCHANT_OVERVIEW", "COUNT(DISTINCT session_key) در بازه"),
            _fact("overview_verified", "overview", "سشن‌های موفق", _count(verified), "QRY_MERCHANT_OVERVIEW", "COUNT(session_status=Verified)"),
            _fact("overview_failed", "overview", "سشن‌های ناموفق قطعی", _count(failed), "QRY_MERCHANT_OVERVIEW", "COUNT(session_status=Failed)"),
            _fact("overview_failed_value", "overview", "ارزش سشن‌های ناموفق", format_irr(failed_value), "QRY_MERCHANT_OVERVIEW", "SUM(amount) برای سشن‌های Failed؛ بدون تضمین بازیابی", signal="RISK", impact=f"ارزش سشن‌های ناموفق {format_irr(failed_value)} است؛ این مقدار تضمین بازیابی نیست."),
            _fact("overview_aov", "overview", "میانگین ارزش خرید موفق", format_irr(aov), "QRY_MERCHANT_OVERVIEW", "AVG(amount) برای سشن‌های Verified"),
        ]
        current_start, current_end = date.fromisoformat(start), date.fromisoformat(end)
        days = (current_end - current_start).days + 1
        previous_end = current_start - timedelta(days=1)
        previous_start = previous_end - timedelta(days=days - 1)
        previous = db.execute(
            """SELECT SUM(CASE WHEN session_status='Verified' THEN amount ELSE 0 END) AS revenue,
                      COUNT(*) AS sessions,
                      SUM(CASE WHEN session_status='Verified' THEN 1 ELSE 0 END) AS verified
               FROM fact_payment_sessions
               WHERE merchant_key=? AND created_at>=? AND created_at<date(?, '+1 day')""",
            (merchant_key, previous_start.isoformat(), previous_end.isoformat()),
        ).fetchone()
        previous_revenue = previous["revenue"] or 0
        if previous["sessions"] and previous_revenue:
            change = (revenue - previous_revenue) / previous_revenue * 100
            direction = "افزایش" if change >= 0 else "کاهش"
            facts.append(_fact(
                "overview_revenue_change", "overview", "تغییر فروش نسبت به بازه هم‌اندازه قبل",
                f"{direction} {_percentage(abs(change))}", "QRY_MERCHANT_PERIOD_COMPARISON",
                "(GMV بازه جاری − GMV بازه هم‌اندازه قبل) ÷ GMV بازه قبل",
                signal="UP" if change >= 0 else "DOWN",
            ))
        return facts
    finally:
        db.close()


def _opportunity_facts(merchant_key: str, period: str, start_date: Optional[str], end_date: Optional[str]) -> list[dict]:
    facts = []
    for index, item in enumerate(get_merchant_opportunities(merchant_key, period, start_date, end_date)[:3]):
        trace = item["traceability"]
        facts.append(_fact(
            f"opportunity_{index}", "opportunities", item["title_fa"], item["evidence_fa"],
            trace["query_id"], trace["formula"], signal=item.get("severity", "NEUTRAL"),
            impact=f"اثر مالی محاسبه‌شده: {item['impact_fa']}",
        ))
        facts[-1]["action"] = item["action_fa"]
    return facts


def _payment_facts(merchant_key: str, period: str, start_date: Optional[str], end_date: Optional[str]) -> list[dict]:
    facts = []
    psps = get_psp_performance(merchant_key, period, start_date, end_date)
    if psps:
        best = max(psps, key=lambda item: (item["success_rate"], item["total_attempts"]))
        weakest = min(psps, key=lambda item: (item["success_rate"], -item["total_attempts"]))
        facts.extend([
            _fact("payment_best_psp", "payments", "درگاه با بالاترین نرخ موفقیت تلاش", f"{best['psp_code']} با نرخ {_percentage(best['success_rate'])} از {_count(best['total_attempts'])} تلاش", "QRY_PSP_ATTEMPT_PERFORMANCE", "Verified attempts ÷ all attempts GROUP BY psp_code", signal="GOOD"),
            _fact("payment_weakest_psp", "payments", "درگاه با پایین‌ترین نرخ موفقیت تلاش", f"{weakest['psp_code']} با نرخ {_percentage(weakest['success_rate'])} از {_count(weakest['total_attempts'])} تلاش", "QRY_PSP_ATTEMPT_PERFORMANCE", "Verified attempts ÷ all attempts GROUP BY psp_code", signal="RISK"),
        ])
    funnel = get_payment_funnel(merchant_key, period, start_date, end_date)
    drops = [step for step in funnel if step["step_order"] > 1]
    if drops:
        largest = max(drops, key=lambda item: item["drop_count"])
        facts.append(_fact("payment_largest_funnel_drop", "payments", "بزرگ‌ترین ریزش قیف پرداخت", f"پیش از «{largest['step_name']}»: {_count(largest['drop_count'])} سشن، {_percentage(largest['drop_percentage'])} و {largest['drop_amount_formatted']}", "QRY_SESSION_PAYMENT_FUNNEL", "اختلاف تعداد و مبلغ هر مرحله سشن با مرحله قبل", signal="RISK", impact=f"مبلغ سشن‌های ریزش‌کرده در این مرحله {largest['drop_amount_formatted']} است؛ بازیابی آن تضمین‌شده نیست."))
    return facts


def _retry_facts(merchant_key: str, period: str, start_date: Optional[str], end_date: Optional[str]) -> list[dict]:
    facts = []
    for item in get_retry_journey(merchant_key, period, start_date, end_date)[:4]:
        facts.append(_fact(
            f"retry_{item['attempt_seq']}", "retry", item["title_fa"],
            f"{_count(item['session_count'])} تلاش ثبت‌شده | نرخ موفقیت {_percentage(item['success_rate'])}",
            "QRY_RETRY_JOURNEY", "Verified attempts ÷ attempts GROUP BY try_seq",
        ))
    return facts


def _customer_facts(merchant_key: str, period: str, start_date: Optional[str], end_date: Optional[str]) -> list[dict]:
    return [
        _fact(
            f"customer_{item['segment_id']}", "customers", item["name_fa"],
            f"{_count(item['customer_count'])} مشتری | سهم {_percentage(item['percentage'])} | فروش {item['total_revenue_formatted']}",
            "QRY_RFM_SEGMENTS", "NTILE چهارکی بر تازگی، تکرار و مبلغ سشن‌های موفق هر payer_card_key",
            signal="RISK" if item["segment_id"] == "at_risk" else "NEUTRAL",
        )
        for item in get_rfm_segments(merchant_key, period, start_date, end_date)
    ]


def _benchmark_facts(merchant_key: str, period: str, start_date: Optional[str], end_date: Optional[str]) -> list[dict]:
    benchmark = get_peer_benchmark(merchant_key, period, start_date, end_date)
    if not benchmark.get("has_data"):
        message = benchmark.get("privacy_message", "کوهورت امن کافی برای بنچمارک وجود ندارد.")
        return [_fact("benchmark_unavailable", "benchmark", "وضعیت بنچمارک هم‌صنفان", message, "QRY_SAFE_PEER_BENCHMARK", "نمایش فقط با حداقل ده پذیرنده هم‌صنف")]
    facts = []
    for index, metric in enumerate(benchmark["metrics"]):
        facts.append(_fact(
            f"benchmark_{index}", "benchmark", metric["metric_name"],
            f"پذیرنده: {metric['merchant_value']} | میانه هم‌صنفان: {metric['peer_average']} | چارک بالا: {metric['top_10_percentile']} | {metric['gap_fa']}",
            "QRY_SAFE_PEER_BENCHMARK", "میانه و چارک سوم کوهورت هم‌صنف با حداقل ده پذیرنده",
            signal=metric["status"],
        ))
    return facts


def _time_facts(merchant_key: str, period: str, start_date: Optional[str], end_date: Optional[str]) -> list[dict]:
    analytics = get_merchant_time_analytics(merchant_key, start_date, end_date, period)
    if not analytics.get("has_data"):
        return []
    active_days = [item for item in analytics["day_of_week_distribution"] if item["sessions"]]
    best_day = max(active_days, key=lambda item: item["revenue_irr"]) if active_days else None
    facts = [
        _fact("time_peak_hour", "time", "ساعت اوج فروش", f"{analytics['peak_hour']} با فروش {analytics['peak_hourly_revenue']}", "QRY_MERCHANT_TIME_ANALYTICS", "بیشترین SUM(amount سشن‌های Verified) GROUP BY hour", signal="GOOD"),
    ]
    if best_day:
        facts.append(_fact("time_best_day", "time", "روز هفته با بیشترین فروش", f"{best_day['day_name_fa']} با فروش {best_day['revenue_formatted']} و نرخ تبدیل {_percentage(best_day['conversion_rate'])}", "QRY_MERCHANT_TIME_ANALYTICS", "بیشترین SUM(amount سشن‌های Verified) GROUP BY day_of_week", signal="GOOD"))
    return facts


def _transaction_facts(message: str, merchant_key: str) -> list[dict]:
    match = re.search(r"\b\d{3,}\b", _normalize(message))
    if not match:
        return []
    tracking = match.group(0)
    db = get_db()
    try:
        row = db.execute(
            """SELECT s.session_key, s.session_status, s.amount, s.created_at, s.total_attempts,
                      COALESCE((SELECT a.psp_code FROM fact_payment_attempts a
                                WHERE a.merchant_key=s.merchant_key AND a.session_key=s.session_key
                                ORDER BY a.try_seq DESC LIMIT 1), '—') AS last_psp
               FROM fact_payment_sessions s WHERE s.merchant_key=? AND CAST(s.session_key AS TEXT)=? LIMIT 1""",
            (merchant_key, tracking),
        ).fetchone()
        if not row:
            return [_fact("transaction_not_found", "transaction", "نتیجه جست‌وجوی شماره پیگیری", "تراکنشی با این شماره در داده همین پذیرنده پیدا نشد.", "QRY_MERCHANT_TRANSACTION_EXACT", "session_key exact match با merchant_key استخراج‌شده از JWT")]
        status_map = {"Verified": "موفق", "Failed": "ناموفق", "Paid": "پرداخت‌شده", "Reversed": "برگشت‌خورده"}
        return [_fact(
            "transaction_exact", "transaction", "وضعیت تراکنش موردنظر",
            f"شماره پیگیری {to_persian_digits(row['session_key'])} | وضعیت {status_map.get(row['session_status'], row['session_status'])} | مبلغ {format_irr(row['amount'])} | {_count(row['total_attempts'] or 0)} تلاش | آخرین PSP: {row['last_psp']} | زمان {to_persian_digits(row['created_at'])}",
            "QRY_MERCHANT_TRANSACTION_EXACT", "session_key exact match با merchant_key استخراج‌شده از JWT",
            signal="GOOD" if row["session_status"] == "Verified" else "RISK",
        )]
    finally:
        db.close()


DEFAULT_SELECTION = {
    "overview": ["overview_revenue", "overview_revenue_change", "overview_conversion", "overview_sessions"],
    "opportunities": ["opportunity_0", "opportunity_1", "opportunity_2"],
    "payments": ["payment_weakest_psp", "payment_best_psp", "payment_largest_funnel_drop"],
    "retry": ["retry_1", "retry_2", "retry_3"],
    "customers": ["customer_at_risk", "customer_champions", "customer_loyal"],
    "benchmark": ["benchmark_0", "benchmark_1", "benchmark_unavailable"],
    "time": ["time_peak_hour", "time_best_day"],
    "transaction": ["transaction_exact", "transaction_not_found"],
    "general": ["overview_revenue", "overview_conversion", "overview_sessions", "opportunity_0"],
}


DEFAULT_OBSERVATION = {
    "overview": "نمای کلی عملکرد مالی و نرخ تبدیل پذیرنده",
    "opportunities": "مهم‌ترین فرصت‌های اقدام‌پذیر استخراج‌شده از داده",
    "payments": "عملکرد درگاه‌ها و نقاط ریزش قیف پرداخت",
    "retry": "عملکرد تلاش‌های مجدد پرداخت",
    "customers": "ترکیب رفتاری مشتریان بر اساس تحلیل آر اف ام",
    "benchmark": "جایگاه پذیرنده در کوهورت امن هم‌صنفان",
    "time": "الگوی زمانی فروش و نرخ تبدیل پذیرنده",
    "transaction": "نتیجه جست‌وجوی تراکنش در محدوده همین پذیرنده",
    "general": "خلاصه وضعیت داده‌محور پذیرنده",
}


DEFAULT_ACTION = {
    "overview": "روند فروش و نرخ تبدیل را کنار دلایل ریزش پرداخت بررسی کنید.",
    "opportunities": "اقدام پیشنهادی فرصت با اثر بالاتر را در اولویت بررسی عملیاتی قرار دهید.",
    "payments": "درگاه ضعیف‌تر و مرحله دارای بیشترین ریزش را در پایش فنی اولویت دهید.",
    "retry": "نرخ موفقیت تلاش‌های متوالی را پایش و مسیر تلاش مجدد را ساده‌تر کنید.",
    "customers": "برای سگمنت در معرض ریزش برنامه بازگشت و برای مشتریان وفادار برنامه حفظ طراحی کنید.",
    "benchmark": "شکاف با میانه و چارک بالای هم‌صنفان را به شاخص هدف دوره بعد تبدیل کنید.",
    "time": "ظرفیت فنی و برنامه فروش را با زمان‌های پرفروش هماهنگ کنید.",
    "transaction": "در صورت ناموفق بودن، توالی تلاش‌ها و درگاه آخر را در صفحه تراکنش بررسی کنید.",
    "general": "موضوع موردنظر را دقیق‌تر بپرسید تا تحلیل تخصصی همان بخش ارائه شود.",
}


def build_question_context(message: str, merchant_key: str, previous_questions: list[str] | None = None) -> dict:
    intent = detect_intent(message)
    if intent == "general":
        for previous in reversed(previous_questions or []):
            previous_intent = detect_intent(previous)
            if previous_intent != "general":
                intent = previous_intent
                break
    period, start_date, end_date = resolve_question_period(message, merchant_key)
    overview = _overview_facts(merchant_key, period, start_date, end_date)
    if not overview:
        return {"intent": intent, "facts": [], "preferred_ids": [], "observation": "داده‌ای برای این پرسش وجود ندارد.", "action": "ابتدا داده تراکنش را وارد کنید."}
    if intent == "transaction":
        specific = _transaction_facts(message, merchant_key)
    elif intent == "customers":
        specific = _customer_facts(merchant_key, period, start_date, end_date)
    elif intent == "benchmark":
        specific = _benchmark_facts(merchant_key, period, start_date, end_date)
    elif intent == "payments":
        specific = _payment_facts(merchant_key, period, start_date, end_date)
    elif intent == "retry":
        specific = _retry_facts(merchant_key, period, start_date, end_date)
    elif intent == "time":
        specific = _time_facts(merchant_key, period, start_date, end_date)
    elif intent == "opportunities":
        specific = _opportunity_facts(merchant_key, period, start_date, end_date)
    elif intent == "general":
        specific = _opportunity_facts(merchant_key, period, start_date, end_date)[:1]
    else:
        specific = []
    facts = specific + overview if specific else overview
    available = {fact["id"] for fact in facts}
    preferred = [fact_id for fact_id in DEFAULT_SELECTION[intent] if fact_id in available]
    if not preferred:
        preferred = [fact["id"] for fact in facts[:4]]
    return {
        "intent": intent,
        "facts": facts,
        "preferred_ids": preferred[:4],
        "observation": DEFAULT_OBSERVATION[intent],
        "action": next((fact.get("action") for fact in facts if fact.get("action")), DEFAULT_ACTION[intent]),
    }
