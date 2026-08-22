#!/usr/bin/env python3
"""Smoke test مسیر HTTP چت‌بات با احراز هویت پذیرنده."""

from __future__ import annotations

import httpx


QUESTIONS = (
    "فروش من چقدر بوده؟",
    "وضعیت درگاه‌ها چطور است؟",
    "کدام مشتریان در معرض ریزش هستند؟",
    "بهترین ساعت فروش چیست؟",
)


def main() -> int:
    with httpx.Client(base_url="http://127.0.0.1:4000", timeout=30) as client:
        unauthenticated = client.post("/api/ai/chat", json={"message": QUESTIONS[0]})
        assert unauthenticated.status_code == 401, "چت بدون ورود باید رد شود."
        login = client.post("/api/auth/login", json={"username": "M145", "password": "merchant123"})
        login.raise_for_status()
        token = login.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        replies = []
        history = []
        for question in QUESTIONS:
            response = client.post("/api/ai/chat", headers=headers, json={"message": question, "history": history[-8:]})
            response.raise_for_status()
            reply = response.json()["reply"]
            assert all(label in reply for label in ("۱.", "۲.", "۳.", "۴.", "۵.")), "ساختار پنج‌مؤلفه‌ای ناقص است."
            replies.append(reply)
            history.extend(({"role": "user", "content": question}, {"role": "assistant", "content": reply}))
        assert len(set(replies)) == len(replies), "پرسش‌های متفاوت پاسخ تکراری گرفته‌اند."
    print(f"PASS | unauthenticated=401 | distinct_answers={len(replies)} | tenant=M145")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
