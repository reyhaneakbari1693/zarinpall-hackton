"""آزمون سبک end-to-end API؛ هیچ توکن یا راز را چاپ نمی‌کند."""
from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request


BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4000").rstrip("/")


def request(path: str, *, token: str | None = None, body: dict | None = None) -> tuple[int, dict]:
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    raw = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=raw, headers=headers, method="POST" if body is not None else "GET")
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            return response.status, json.loads(response.read())
    except urllib.error.HTTPError as error:
        return error.code, json.loads(error.read())


def login(username: str, password: str, role: str) -> str:
    status, data = request("/api/auth/login", body={"username": username, "password": password, "expected_role": role})
    assert status == 200, (status, data)
    return data["access_token"]


def main() -> None:
    status, _ = request("/api/overview")
    assert status == 401, f"overview بدون توکن باید 401 باشد، نه {status}"

    merchant = login("M145", "merchant123", "merchant")
    status, overview = request("/api/overview?period=all", token=merchant)
    assert status == 200 and overview["merchant_key"] == "M145"
    status, transactions = request("/api/transactions?limit=5", token=merchant)
    assert status == 200 and all(row["merchant_key"] == "M145" for row in transactions["items"])
    status, _ = request("/api/admin/transactions?limit=1", token=merchant)
    assert status == 403, f"پذیرنده نباید API ادمین را ببیند: {status}"

    admin = login("admin", "admin123", "admin")
    status, all_transactions = request("/api/admin/transactions?limit=5", token=admin)
    assert status == 200 and all_transactions["pagination"]["total"] >= transactions["pagination"]["total"]

    if transactions["items"]:
        tracking = transactions["items"][0]["session_key"]
        status, match = request(f"/api/transactions?search={tracking}", token=merchant)
        assert status == 200 and match["pagination"]["total"] == 1

    print(json.dumps({
        "status": "PASS",
        "unauthenticated_overview": 401,
        "merchant_sessions": transactions["pagination"]["total"],
        "platform_sessions": all_transactions["pagination"]["total"],
        "merchant_admin_access": 403,
        "tracking_search": "PASS",
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
