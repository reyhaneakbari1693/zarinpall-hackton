#!/usr/bin/env python3
"""نمونه‌گیری چند سؤال واقعی از چت، بدون فراخوانی سرویس بیرونی."""

from __future__ import annotations

import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ["AI_PROVIDER"] = "database-only-smoke"

from backend.services.ai_service import process_chat


QUESTIONS = (
    "فروش من چقدر بوده؟",
    "چرا فروش دیروز افت کرد؟",
    "وضعیت درگاه‌ها چطور است؟",
    "کدام مشتریان در معرض ریزش هستند؟",
    "بهترین ساعت فروش چیست؟",
    "با هم‌صنفان چه وضعی دارم؟",
    "مهم‌ترین فرصت چیست؟",
)


async def main() -> int:
    merchant_key = sys.argv[1] if len(sys.argv) > 1 else "M145"
    answers = []
    for question in QUESTIONS:
        result = await process_chat(question, merchant_key)
        lines = result["reply"].splitlines()
        evidence = next((line for line in lines if line.startswith("• ")), "—")
        answers.append(result["reply"])
        print(f"{question} => {lines[0]} | {evidence}")
    if len(set(answers)) != len(answers):
        raise RuntimeError("حداقل دو سؤال پاسخ یکسان دریافت کردند.")
    print(f"PASS | {len(answers)} پاسخ متمایز برای پذیرنده {merchant_key}")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
