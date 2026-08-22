from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Optional


def _normalize_digits(value: str) -> str:
    return value.translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹", "0123456789"))


def jalali_to_gregorian(jy: int, jm: int, jd: int) -> date:
    jy += 1595
    days = -355668 + 365 * jy + (jy // 33) * 8 + ((jy % 33 + 3) // 4) + jd
    days += (jm - 1) * 31 if jm < 7 else (jm - 7) * 30 + 186
    gy = 400 * (days // 146097)
    days %= 146097
    if days > 36524:
        days -= 1
        gy += 100 * (days // 36524)
        days %= 36524
        if days >= 365:
            days += 1
    gy += 4 * (days // 1461)
    days %= 1461
    if days > 365:
        gy += (days - 1) // 365
        days = (days - 1) % 365
    gd = days + 1
    leap = gy % 4 == 0 and (gy % 100 != 0 or gy % 400 == 0)
    month_days = [31, 29 if leap else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    gm = 1
    for length in month_days:
        if gd <= length:
            break
        gd -= length
        gm += 1
    return date(gy, gm, gd)


def gregorian_to_jalali(value: date) -> tuple[int, int, int]:
    gy, gm, gd = value.year, value.month, value.day
    offsets = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
    gy2 = gy + 1 if gm > 2 else gy
    days = 355666 + 365 * gy + ((gy2 + 3) // 4) - ((gy2 + 99) // 100) + ((gy2 + 399) // 400) + gd + offsets[gm - 1]
    jy = -1595 + 33 * (days // 12053)
    days %= 12053
    jy += 4 * (days // 1461)
    days %= 1461
    if days > 365:
        jy += (days - 1) // 365
        days = (days - 1) % 365
    if days < 186:
        return jy, 1 + days // 31, 1 + days % 31
    return jy, 7 + (days - 186) // 30, 1 + (days - 186) % 30


def parse_user_date(value: str) -> date:
    clean = _normalize_digits(value.strip()).replace("-", "/")
    parts = [int(p) for p in clean.split("/") if p]
    if len(parts) != 3:
        raise ValueError("تاریخ باید در قالب سال/ماه/روز باشد")
    year, month, day = parts
    return jalali_to_gregorian(year, month, day) if year < 1700 else date(year, month, day)


def resolve_period_bounds(db, merchant_key: str, period: str, start_date: Optional[str] = None, end_date: Optional[str] = None) -> tuple[Optional[str], Optional[str], str]:
    row = db.execute(
        "SELECT MIN(date(created_at)) AS min_date, MAX(date(created_at)) AS max_date FROM fact_payment_sessions WHERE merchant_key=?",
        (merchant_key,),
    ).fetchone()
    if not row or not row["max_date"]:
        return None, None, "بدون داده"
    data_min, data_max = date.fromisoformat(row["min_date"]), date.fromisoformat(row["max_date"])
    if period == "custom":
        if not start_date or not end_date:
            raise ValueError("برای بازه سفارشی، تاریخ شروع و پایان الزامی است")
        start, end = parse_user_date(start_date), parse_user_date(end_date)
        if start > end:
            raise ValueError("تاریخ شروع نمی‌تواند بعد از تاریخ پایان باشد")
        label = f"بازه {start_date} تا {end_date}"
    elif period == "today":
        start = end = data_max
        label = "آخرین روز دارای داده"
    elif period == "7d":
        end, start, label = data_max, data_max - timedelta(days=6), "۷ روز آخر داده"
    elif period in {"q_current", "quarterly"}:
        jy, jm, _ = gregorian_to_jalali(data_max)
        quarter_start_month = ((jm - 1) // 3) * 3 + 1
        end, start, label = data_max, jalali_to_gregorian(jy, quarter_start_month, 1), "فصل شمسی جاری داده"
    elif period == "ytd":
        jy, _, _ = gregorian_to_jalali(data_max)
        end, start, label = data_max, jalali_to_gregorian(jy, 1, 1), "از ابتدای سال شمسی داده"
    elif period in {"all", "seasonal"}:
        start, end, label = data_min, data_max, "کل بازه داده"
    else:
        end, start, label = data_max, data_max - timedelta(days=29), "۳۰ روز آخر داده"
    return start.isoformat(), end.isoformat(), label


def date_clause(alias: str = "s") -> str:
    return f"{alias}.created_at >= ? AND {alias}.created_at < date(?, '+1 day')"


def iso_to_persian(value: str) -> str:
    jy, jm, jd = gregorian_to_jalali(datetime.fromisoformat(value[:10]).date())
    return f"{jy:04d}/{jm:02d}/{jd:02d}"
