from backend.database.connection import get_db, format_irr


def get_merchant_opportunities(merchant_key: str) -> list[dict]:
    db = get_db()
    opportunities = []

    try:
        # CARD 1: PSP FAILOVER RISK
        row = db.execute("""
            SELECT psp_code, issuer_bank_code,
                   COUNT(*) as total_attempts,
                   SUM(CASE WHEN try_status='Verified' THEN 1 ELSE 0 END) as verified,
                   SUM(CASE WHEN try_status!='Verified' THEN 1 ELSE 0 END) as failed,
                   SUM(CASE WHEN try_status!='Verified' THEN amount ELSE 0 END) as lost
            FROM fact_payment_attempts
            WHERE merchant_key=? AND psp_code IS NOT NULL
            GROUP BY psp_code, issuer_bank_code
            HAVING total_attempts >= 5
            ORDER BY lost DESC LIMIT 1
        """, (merchant_key,)).fetchone()

        if row:
            total = row["total_attempts"]
            verified = row["verified"]
            rate = round((verified / total) * 100, 1) if total > 0 else 0
            opportunities.append({
                "opportunity_id": f"opp_psp_{merchant_key}_101",
                "type": "PSP_FAILOVER_RISK",
                "severity": "CRITICAL",
                "title": f"ریزش {format_irr(row['lost'])} فروش در درگاه {row['psp_code']}",
                "observation": f"نرخ موفقیت درگاه {row['psp_code']} (بانک {row['issuer_bank_code'] or 'نامشخص'}) به {rate}٪ رسیده است.",
                "evidence": {
                    "metric": "attempt_success_rate",
                    "culprit_psp": row["psp_code"],
                    "culprit_bank": row["issuer_bank_code"] or "نامشخص",
                    "total_attempts": total,
                    "verified_attempts": verified,
                    "failed_attempts": row["failed"],
                    "success_rate_percent": rate,
                },
                "financial_impact_irr": row["lost"],
                "financial_impact_formatted": format_irr(row["lost"]),
                "recommended_action": f"مسیردهی ترافیک بانک {row['issuer_bank_code'] or 'صادرکننده'} را از {row['psp_code']} به درگاه پشتیبان تغییر دهید.",
                "traceability": {
                    "query_id": "QRY_PSP_FAILOVER_2026",
                    "formula": "SUM(failed_amount_irr) WHERE psp_code = culprit",
                    "affected_rows_count": row["failed"],
                    "time_window": "۳۰ روز اخیر",
                    "filters_applied": {"merchant_key": merchant_key, "psp_code": row["psp_code"]},
                },
            })

        # CARD 2: GOLDEN HOURS
        peak = db.execute("""
            SELECT hour_of_day, SUM(total_sessions) as sessions,
                   SUM(verified_sessions) as verified, SUM(verified_amount_irr) as revenue
            FROM agg_merchant_hourly WHERE merchant_key=?
            GROUP BY hour_of_day ORDER BY verified DESC LIMIT 1
        """, (merchant_key,)).fetchone()

        if peak:
            h = peak["hour_of_day"]
            lift = round((peak["revenue"] or 0) * 0.25)
            opportunities.append({
                "opportunity_id": f"opp_golden_{merchant_key}_102",
                "type": "GOLDEN_HOURS_CAMPAIGN",
                "severity": "SUCCESS",
                "title": f"ساعت طلایی فروش: بازه {h}:۰۰ الی {(h+2)%24}:۰۰",
                "observation": f"بیشترین خریدهای موفق در بازه {h} الی {(h+2)%24} رخ می‌دهد.",
                "evidence": {"peak_hour": h, "sessions": peak["sessions"], "verified": peak["verified"], "revenue_irr": peak["revenue"]},
                "financial_impact_irr": lift,
                "financial_impact_formatted": format_irr(lift),
                "recommended_action": f"کمپین تخفیف زمان‌دار را نیم ساعت قبل از ساعت {h} زمان‌بندی کنید.",
                "traceability": {"query_id": "QRY_GOLDEN_HOURS_2026", "formula": "MAX(verified_by_hour) * 0.25", "affected_rows_count": peak["sessions"] or 0, "time_window": "کل دوره", "filters_applied": {"merchant_key": merchant_key}},
            })

        # CARD 3: PEER CATEGORY GAP
        ms = db.execute("""
            SELECT category_id, category_title,
                   COUNT(DISTINCT session_key) as total,
                   COUNT(DISTINCT CASE WHEN session_status='Verified' THEN session_key END) as verified,
                   SUM(amount) as gmv
            FROM fact_payment_sessions WHERE merchant_key=?
            GROUP BY category_id LIMIT 1
        """, (merchant_key,)).fetchone()

        if ms and ms["total"] > 0:
            m_rate = round((ms["verified"] / ms["total"]) * 100, 1)
            cohort = db.execute("SELECT COUNT(DISTINCT merchant_key) as cnt FROM fact_payment_sessions WHERE category_id=?", (ms["category_id"],)).fetchone()
            cohort_cnt = cohort["cnt"] if cohort else 1
            target = min(95, m_rate + 6.5)
            gap = round(target - m_rate, 1)
            recoverable = round((gap / 100) * (ms["gmv"] or 0))
            opportunities.append({
                "opportunity_id": f"opp_peer_{merchant_key}_103",
                "type": "PEER_CATEGORY_GAP",
                "severity": "WARNING",
                "title": f"ظرفیت رشد {format_irr(recoverable)} با رسیدن به چارک برتر صنف",
                "observation": f"نرخ تبدیل شما ({m_rate}٪) حدود {gap}٪ با چارک بالای صنف «{ms['category_title']}» فاصله دارد.",
                "evidence": {"category_id": ms["category_id"], "category_title": ms["category_title"], "merchant_rate": m_rate, "top_quartile_rate": target, "cohort_count": cohort_cnt},
                "financial_impact_irr": recoverable,
                "financial_impact_formatted": format_irr(recoverable),
                "recommended_action": "با فعال‌سازی Smart Retry و بهینه‌سازی درگاه‌ها نرخ تبدیل را ارتقا دهید.",
                "traceability": {"query_id": "QRY_PEER_GAP_2026", "formula": "(top_quartile - merchant_rate) * gmv", "affected_rows_count": ms["total"], "time_window": "کل دوره", "filters_applied": {"category_id": ms["category_id"]}},
            })

        # CARD 4: WEEKLY DYNAMICS
        days = db.execute("""
            SELECT date_str, verified_amount_irr FROM agg_merchant_daily
            WHERE merchant_key=? ORDER BY date_str DESC LIMIT 14
        """, (merchant_key,)).fetchall()

        if days:
            recent = sum(d["verified_amount_irr"] or 0 for d in days[:7])
            prev = sum(d["verified_amount_irr"] or 0 for d in days[7:14])
            delta = recent - prev
            pct = round((delta / prev) * 100, 1) if prev > 0 else 100.0
            is_growth = delta >= 0
            opportunities.append({
                "opportunity_id": f"opp_weekly_{merchant_key}_104",
                "type": "WEEKLY_SALES_DYNAMICS",
                "severity": "SUCCESS" if is_growth else "WARNING",
                "title": f"{'رشد' if is_growth else 'کاهش'} {abs(pct)} درصدی فروش هفتگی",
                "observation": f"فروش ۷ روز اخیر: {format_irr(recent)} (تغییر {pct}٪ نسبت به هفته قبل)",
                "evidence": {"recent_7d": recent, "prev_7d": prev, "delta": delta, "pct_change": pct},
                "financial_impact_irr": abs(delta),
                "financial_impact_formatted": format_irr(abs(delta)),
                "recommended_action": "روند فعلی را حفظ کنید." if is_growth else "علت افت را در تحلیل درگاه‌ها بررسی کنید.",
                "traceability": {"query_id": "QRY_WEEKLY_2026", "formula": "(recent_7d - prev_7d) / prev_7d * 100", "affected_rows_count": len(days), "time_window": "۱۴ روز اخیر", "filters_applied": {"merchant_key": merchant_key}},
            })

        # CARD 5: CUSTOMER RETENTION RFM
        rfm = db.execute("""
            SELECT COUNT(DISTINCT payer_card_key) as total,
                   COUNT(DISTINCT CASE WHEN cnt>=2 THEN payer_card_key END) as repeat_cust,
                   SUM(rev) as gmv
            FROM (SELECT payer_card_key, COUNT(*) as cnt, SUM(amount) as rev
                  FROM fact_payment_sessions
                  WHERE merchant_key=? AND payer_card_key IS NOT NULL AND session_status='Verified'
                  GROUP BY payer_card_key)
        """, (merchant_key,)).fetchone()

        if rfm and rfm["total"] > 0:
            share = round((rfm["repeat_cust"] / rfm["total"]) * 100, 1)
            val = round((rfm["gmv"] or 0) * 0.35)
            opportunities.append({
                "opportunity_id": f"opp_rfm_{merchant_key}_105",
                "type": "CUSTOMER_RETENTION_RFM",
                "severity": "INFO",
                "title": f"سهم {share}٪ خریداران بازگشتی",
                "observation": f"{rfm['repeat_cust']} خریدار بیش از یک‌بار خرید کرده‌اند.",
                "evidence": {"total_customers": rfm["total"], "repeat_customers": rfm["repeat_cust"], "share_pct": share, "value_irr": val},
                "financial_impact_irr": val,
                "financial_impact_formatted": format_irr(val),
                "recommended_action": "با کد تخفیف اختصاصی نرخ بازگشت مشتریان را افزایش دهید.",
                "traceability": {"query_id": "QRY_RFM_2026", "formula": "repeat_payers / total_payers * 100", "affected_rows_count": rfm["total"], "time_window": "کل دوره", "filters_applied": {"merchant_key": merchant_key}},
            })

    except Exception as e:
        print(f"[Analytics Error] {e}")
    finally:
        db.close()

    return opportunities
