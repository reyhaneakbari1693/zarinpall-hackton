from __future__ import annotations

from statistics import median
from typing import Optional

from backend.database.connection import format_irr, get_db, to_persian_digits
from backend.services.query_filters import date_clause, resolve_period_bounds

MIN_COHORT_MERCHANTS = 10


def _bounds(db, merchant_key: str, period: str, start_date: Optional[str], end_date: Optional[str]):
    return resolve_period_bounds(db, merchant_key, period, start_date, end_date)


def _percentile(values: list[float], fraction: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    idx = (len(ordered) - 1) * fraction
    lo, hi = int(idx), min(int(idx) + 1, len(ordered) - 1)
    return ordered[lo] + (ordered[hi] - ordered[lo]) * (idx - lo)


def get_payment_funnel(merchant_key: str, period: str = "30d", start_date: Optional[str] = None, end_date: Optional[str] = None) -> list[dict]:
    db = get_db()
    try:
        start, end, _ = _bounds(db, merchant_key, period, start_date, end_date)
        if not start:
            return []
        row = db.execute(
            f"""WITH flags AS (
                  SELECT s.session_key, s.amount, s.session_status,
                         MAX(CASE WHEN a.try_seq>0 THEN 1 ELSE 0 END) AS entered_gateway,
                         MAX(CASE WHEN a.try_seq>0 AND a.try_status IN ('InBank','Failed','Verified','Paid','Reversed') THEN 1 ELSE 0 END) AS sent_bank,
                         MAX(CASE WHEN a.settled_at IS NOT NULL THEN 1 ELSE 0 END) AS settled
                  FROM fact_payment_sessions s LEFT JOIN fact_payment_attempts a ON a.session_key=s.session_key
                  WHERE s.merchant_key=? AND {date_clause('s')}
                  GROUP BY s.session_key, s.amount, s.session_status)
                SELECT COUNT(*) AS total, SUM(entered_gateway) AS entered, SUM(sent_bank) AS bank,
                       SUM(CASE WHEN session_status='Verified' THEN 1 ELSE 0 END) AS verified, SUM(settled) AS settled,
                       SUM(amount) AS total_amount,
                       SUM(CASE WHEN entered_gateway=1 THEN amount ELSE 0 END) AS entered_amount,
                       SUM(CASE WHEN sent_bank=1 THEN amount ELSE 0 END) AS bank_amount,
                       SUM(CASE WHEN session_status='Verified' THEN amount ELSE 0 END) AS verified_amount,
                       SUM(CASE WHEN settled=1 THEN amount ELSE 0 END) AS settled_amount
                FROM flags""", (merchant_key, start, end)).fetchone()
        total = row["total"] or 0
        if total == 0:
            return []
        stages = [
            ("قصد خرید و ایجاد سشن", total, row["total_amount"] or 0),
            ("ورود به درگاه پرداخت", row["entered"] or 0, row["entered_amount"] or 0),
            ("ارسال تلاش به بانک", row["bank"] or 0, row["bank_amount"] or 0),
            ("تأیید نهایی پرداخت", row["verified"] or 0, row["verified_amount"] or 0),
            ("ثبت تسویه", row["settled"] or 0, row["settled_amount"] or 0),
        ]
        result = []
        previous_count, previous_amount = total, row["total_amount"] or 0
        for index, (name, count, amount) in enumerate(stages, start=1):
            drop_count = 0 if index == 1 else max(0, previous_count - count)
            drop_amount = 0 if index == 1 else max(0, previous_amount - amount)
            result.append({
                "step_order": index, "step_name": name, "session_count": count,
                "percentage_of_total": round(count / total * 100, 2), "total_amount_formatted": format_irr(amount),
                "drop_count": drop_count,
                "drop_percentage": round(drop_count / previous_count * 100, 2) if previous_count else 0,
                "drop_amount_formatted": format_irr(drop_amount),
            })
            previous_count, previous_amount = count, amount
        return result
    finally:
        db.close()


def get_psp_performance(merchant_key: str, period: str = "30d", start_date: Optional[str] = None, end_date: Optional[str] = None) -> list[dict]:
    db = get_db()
    try:
        start, end, _ = _bounds(db, merchant_key, period, start_date, end_date)
        if not start:
            return []
        rows = db.execute(
            f"""SELECT a.psp_code, COUNT(*) AS attempts,
                       SUM(CASE WHEN a.try_status='Verified' THEN 1 ELSE 0 END) AS verified,
                       SUM(CASE WHEN a.try_status='Failed' THEN 1 ELSE 0 END) AS failed,
                       AVG(a.init_time_ms) AS avg_latency
                FROM fact_payment_attempts a
                WHERE a.merchant_key=? AND a.try_seq>0 AND a.psp_code IS NOT NULL AND {date_clause('a')}
                GROUP BY a.psp_code ORDER BY attempts DESC""", (merchant_key, start, end)).fetchall()
        return [{
            "psp_code": r["psp_code"], "total_attempts": r["attempts"],
            "verified_attempts": r["verified"] or 0, "failed_attempts": r["failed"] or 0,
            "success_rate": round((r["verified"] or 0) / r["attempts"] * 100, 2) if r["attempts"] else 0,
            "avg_latency_ms": round(r["avg_latency"], 1) if r["avg_latency"] is not None else None,
        } for r in rows]
    finally:
        db.close()


def get_retry_journey(merchant_key: str, period: str = "30d", start_date: Optional[str] = None, end_date: Optional[str] = None) -> list[dict]:
    db = get_db()
    try:
        start, end, _ = _bounds(db, merchant_key, period, start_date, end_date)
        if not start:
            return []
        rows = db.execute(
            f"""SELECT a.try_seq, COUNT(*) AS attempts,
                       SUM(CASE WHEN a.try_status='Verified' THEN 1 ELSE 0 END) AS verified
                FROM fact_payment_attempts a
                WHERE a.merchant_key=? AND a.try_seq>0 AND {date_clause('a')}
                GROUP BY a.try_seq ORDER BY a.try_seq LIMIT 10""", (merchant_key, start, end)).fetchall()
        return [{
            "attempt_seq": r["try_seq"], "session_count": r["attempts"], "verified_count": r["verified"] or 0,
            "success_rate": round((r["verified"] or 0) / r["attempts"] * 100, 2) if r["attempts"] else 0,
            "title_fa": f"تلاش شماره {r['try_seq']}",
        } for r in rows]
    finally:
        db.close()


get_retry_intelligence = get_retry_journey


def get_rfm_segments(merchant_key: str, period: str = "30d", start_date: Optional[str] = None, end_date: Optional[str] = None) -> list[dict]:
    db = get_db()
    try:
        start, end, _ = _bounds(db, merchant_key, period, start_date, end_date)
        if not start:
            return []
        rows = db.execute(
            f"""WITH customer AS (
                  SELECT s.payer_card_key, MAX(date(s.created_at)) AS last_purchase,
                         COUNT(*) AS frequency, SUM(s.amount) AS monetary
                  FROM fact_payment_sessions s
                  WHERE s.merchant_key=? AND s.session_status='Verified' AND s.payer_card_key IS NOT NULL
                    AND {date_clause('s')}
                  GROUP BY s.payer_card_key),
                scored AS (
                  SELECT *, NTILE(4) OVER (ORDER BY last_purchase) AS r_score,
                            NTILE(4) OVER (ORDER BY frequency) AS f_score,
                            NTILE(4) OVER (ORDER BY monetary) AS m_score
                  FROM customer),
                segmented AS (
                  SELECT *, CASE
                    WHEN r_score>=3 AND f_score>=3 AND m_score>=3 THEN 'champions'
                    WHEN r_score<=2 AND f_score>=2 THEN 'at_risk'
                    WHEN f_score>=3 OR (r_score>=3 AND f_score>=2) THEN 'loyal'
                    ELSE 'promising' END AS segment_id FROM scored)
                SELECT segment_id, COUNT(*) AS customer_count, SUM(monetary) AS revenue
                FROM segmented GROUP BY segment_id""", (merchant_key, start, end)).fetchall()
        total_customers = sum(r["customer_count"] for r in rows)
        if not total_customers:
            return []
        metadata = {
            "champions": ("مشتریان طلایی", "تازه‌ترین، پرتکرارترین و باارزش‌ترین خریداران", "#10B981", "بالاترین ارزش"),
            "loyal": ("مشتریان وفادار", "خریداران با تکرار خرید بالا", "#3B82F6", "حفظ وفاداری"),
            "promising": ("مشتریان مستعد رشد", "خریداران تازه یا کم‌تکرار با ظرفیت رشد", "#F59E0B", "فرصت رشد"),
            "at_risk": ("مشتریان در معرض ریزش", "خریداران باسابقه که اخیراً بازنگشته‌اند", "#EF4444", "نیازمند اقدام"),
        }
        by_id = {r["segment_id"]: r for r in rows}
        result = []
        for segment_id in ("champions", "loyal", "promising", "at_risk"):
            r = by_id.get(segment_id)
            if not r:
                continue
            name, description, color, badge = metadata[segment_id]
            result.append({
                "segment_id": segment_id, "name_fa": name, "description": description,
                "customer_count": r["customer_count"], "percentage": round(r["customer_count"] / total_customers * 100, 2),
                "total_revenue_irr": r["revenue"] or 0, "total_revenue_formatted": format_irr(r["revenue"] or 0),
                "color_hex": color, "badge": badge,
            })
        return result
    finally:
        db.close()


def get_peer_benchmark(merchant_key: str, period: str = "30d", start_date: Optional[str] = None, end_date: Optional[str] = None) -> dict:
    empty = {"has_data": False, "category_title": "—", "sample_size": 0, "merchant_success_rate": 0,
             "category_median_success_rate": 0, "category_top_25_success_rate": 0,
             "monthly_recoverable_revenue_irr": 0, "metrics": []}
    db = get_db()
    try:
        start, end, _ = _bounds(db, merchant_key, period, start_date, end_date)
        if not start:
            return empty
        target = db.execute("SELECT category_id, category_title FROM fact_payment_sessions WHERE merchant_key=? LIMIT 1", (merchant_key,)).fetchone()
        if not target:
            return empty
        rows = db.execute(
            f"""SELECT s.merchant_key, COUNT(*) AS total,
                       SUM(CASE WHEN s.session_status='Verified' THEN 1 ELSE 0 END) AS verified,
                       SUM(s.amount) AS volume,
                       AVG(CASE WHEN s.session_status='Verified' THEN s.amount END) AS aov
                FROM fact_payment_sessions s
                WHERE s.category_id=? AND {date_clause('s')}
                GROUP BY s.merchant_key HAVING COUNT(*)>0""", (target["category_id"], start, end)).fetchall()
        if len(rows) < MIN_COHORT_MERCHANTS:
            return {**empty, "category_title": target["category_title"] or "—", "sample_size": len(rows),
                    "privacy_message": f"برای حفظ حریم خصوصی، بنچمارک فقط با حداقل {MIN_COHORT_MERCHANTS} پذیرنده فعال نمایش داده می‌شود."}
        rates = [(r["verified"] or 0) / r["total"] * 100 for r in rows]
        aovs = [float(r["aov"] or 0) for r in rows]
        target_row = next((r for r in rows if r["merchant_key"] == merchant_key), None)
        if not target_row:
            return empty
        merchant_rate = (target_row["verified"] or 0) / target_row["total"] * 100
        median_rate, top_rate = median(rates), _percentile(rates, 0.75)
        recoverable = max(0, round((top_rate - merchant_rate) / 100 * (target_row["volume"] or 0)))
        merchant_aov = float(target_row["aov"] or 0)
        median_aov = median(aovs)
        return {
            "has_data": True, "merchant_key": merchant_key, "category_title": target["category_title"],
            "sample_size": len(rows), "confidence_level": f"کوهورت امن شامل {len(rows)} پذیرنده",
            "merchant_success_rate": round(merchant_rate, 2), "category_median_success_rate": round(median_rate, 2),
            "category_top_25_success_rate": round(top_rate, 2), "monthly_recoverable_revenue_irr": recoverable,
            "metrics": [
                {"metric_name": "نرخ تبدیل سشن", "merchant_value": f"{to_persian_digits(f'{merchant_rate:.2f}')}٪", "peer_average": f"{to_persian_digits(f'{median_rate:.2f}')}٪", "top_10_percentile": f"{to_persian_digits(f'{top_rate:.2f}')}٪", "status": "ABOVE_AVERAGE" if merchant_rate >= median_rate else "NEEDS_IMPROVEMENT", "gap_fa": f"{to_persian_digits(f'{merchant_rate-median_rate:+.2f}')} واحد درصد نسبت به میانه"},
                {"metric_name": "میانگین ارزش خرید موفق", "merchant_value": format_irr(round(merchant_aov)), "peer_average": format_irr(round(median_aov)), "top_10_percentile": format_irr(round(_percentile(aovs, .75))), "status": "ABOVE_AVERAGE" if merchant_aov >= median_aov else "NEEDS_IMPROVEMENT", "gap_fa": format_irr(round(merchant_aov-median_aov))},
            ],
            "estimated_uplift_revenue": format_irr(recoverable),
            "recommended_focus": "در صورت پایین‌تر بودن نرخ تبدیل از چارک بالا، خطاهای PSP و سشن‌های بدون تلاش را اولویت‌بندی کنید.",
        }
    finally:
        db.close()
