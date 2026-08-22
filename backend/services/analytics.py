from __future__ import annotations

from typing import Optional

from backend.database.connection import format_irr, get_db, to_persian_digits
from backend.services.query_filters import date_clause, resolve_period_bounds


def check_date_range_has_data(start_date: Optional[str], end_date: Optional[str], merchant_key: str) -> bool:
    db = get_db()
    try:
        start, end, _ = resolve_period_bounds(db, merchant_key, "custom", start_date, end_date)
        if not start:
            return False
        return db.execute(
            f"SELECT 1 FROM fact_payment_sessions s WHERE s.merchant_key=? AND {date_clause('s')} LIMIT 1",
            (merchant_key, start, end),
        ).fetchone() is not None
    except (ValueError, TypeError):
        return False
    finally:
        db.close()


def _samples(db, merchant_key: str, start: str, end: str, where_sql: str, params: tuple = ()) -> list[dict]:
    rows = db.execute(
        f"""SELECT s.session_key, s.amount AS amount_irr, s.session_status,
                   COALESCE(s.first_psp, '—') AS psp_code, s.created_at
            FROM fact_payment_sessions s
            WHERE s.merchant_key=? AND {date_clause('s')} AND ({where_sql})
            ORDER BY s.created_at DESC LIMIT 3""",
        (merchant_key, start, end, *params),
    ).fetchall()
    return [{
        "session_key": str(r["session_key"]),
        "amount_irr": format_irr(r["amount_irr"]),
        "psp_code": r["psp_code"],
        "status_fa": "موفق" if r["session_status"] == "Verified" else "ناموفق",
        "created_at": r["created_at"],
    } for r in rows]


def get_merchant_opportunities(merchant_key: str, period: str = "30d", start_date: Optional[str] = None, end_date: Optional[str] = None) -> list[dict]:
    db = get_db()
    opportunities: list[dict] = []
    try:
        start, end, label = resolve_period_bounds(db, merchant_key, period, start_date, end_date)
        if not start or not end:
            return []
        culprit = db.execute(
            f"""WITH ranked AS (
                  SELECT a.session_key, a.psp_code, a.issuer_bank_code,
                         ROW_NUMBER() OVER (PARTITION BY a.session_key ORDER BY a.try_seq DESC) AS rn
                  FROM fact_payment_attempts a JOIN fact_payment_sessions s ON s.session_key=a.session_key
                  WHERE s.merchant_key=? AND s.session_status='Failed' AND a.try_seq>0 AND {date_clause('s')}
                )
                SELECT r.psp_code, r.issuer_bank_code, COUNT(*) AS failed_sessions, SUM(s.amount) AS lost_irr
                FROM ranked r JOIN fact_payment_sessions s ON s.session_key=r.session_key
                WHERE r.rn=1 AND r.psp_code IS NOT NULL
                GROUP BY r.psp_code, r.issuer_bank_code ORDER BY lost_irr DESC LIMIT 1""",
            (merchant_key, start, end),
        ).fetchone()
        if culprit and culprit["failed_sessions"]:
            psp, bank = culprit["psp_code"], culprit["issuer_bank_code"] or "نامشخص"
            count, lost = culprit["failed_sessions"], culprit["lost_irr"] or 0
            culprit_samples = db.execute(
                f"""WITH ranked AS (
                      SELECT a.session_key, a.psp_code,
                             ROW_NUMBER() OVER (PARTITION BY a.session_key ORDER BY a.try_seq DESC) AS rn
                      FROM fact_payment_attempts a JOIN fact_payment_sessions sx ON sx.session_key=a.session_key
                      WHERE sx.merchant_key=? AND sx.session_status='Failed' AND a.try_seq>0 AND {date_clause('sx')})
                    SELECT s.session_key, s.amount AS amount_irr, s.session_status, r.psp_code, s.created_at
                    FROM ranked r JOIN fact_payment_sessions s ON s.session_key=r.session_key
                    WHERE r.rn=1 AND r.psp_code=? ORDER BY s.created_at DESC LIMIT 3""",
                (merchant_key, start, end, psp),
            ).fetchall()
            opportunities.append({
                "opportunity_id": f"opp_psp_{merchant_key}", "type": "PSP_FAILOVER_BOTTLENECK", "severity": "CRITICAL",
                "title_fa": f"تمرکز شکست نهایی روی درگاه {psp}",
                "observation_fa": f"آخرین تلاش {to_persian_digits(f'{count:,}')} سشن ناموفق در {label} از درگاه {psp} و بانک {bank} عبور کرده است.",
                "evidence_fa": f"{to_persian_digits(f'{count:,}')} سشن ناموفق مستقل | مبلغ سشن‌ها: {format_irr(lost)}", "impact_fa": format_irr(lost),
                "action_fa": f"برای بانک {bank} در ساعات پرترافیک، اولویت مسیریابی {psp} را با PSP کم‌خطاتر مقایسه کنید.",
                "financial_impact_formatted": format_irr(lost),
                "traceability": {"query_id": "QRY_FAILED_SESSION_LAST_PSP", "formula": "SUM(amount) برای سشن‌های ناموفق بر اساس آخرین تلاش واقعی", "affected_rows_count": count, "target_period": label},
                "sample_transactions": [{
                    "session_key": str(r["session_key"]), "amount_irr": format_irr(r["amount_irr"]),
                    "psp_code": r["psp_code"], "status_fa": "ناموفق", "created_at": r["created_at"],
                } for r in culprit_samples],
            })
        abandoned = db.execute(
            f"""SELECT COUNT(*) AS cnt, SUM(s.amount) AS lost FROM fact_payment_sessions s
                WHERE s.merchant_key=? AND s.session_status='Failed' AND {date_clause('s')}
                AND NOT EXISTS (SELECT 1 FROM fact_payment_attempts a WHERE a.session_key=s.session_key AND a.try_seq>0 AND a.try_status!='NoAttempt')""",
            (merchant_key, start, end),
        ).fetchone()
        recovery = db.execute(
            f"""WITH stats AS (
                  SELECT s.session_key, s.session_status, MAX(a.try_seq) AS max_try
                  FROM fact_payment_sessions s JOIN fact_payment_attempts a ON a.session_key=s.session_key
                  WHERE s.merchant_key=? AND {date_clause('s')} AND a.try_seq>0
                  GROUP BY s.session_key, s.session_status)
                SELECT COUNT(*) AS retry_sessions, SUM(CASE WHEN session_status='Verified' THEN 1 ELSE 0 END) AS recovered
                FROM stats WHERE max_try>1""", (merchant_key, start, end)).fetchone()
        if abandoned and abandoned["cnt"]:
            retry_sessions = recovery["retry_sessions"] or 0
            recovery_rate = (recovery["recovered"] or 0) / retry_sessions if retry_sessions else 0
            lost, recoverable = abandoned["lost"] or 0, round((abandoned["lost"] or 0) * recovery_rate)
            abandoned_count_fa = to_persian_digits(f"{abandoned['cnt']:,}")
            recovery_rate_fa = to_persian_digits(f"{recovery_rate * 100:.1f}")
            opportunities.append({
                "opportunity_id": f"opp_abandoned_{merchant_key}", "type": "ZERO_ATTEMPT_ABANDONMENT", "severity": "HIGH",
                "title_fa": "سشن‌های رهاشده پیش از ورود به بانک", "observation_fa": f"{abandoned_count_fa} سشن در {label} بدون هیچ تلاش بانکی رها شده‌اند.",
                "evidence_fa": f"ارزش سشن‌ها {format_irr(lost)}؛ نرخ بازیابی تاریخی سشن‌های چندتلاش {recovery_rate_fa}٪ است.",
                "impact_fa": format_irr(recoverable), "financial_impact_formatted": format_irr(recoverable),
                "action_fa": "انتقال از سبد خرید به درگاه را بررسی و یادآوری لینک پرداخت را برای سشن‌های بدون تلاش فعال کنید.",
                "traceability": {"query_id": "QRY_ZERO_ATTEMPT_RECOVERY", "formula": "SUM(amount سشن بدون تلاش) × نرخ بازیابی واقعی سشن‌های چندتلاش", "affected_rows_count": abandoned["cnt"], "target_period": label},
                "sample_transactions": _samples(db, merchant_key, start, end, "s.session_status='Failed' AND NOT EXISTS (SELECT 1 FROM fact_payment_attempts a WHERE a.session_key=s.session_key AND a.try_seq>0)"),
            })
        peak = db.execute(
            f"""SELECT CAST(strftime('%H', s.created_at) AS INTEGER) AS hour, COUNT(*) AS sessions,
                       SUM(CASE WHEN s.session_status='Verified' THEN s.amount ELSE 0 END) AS revenue,
                       SUM(CASE WHEN s.session_status='Failed' THEN s.amount ELSE 0 END) AS lost
                FROM fact_payment_sessions s WHERE s.merchant_key=? AND {date_clause('s')}
                GROUP BY hour ORDER BY revenue DESC LIMIT 1""", (merchant_key, start, end)).fetchone()
        total_revenue = db.execute(
            f"SELECT SUM(CASE WHEN s.session_status='Verified' THEN s.amount ELSE 0 END) AS revenue FROM fact_payment_sessions s WHERE s.merchant_key=? AND {date_clause('s')}",
            (merchant_key, start, end)).fetchone()["revenue"] or 0
        if peak and peak["sessions"]:
            share = ((peak["revenue"] or 0) / total_revenue * 100) if total_revenue else 0
            peak_start_fa = to_persian_digits(f"{peak['hour']:02d}:00")
            peak_end_fa = to_persian_digits(f"{peak['hour']:02d}:59")
            peak_sessions_fa = to_persian_digits(f"{peak['sessions']:,}")
            opportunities.append({
                "opportunity_id": f"opp_peak_{merchant_key}", "type": "PEAK_HOUR_CAPACITY", "severity": "MEDIUM",
                "title_fa": f"ساعت اوج فروش واقعی: {peak_start_fa} تا {peak_end_fa}",
                "observation_fa": f"این ساعت {to_persian_digits(f'{share:.1f}')}٪ از فروش موفق {label} را ساخته است.",
                "evidence_fa": f"{peak_sessions_fa} سشن | فروش موفق {format_irr(peak['revenue'] or 0)}", "impact_fa": format_irr(peak["lost"] or 0),
                "action_fa": "ظرفیت سرور و سلامت PSPها را در این ساعت پایش و کمپین‌های زمان‌دار را با آن هم‌راستا کنید.",
                "financial_impact_formatted": format_irr(peak["lost"] or 0),
                "traceability": {"query_id": "QRY_PEAK_HOUR_ACTUAL", "formula": "SUM(verified session amount) GROUP BY created hour", "affected_rows_count": peak["sessions"], "target_period": label},
                "sample_transactions": _samples(db, merchant_key, start, end, "CAST(strftime('%H', s.created_at) AS INTEGER)=?", (peak["hour"],)),
            })
        return opportunities
    finally:
        db.close()
