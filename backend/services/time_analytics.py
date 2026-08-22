from __future__ import annotations

from datetime import date
from typing import Optional

from backend.database.connection import format_irr, format_toman, get_db, to_persian_digits
from backend.services.query_filters import date_clause, gregorian_to_jalali, iso_to_persian, resolve_period_bounds

DAY_NAMES_FA = {6: "شنبه", 0: "یکشنبه", 1: "دوشنبه", 2: "سه‌شنبه", 3: "چهارشنبه", 4: "پنج‌شنبه", 5: "جمعه"}
SEASON_META = {
    "spring": ("بهار", "فروردین تا خرداد"), "summer": ("تابستان", "تیر تا شهریور"),
    "fall": ("پاییز", "مهر تا آذر"), "winter": ("زمستان", "دی تا اسفند"),
}


def _empty(merchant_key: str, period: str, start: Optional[str], end: Optional[str], message: str) -> dict:
    return {
        "merchant_key": merchant_key, "has_data": False, "empty_state_message": message,
        "period": period, "start_date": start, "end_date": end, "peak_hour": "—", "peak_hourly_revenue": "۰ ریال",
        "hourly_distribution": [], "day_of_week_distribution": [], "seasonal_distribution": [],
        "quarterly_distribution": [], "half_yearly_distribution": [], "custom_summary": {},
    }


def get_merchant_time_analytics(merchant_key: str, start_date: Optional[str] = None, end_date: Optional[str] = None, period: str = "30d") -> dict:
    db = get_db()
    try:
        start, end, label = resolve_period_bounds(db, merchant_key, period, start_date, end_date)
        if not start or not end:
            return _empty(merchant_key, period, start, end, "هنوز داده‌ای برای تحلیل زمانی وارد نشده است.")
        hourly_rows = db.execute(
            f"""SELECT CAST(strftime('%H', s.created_at) AS INTEGER) AS hour_of_day,
                       COUNT(*) AS sessions, SUM(CASE WHEN s.session_status='Verified' THEN 1 ELSE 0 END) AS verified,
                       SUM(CASE WHEN s.session_status='Verified' THEN s.amount ELSE 0 END) AS revenue
                FROM fact_payment_sessions s WHERE s.merchant_key=? AND {date_clause('s')}
                GROUP BY hour_of_day""", (merchant_key, start, end)).fetchall()
        if not hourly_rows:
            return _empty(merchant_key, period, start, end, f"در {label} هیچ سشنی ثبت نشده است.")
        hourly_map = {r["hour_of_day"]: r for r in hourly_rows}
        hourly = []
        for hour in range(24):
            r = hourly_map.get(hour)
            sessions, verified, revenue = (r["sessions"], r["verified"] or 0, r["revenue"] or 0) if r else (0, 0, 0)
            hourly.append({
                "hour": to_persian_digits(f"{hour:02d}:00"), "hour_num": hour, "sessions": sessions, "verified": verified,
                "conversion_rate": round(verified / sessions * 100, 2) if sessions else 0,
                "revenue_irr": revenue, "revenue_formatted": format_irr(revenue),
            })
        dow_rows = db.execute(
            f"""SELECT CAST(strftime('%w', s.created_at) AS INTEGER) AS day_of_week,
                       COUNT(*) AS sessions, SUM(CASE WHEN s.session_status='Verified' THEN 1 ELSE 0 END) AS verified,
                       SUM(CASE WHEN s.session_status='Verified' THEN s.amount ELSE 0 END) AS revenue
                FROM fact_payment_sessions s WHERE s.merchant_key=? AND {date_clause('s')}
                GROUP BY day_of_week""", (merchant_key, start, end)).fetchall()
        dow_map = {r["day_of_week"]: r for r in dow_rows}
        dow = []
        for index in (6, 0, 1, 2, 3, 4, 5):
            r = dow_map.get(index)
            sessions, verified, revenue = (r["sessions"], r["verified"] or 0, r["revenue"] or 0) if r else (0, 0, 0)
            dow.append({
                "day_idx": index, "day_name_fa": DAY_NAMES_FA[index], "sessions": sessions, "verified": verified,
                "conversion_rate": round(verified / sessions * 100, 2) if sessions else 0,
                "revenue_irr": revenue, "revenue_formatted": format_irr(revenue),
            })
        daily = db.execute(
            f"""SELECT date(s.created_at) AS day, COUNT(*) AS sessions,
                       SUM(CASE WHEN s.session_status='Verified' THEN 1 ELSE 0 END) AS verified,
                       SUM(CASE WHEN s.session_status='Verified' THEN s.amount ELSE 0 END) AS revenue
                FROM fact_payment_sessions s WHERE s.merchant_key=? AND {date_clause('s')}
                GROUP BY day ORDER BY day""", (merchant_key, start, end)).fetchall()
        season_stats = {key: {"revenue": 0, "sessions": 0} for key in SEASON_META}
        quarter_stats = {idx: {"revenue": 0, "sessions": 0} for idx in range(1, 5)}
        half_stats = {1: 0, 2: 0}
        for r in daily:
            _, jm, _ = gregorian_to_jalali(date.fromisoformat(r["day"]))
            season = "spring" if jm <= 3 else "summer" if jm <= 6 else "fall" if jm <= 9 else "winter"
            quarter = (jm - 1) // 3 + 1
            revenue = r["revenue"] or 0
            season_stats[season]["revenue"] += revenue
            season_stats[season]["sessions"] += r["sessions"]
            quarter_stats[quarter]["revenue"] += revenue
            quarter_stats[quarter]["sessions"] += r["sessions"]
            half_stats[1 if jm <= 6 else 2] += revenue
        total_revenue = sum(item["revenue"] for item in season_stats.values())
        seasonal = []
        for key in ("spring", "summer", "fall", "winter"):
            name, months = SEASON_META[key]
            revenue = season_stats[key]["revenue"]
            seasonal.append({
                "season_id": key, "name_fa": name, "months_fa": months,
                "share_pct": round(revenue / total_revenue * 100, 2) if total_revenue else 0,
                "revenue_irr": revenue, "revenue_formatted": format_irr(revenue), "revenue_toman": format_toman(revenue),
            })
        quarterly = []
        previous = None
        for q in range(1, 5):
            revenue = quarter_stats[q]["revenue"]
            growth = ((revenue - previous) / previous * 100) if previous else None
            quarterly.append({
                "quarter_id": f"Q{q}", "name_fa": f"سه‌ماهه {q} سال شمسی",
                "growth_pct": None if growth is None else round(growth, 2), "is_positive": growth is not None and growth >= 0,
                "revenue_irr": revenue, "revenue_formatted": format_irr(revenue), "revenue_toman": format_toman(revenue),
            })
            if revenue:
                previous = revenue
        half_yearly = []
        for half in (1, 2):
            revenue = half_stats[half]
            half_yearly.append({
                "half_id": f"H{half}", "name_fa": "نیمه اول سال" if half == 1 else "نیمه دوم سال",
                "share_pct": round(revenue / total_revenue * 100, 2) if total_revenue else 0,
                "revenue_irr": revenue, "revenue_formatted": format_irr(revenue), "revenue_toman": format_toman(revenue),
                "growth_fa": "محاسبه‌شده از سشن‌های موفق همین بازه",
            })
        peak = max(hourly, key=lambda item: item["revenue_irr"])
        total_sessions = sum(r["sessions"] for r in daily)
        total_verified = sum(r["verified"] or 0 for r in daily)
        day_count = (date.fromisoformat(end) - date.fromisoformat(start)).days + 1
        return {
            "merchant_key": merchant_key, "has_data": True, "period": period, "period_label": label,
            "start_date": iso_to_persian(start), "end_date": iso_to_persian(end),
            "peak_hour": peak["hour"], "peak_hourly_revenue": peak["revenue_formatted"],
            "hourly_distribution": hourly, "day_of_week_distribution": dow,
            "seasonal_distribution": seasonal, "quarterly_distribution": quarterly, "half_yearly_distribution": half_yearly,
            "custom_summary": {
                "start_date": iso_to_persian(start), "end_date": iso_to_persian(end), "days_count": day_count,
                "total_period_sessions": total_sessions, "total_period_verified": total_verified,
                "total_period_revenue": format_irr(total_revenue), "total_period_revenue_toman": format_toman(total_revenue),
                "avg_daily_revenue": format_irr(round(total_revenue / day_count)),
            },
        }
    finally:
        db.close()
