from backend.database.connection import get_db, format_irr, format_toman
from backend.cache.redis_client import cache_get, cache_set

def get_platform_admin_overview() -> dict:
    cache_key = "admin:platform_overview"
    cached = cache_get(cache_key)
    if cached:
        return cached

    db = get_db()
    try:
        # Platform totals across all merchants
        tot_row = db.execute("""
            SELECT 
                COUNT(DISTINCT merchant_key) as total_merchants,
                COUNT(DISTINCT session_key) as total_sessions,
                COUNT(DISTINCT CASE WHEN session_status='Verified' THEN session_key END) as verified_sessions,
                SUM(amount) as total_gmv,
                SUM(CASE WHEN session_status='Verified' THEN amount ELSE 0 END) as verified_gmv,
                SUM(adjusted_fee) as total_fees
            FROM fact_payment_sessions
        """).fetchone()

        tot_sess = tot_row["total_sessions"] or 0
        ver_sess = tot_row["verified_sessions"] or 0
        tot_gmv = tot_row["total_gmv"] or 0
        ver_gmv = tot_row["verified_gmv"] or 0
        p_rate = round((ver_sess / tot_sess) * 100, 1) if tot_sess > 0 else 0

        # Merchant rankings
        merchant_rows = db.execute("""
            SELECT 
                merchant_key,
                category_title,
                COUNT(DISTINCT session_key) as sessions,
                COUNT(DISTINCT CASE WHEN session_status='Verified' THEN session_key END) as verified,
                SUM(CASE WHEN session_status='Verified' THEN amount ELSE 0 END) as gmv
            FROM fact_payment_sessions
            GROUP BY merchant_key, category_title
            ORDER BY gmv DESC
            LIMIT 20
        """).fetchall()

        merchants_list = []
        for r in merchant_rows:
            s = r["sessions"] or 0
            v = r["verified"] or 0
            g = r["gmv"] or 0
            rate = round((v / s) * 100, 1) if s > 0 else 0
            health_score = int(min(100, rate * 1.1))
            merchants_list.append({
                "merchant_key": r["merchant_key"],
                "category_title": r["category_title"] or "خدمات عمومی",
                "total_sessions": s,
                "verified_sessions": v,
                "conversion_rate": rate,
                "gmv_irr": g,
                "gmv_formatted": format_irr(g),
                "gmv_toman": format_toman(g),
                "health_score": health_score,
            })

        # Overall PSP health across platform
        psp_rows = db.execute("""
            SELECT 
                psp_code,
                COUNT(*) as total_attempts,
                SUM(CASE WHEN try_status='Verified' THEN 1 ELSE 0 END) as verified_attempts,
                SUM(CASE WHEN try_status!='Verified' THEN 1 ELSE 0 END) as failed_attempts,
                SUM(CASE WHEN try_status='Verified' THEN amount ELSE 0 END) as verified_gmv
            FROM fact_payment_attempts
            WHERE psp_code IS NOT NULL
            GROUP BY psp_code
            ORDER BY total_attempts DESC
        """).fetchall()

        psp_list = []
        for p in psp_rows:
            att = p["total_attempts"] or 0
            succ = p["verified_attempts"] or 0
            r = round((succ / att) * 100, 1) if att > 0 else 0
            psp_list.append({
                "psp_code": p["psp_code"],
                "total_attempts": att,
                "verified_attempts": succ,
                "failed_attempts": p["failed_attempts"] or 0,
                "success_rate": r,
                "verified_gmv_irr": p["verified_gmv"] or 0,
                "verified_gmv_formatted": format_irr(p["verified_gmv"] or 0),
            })

        result = {
            "platform_kpis": {
                "active_merchants_count": tot_row["total_merchants"] or 0,
                "total_platform_sessions": tot_sess,
                "verified_platform_sessions": ver_sess,
                "platform_conversion_rate": p_rate,
                "total_platform_gmv_irr": ver_gmv,
                "total_platform_gmv_formatted": format_irr(ver_gmv),
                "total_platform_gmv_toman": format_toman(ver_gmv),
            },
            "merchants": merchants_list,
            "platform_psp_health": psp_list,
        }

        cache_set(cache_key, result, ttl_sec=60)
        return result
    except Exception as e:
        print(f"[Admin Overview Error] {e}")
        return {
            "platform_kpis": {},
            "merchants": [],
            "platform_psp_health": [],
        }
    finally:
        db.close()
