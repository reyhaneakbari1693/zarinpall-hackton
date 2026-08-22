#!/usr/bin/env python3
"""Smoke test لایه تحلیل AI و تطبیق بخش‌های عددی با موتور محاسبات."""

from __future__ import annotations

import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
# این آزمون عمداً شبکه را غیرفعال می‌کند تا هیچ داده پذیرنده‌ای ارسال نشود.
os.environ["AI_PROVIDER"] = "database-only-smoke"

from backend.database.connection import get_db
from backend.services.ai_service import process_chat
from backend.services.analytics import get_merchant_opportunities


def merchant_with_opportunity() -> str:
    db = get_db()
    try:
        row = db.execute(
            "SELECT merchant_key FROM fact_payment_sessions GROUP BY merchant_key "
            "ORDER BY COUNT(*) DESC LIMIT 1"
        ).fetchone()
    finally:
        db.close()
    if not row:
        raise RuntimeError("دیتابیس خالی است؛ ابتدا CSV را وارد کنید.")
    return str(row["merchant_key"])


async def main() -> int:
    merchant_key = sys.argv[1] if len(sys.argv) > 1 else merchant_with_opportunity()
    opportunities = get_merchant_opportunities(merchant_key)
    if not opportunities:
        raise RuntimeError("برای پذیرنده انتخاب‌شده فرصت قابل‌آزمون وجود ندارد.")
    expected = opportunities[0]
    result = await process_chat("مهم‌ترین فرصت قابل اقدام را توضیح بده.", merchant_key)
    reply = result["reply"]
    required = (
        "۱. عنوان رخداد:",
        "۲. شواهد عددی:",
        "۳. اثر مالی:",
        "۴. اقدام اجرایی پیشنهادی:",
        "۵. ردیابی‌پذیری:",
    )
    assert all(label in reply for label in required), "ساختار پنج‌مؤلفه‌ای رعایت نشده است."
    assert expected["evidence_fa"] in reply, "شواهد عددی با خروجی موتور محاسبات یکسان نیست."
    assert expected["impact_fa"] in reply, "اثر مالی با خروجی موتور محاسبات یکسان نیست."
    assert expected["traceability"]["query_id"] in reply, "شناسه ردیابی در پاسخ وجود ندارد."
    print(
        f"PASS | provider={result['provider']} | model={result['model']} | "
        f"merchant={merchant_key} | query={expected['traceability']['query_id']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
