#!/usr/bin/env python3
"""آزمون زنده قرارداد AI با داده کاملاً ساختگی و بدون ارسال داده پذیرنده."""

from __future__ import annotations

import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from backend.services.ai_service import _call_llm, _safe_interpretation


async def main() -> int:
    config = {
        "provider": "gemini",
        "model_name": os.getenv("AI_MODEL", "gemini-3.6-flash"),
        "api_key": os.getenv("GEMINI_API_KEY", ""),
    }
    if not config["api_key"]:
        raise RuntimeError("متغیر محیطی GEMINI_API_KEY تنظیم نشده است.")
    prompt = """این یک آزمون ساختگی و فاقد داده پذیرنده است.
فقط JSON با کلیدهای observation و recommended_action و selected_fact_ids برگردان.
selected_fact_ids باید یک آرایه خالی باشد.
در هیچ مقدار JSON رقم، مبلغ، درصد، تاریخ یا شناسه ننویس.
رخداد ساختگی: اصطکاکی در مسیر پرداخت دیده شده است.
درخواست: یک تفسیر و یک اقدام کیفی کوتاه به فارسی بنویس."""
    parsed = _safe_interpretation(await _call_llm(prompt, config))
    if not parsed:
        raise RuntimeError("مدل قرارداد JSON بدون عدد را رعایت نکرد یا پاسخ معتبر نداد.")
    print(f"PASS | model={config['model_name']} | قرارداد JSON بدون عدد رعایت شد")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
