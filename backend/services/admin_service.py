from backend.database.connection import get_db, format_irr, format_toman
from backend.cache.redis_client import cache_get, cache_set
from typing import Optional

def get_platform_admin_overview(
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    category_filter: Optional[str] = None,
    page: int = 1,
    limit: int = 15
) -> dict:
    cache_key = f"admin:overview:{search}:{status_filter}:{category_filter}:{page}:{limit}"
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

        # Build dynamic query for merchants
        where_clauses = ["1=1"]
        params = []

        if search:
            where_clauses.append("(merchant_key LIKE ? OR category_title LIKE ?)")
            params.extend([f"%{search}%", f"%{search}%"])

        if category_filter and category_filter != "ALL":
            where_clauses.append("category_title LIKE ?")
            params.append(f"%{category_filter}%")

        where_sql = " AND ".join(where_clauses)
        health_expr = "(100.0 * SUM(CASE WHEN session_status='Verified' THEN 1 ELSE 0 END) / NULLIF(COUNT(*),0))"
        having_sql = ""
        if status_filter == "healthy":
            having_sql = f"HAVING {health_expr} >= 69.5"
        elif status_filter == "warning":
            having_sql = f"HAVING {health_expr} >= 39.5 AND {health_expr} < 69.5"
        elif status_filter == "critical":
            having_sql = f"HAVING {health_expr} < 39.5"

        # Count total matching merchants
        count_sql = f"""
            SELECT COUNT(*) as total_filtered FROM (
                SELECT merchant_key, category_title
                FROM fact_payment_sessions
                WHERE {where_sql}
                GROUP BY merchant_key, category_title
                {having_sql}
            ) filtered_merchants
        """
        count_row = db.execute(count_sql, params).fetchone()
        total_filtered = count_row["total_filtered"] if count_row else 0

        # Fetch paginated list
        offset = (page - 1) * limit
        fetch_params = list(params)
        fetch_params.extend([limit, offset])

        query_sql = f"""
            SELECT 
                merchant_key,
                category_title,
                COUNT(DISTINCT session_key) as sessions,
                COUNT(DISTINCT CASE WHEN session_status='Verified' THEN session_key END) as verified,
                SUM(CASE WHEN session_status='Verified' THEN amount ELSE 0 END) as gmv
            FROM fact_payment_sessions
            WHERE {where_sql}
            GROUP BY merchant_key, category_title
            {having_sql}
            ORDER BY gmv DESC
            LIMIT ? OFFSET ?
        """
        merchant_rows = db.execute(query_sql, fetch_params).fetchall()

        merchants_list = []
        for r in merchant_rows:
            s = r["sessions"] or 0
            v = r["verified"] or 0
            g = r["gmv"] or 0
            rate = round((v / s) * 100, 1) if s > 0 else 0
            # امتیاز سلامت عیناً نرخ موفقیت محاسبه‌شده است؛ ضریب حدسی ممنوع است.
            health_score = int(round(rate))
            
            # Categorize health
            if health_score >= 70:
                h_status = "عالی"
                h_color = "emerald"
            elif health_score >= 40:
                h_status = "ریسک متوسط"
                h_color = "amber"
            else:
                h_status = "بحرانی"
                h_color = "rose"

            merchants_list.append({
                "merchant_key": r["merchant_key"],
                "merchant_name": f"پذیرنده {r['merchant_key']}",
                "category_title": r["category_title"] or "خدمات عمومی",
                "total_sessions": s,
                "verified_sessions": v,
                "conversion_rate": rate,
                "gmv_irr": g,
                "gmv_formatted": format_irr(g),
                "gmv_toman": format_toman(g),
                "health_score": health_score,
                "health_status": h_status,
                "health_color": h_color,
            })

        # Overall PSP health across platform
        psp_rows = db.execute("""
            SELECT 
                psp_code,
                COUNT(*) as total_attempts,
                SUM(CASE WHEN try_status='Verified' THEN 1 ELSE 0 END) as verified_attempts,
                SUM(CASE WHEN try_status='Failed' THEN 1 ELSE 0 END) as failed_attempts,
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
            "pagination": {
                "page": page,
                "limit": limit,
                "total_merchants": total_filtered,
                "total_pages": max(1, (total_filtered + limit - 1) // limit) if total_filtered else 1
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
            "pagination": {"page": 1, "limit": limit, "total_merchants": 0, "total_pages": 1},
            "merchants": [],
            "platform_psp_health": [],
        }
    finally:
        db.close()
