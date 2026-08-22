#!/usr/bin/env python3
"""آزمون زنده مدل‌های Gemini بدون ذخیره یا چاپ کلید API."""

from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.request

API_ROOT = "https://generativelanguage.googleapis.com/v1beta"
PREFERRED_MODELS = (
    "gemini-3.6-flash",
    "gemini-3.7-flash",
    "gemini-3.5-flash",
    "gemini-2.5-flash-lite",
)


def request_json(url: str, payload: dict | None = None, timeout: int = 60) -> tuple[int, dict]:
    body = json.dumps(payload).encode("utf-8") if payload is not None else None
    request = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST" if body is not None else "GET",
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        try:
            return error.code, json.loads(error.read().decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return error.code, {"error": {"message": "پاسخ خطای غیرقابل‌خواندن از Google"}}


def error_message(payload: dict) -> str:
    error = payload.get("error", {})
    return str(error.get("message") or error.get("status") or "خطای نامشخص")[:180]


def main() -> int:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("خطا: متغیر محیطی GEMINI_API_KEY تنظیم نشده است.", file=sys.stderr)
        return 2

    status, listing = request_json(f"{API_ROOT}/models?key={api_key}", timeout=30)
    if status != 200:
        print(f"دریافت فهرست مدل‌ها ناموفق بود: HTTP {status} — {error_message(listing)}", file=sys.stderr)
        return 1

    supported = {
        item.get("name", "").removeprefix("models/")
        for item in listing.get("models", [])
        if "generateContent" in item.get("supportedGenerationMethods", [])
    }
    configured = os.getenv("AI_MODEL", "").strip()
    candidates = tuple(dict.fromkeys(([configured] if configured else []) + list(PREFERRED_MODELS)))
    candidates = tuple(model for model in candidates if model in supported)
    if not candidates:
        print("هیچ مدل Flash سازگار با generateContent برای این کلید پیدا نشد.", file=sys.stderr)
        return 1

    payload = {"contents": [{"parts": [{"text": "فقط به فارسی بنویس: اتصال برقرار است"}]}]}
    for model in candidates:
        started = time.perf_counter()
        status, response = request_json(
            f"{API_ROOT}/models/{model}:generateContent?key={api_key}", payload, timeout=60
        )
        latency = round((time.perf_counter() - started) * 1000)
        if status == 200:
            parts = response.get("candidates", [{}])[0].get("content", {}).get("parts", [])
            text = "".join(str(part.get("text", "")) for part in parts).strip()
            print(f"مدل پاسخ‌گو: {model} | زمان پاسخ: {latency} ms | پاسخ: {text[:100]}")
            return 0
        print(f"مدل {model}: HTTP {status} — {error_message(response)}")

    print("هیچ‌یک از مدل‌های آزمایش‌شده پاسخ موفق ندادند.", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
