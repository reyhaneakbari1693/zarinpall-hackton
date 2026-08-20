from backend.database.connection import get_db, format_irr, format_toman
from backend.cache.redis_client import cache_get, cache_set

DAY_NAMES_FA = {
    6: "شنبه",
    0: "یکشنبه",
    1: "دوشنبه",
    2: "سه‌شنبه",
    3: "چهارشنبه",
    4: "پنج‌شنبه",
    5: "جمعه",
}

def get_merchant_time_analytics(merchant_key: str = "M145") -> dict:
    cache_key = f"time_analytics:{merchant_key}"
    cached = cache_get(cache_key)
    if cached:
        return cached

    db = get_db()
    try:
        # 1. 24-Hour Hourly Curve
        hourly_rows = db.execute("""
            SELECT 
                hour_of_day,
                SUM(total_sessions) as sessions,
                SUM(verified_sessions) as verified,
                SUM(verified_amount_irr) as revenue_irr
            FROM agg_merchant_hourly
            WHERE merchant_key = ?
            GROUP BY hour_of_day
            ORDER BY hour_of_day ASC
        """, (merchant_key,)).fetchall()

        hourly_map = {r["hour_of_day"]: r for r in hourly_rows}
        hourly_series = []
        for h in range(24):
            r = hourly_map.get(h)
            sess = r["sessions"] if r else 0
            ver = r["verified"] if r else 0
            rev = r["revenue_irr"] if r else 0
            rate = round((ver / sess) * 100, 1) if sess > 0 else 0
            hourly_series.append({
                "hour": f"{h:02d}:00",
                "hour_num": h,
                "sessions": sess,
                "verified": ver,
                "conversion_rate": rate,
                "revenue_irr": rev,
                "revenue_formatted": format_irr(rev),
            })

        # 2. 7-Day Day of Week Curve
        dow_rows = db.execute("""
            SELECT 
                day_of_week,
                SUM(total_sessions) as sessions,
                SUM(verified_sessions) as verified,
                SUM(verified_amount_irr) as revenue_irr
            FROM agg_merchant_hourly
            WHERE merchant_key = ?
            GROUP BY day_of_week
        """, (merchant_key,)).fetchall()

        dow_map = {r["day_of_week"]: r for r in dow_rows}
        dow_series = []
        for dow_idx in [6, 0, 1, 2, 3, 4, 5]:  # Saturday to Friday
            r = dow_map.get(dow_idx)
            sess = r["sessions"] if r else 0
            ver = r["verified"] if r else 0
            rev = r["revenue_irr"] if r else 0
            rate = round((ver / sess) * 100, 1) if sess > 0 else 0
            dow_series.append({
                "day_idx": dow_idx,
                "day_name_fa": DAY_NAMES_FA.get(dow_idx, f"روز {dow_idx}"),
                "sessions": sess,
                "verified": ver,
                "conversion_rate": rate,
                "revenue_irr": rev,
                "revenue_formatted": format_irr(rev),
            })

        # 3. Peak Hour Identification
        peak_row = max(hourly_series, key=lambda x: x["verified"]) if hourly_series else None
        peak_hour_str = peak_row["hour"] if peak_row else "14:00"

        # 4. 24x7 Heatmap Matrix
        heatmap_rows = db.execute("""
            SELECT day_of_week, hour_of_day, total_sessions, verified_sessions, verified_amount_irr
            FROM agg_merchant_hourly
            WHERE merchant_key = ?
        """, (merchant_key,)).fetchall()

        heatmap_cells = []
        for r in heatmap_rows:
            dow = r["day_of_week"]
            h = r["hour_of_day"]
            s = r["total_sessions"] or 0
            v = r["verified_sessions"] or 0
            rate = round((v / s) * 100, 1) if s > 0 else 0
            heatmap_cells.append({
                "day_of_week": dow,
                "day_name_fa": DAY_NAMES_FA.get(dow, ""),
                "hour_of_day": h,
                "sessions": s,
                "verified": v,
                "conversion_rate": rate,
                "intensity": min(100, int((v / (peak_row["verified"] or 1)) * 100)) if peak_row else 0,
            })

        result = {
            "merchant_key": merchant_key,
            "peak_hour": peak_hour_str,
            "peak_hourly_revenue": peak_row["revenue_formatted"] if peak_row else "۰ ریال",
            "hourly_distribution": hourly_series,
            "day_of_week_distribution": dow_series,
            "heatmap": heatmap_cells,
        }

        cache_set(cache_key, result, ttl_sec=120)
        return result
    except Exception as e:
        print(f"[Time Analytics Error] {e}")
        return {
            "merchant_key": merchant_key,
            "peak_hour": "14:00",
            "peak_hourly_revenue": "۰ ریال",
            "hourly_distribution": [],
            "day_of_week_distribution": [],
            "heatmap": [],
        }
    finally:
        db.close()
