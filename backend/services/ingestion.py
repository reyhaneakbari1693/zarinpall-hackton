from __future__ import annotations

import csv
import os
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterable

from backend.database.connection import PROJECT_ROOT, get_db

CHUNK_SIZE = 10_000
REQUIRED_COLUMNS = {"session_key", "try_seq", "merchant_key", "amount", "session_status", "try_status", "created_at"}
_ingest_lock = threading.Lock()


def resolve_dataset(file_type: str) -> Path:
    if file_type == "sample":
        candidates = [PROJECT_ROOT / "data" / "samples" / "sample_transactions.csv"]
    else:
        configured = os.getenv("ZARINPAL_DATASET_PATH", "").strip()
        candidates = ([Path(configured)] if configured else []) + [
            PROJECT_ROOT.parent / "other_challenge_data.csv",
            PROJECT_ROOT / "other_challenge_data.csv",
            PROJECT_ROOT / "data" / "raw" / "other_challenge_data.csv",
        ]
    for candidate in candidates:
        resolved = candidate.expanduser().resolve()
        if resolved.is_file():
            return resolved
    raise FileNotFoundError("فایل دیتاست پیدا نشد؛ مسیر را در ZARINPAL_DATASET_PATH تنظیم یا فایل را از پنل ادمین بارگذاری کنید.")


def _count_rows(path: Path) -> int:
    count = 0
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            count += block.count(b"\n")
    return max(0, count - 1)


def _integer(row: dict, name: str, *, minimum: int = 0) -> int:
    raw = (row.get(name) or "").strip()
    value = int(raw)
    if value < minimum:
        raise ValueError(f"{name} نامعتبر است")
    return value


def _optional_integer(row: dict, name: str):
    raw = (row.get(name) or "").strip()
    return int(raw) if raw else None


def parse_record(row: dict) -> tuple:
    missing = [name for name in REQUIRED_COLUMNS if not (row.get(name) or "").strip()]
    if missing:
        raise ValueError("ستون الزامی خالی: " + ", ".join(missing))
    session_status = row["session_status"].strip()
    try_status = row["try_status"].strip()
    if session_status not in {"Verified", "Failed", "Paid", "Reversed"} or try_status not in {"Verified", "Failed", "InBank", "NoAttempt", "Paid", "Reversed"}:
        raise ValueError("وضعیت تراکنش نامعتبر است")
    created_at = row["created_at"].strip()
    datetime.fromisoformat(created_at)
    return (
        _integer(row, "session_key"), _integer(row, "try_seq"), (row.get("terminal_key") or "").strip() or None,
        row["merchant_key"].strip(), (row.get("category_id") or "").strip() or None,
        (row.get("category_title") or "").strip() or None, _integer(row, "amount"),
        _optional_integer(row, "adjusted_fee"), session_status, try_status,
        (row.get("switch_response_code") or "").strip() or None, (row.get("psp_code") or "").strip() or None,
        (row.get("issuer_bank_code") or "").strip() or None, (row.get("payer_card_key") or "").strip() or None,
        (row.get("verify_type") or "").strip() or None, _optional_integer(row, "init_time_ms"),
        _optional_integer(row, "verify_time_ms"), created_at, (row.get("try_created_at") or "").strip() or None,
        (row.get("verified_at") or "").strip() or None, (row.get("settled_at") or "").strip() or None,
        (row.get("expire_in") or "").strip() or None,
    )


ATTEMPT_INSERT = """INSERT OR IGNORE INTO fact_payment_attempts (
 session_key, try_seq, terminal_key, merchant_key, category_id, category_title, amount, adjusted_fee,
 session_status, try_status, switch_response_code, psp_code, issuer_bank_code, payer_card_key, verify_type,
 init_time_ms, verify_time_ms, created_at, try_created_at, verified_at, settled_at, expire_in)
 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"""

SESSION_UPSERT = """INSERT INTO fact_payment_sessions (
 session_key, terminal_key, merchant_key, category_id, category_title, amount, adjusted_fee, session_status,
 total_attempts, has_verified_attempt, created_at, verified_at, first_psp, first_issuer_bank, payer_card_key)
 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
 ON CONFLICT(session_key) DO UPDATE SET
 terminal_key=excluded.terminal_key, merchant_key=excluded.merchant_key, category_id=excluded.category_id,
 category_title=excluded.category_title, amount=excluded.amount, adjusted_fee=excluded.adjusted_fee,
 session_status=CASE WHEN excluded.session_status='Verified' THEN 'Verified' WHEN fact_payment_sessions.session_status='Verified' THEN 'Verified' ELSE excluded.session_status END,
 total_attempts=(SELECT COUNT(*) FROM fact_payment_attempts a WHERE a.session_key=excluded.session_key AND a.try_seq>0),
 has_verified_attempt=MAX(fact_payment_sessions.has_verified_attempt, excluded.has_verified_attempt),
 verified_at=COALESCE(fact_payment_sessions.verified_at, excluded.verified_at),
 first_psp=COALESCE(fact_payment_sessions.first_psp, excluded.first_psp),
 first_issuer_bank=COALESCE(fact_payment_sessions.first_issuer_bank, excluded.first_issuer_bank),
 payer_card_key=COALESCE(fact_payment_sessions.payer_card_key, excluded.payer_card_key)"""


def insert_records(db, records: list[tuple]) -> int:
    before = db.total_changes
    db.executemany(ATTEMPT_INSERT, records)
    inserted_attempts = db.total_changes - before
    for rec in records:
        db.execute(SESSION_UPSERT, (
            rec[0], rec[2], rec[3], rec[4], rec[5], rec[6], rec[7], rec[8],
            1 if rec[1] > 0 else 0, 1 if rec[8] == "Verified" or rec[9] == "Verified" else 0,
            rec[17], rec[19], rec[11] if rec[1] > 0 else None, rec[12] if rec[1] > 0 else None, rec[13],
        ))
    db.commit()
    return max(0, inserted_attempts)


def rebuild_rollups(db) -> None:
    db.executescript("""
    UPDATE fact_payment_sessions
    SET total_attempts=(SELECT COUNT(*) FROM fact_payment_attempts a WHERE a.session_key=fact_payment_sessions.session_key AND a.try_seq>0),
        has_verified_attempt=EXISTS(SELECT 1 FROM fact_payment_attempts a WHERE a.session_key=fact_payment_sessions.session_key AND a.try_status='Verified');
    DELETE FROM agg_merchant_hourly;
    INSERT INTO agg_merchant_hourly
    SELECT merchant_key, CAST(strftime('%w', created_at) AS INTEGER), CAST(strftime('%H', created_at) AS INTEGER),
           COUNT(*), SUM(session_status='Verified'), SUM(amount), SUM(CASE WHEN session_status='Verified' THEN amount ELSE 0 END)
    FROM fact_payment_sessions GROUP BY merchant_key, strftime('%w', created_at), strftime('%H', created_at);
    DELETE FROM agg_merchant_daily;
    INSERT INTO agg_merchant_daily
    SELECT merchant_key, date(created_at), COUNT(*), SUM(session_status='Verified'), SUM(amount),
           SUM(CASE WHEN session_status='Verified' THEN amount ELSE 0 END), SUM(COALESCE(adjusted_fee,0))
    FROM fact_payment_sessions GROUP BY merchant_key, date(created_at);
    DELETE FROM agg_merchant_psp_performance;
    INSERT INTO agg_merchant_psp_performance
    SELECT merchant_key, psp_code, COALESCE(issuer_bank_code,'UNKNOWN_BANK'), COUNT(*),
           SUM(try_status='Verified'), SUM(try_status='Failed'), SUM(try_status='InBank'), AVG(init_time_ms),
           SUM(CASE WHEN try_status='Failed' THEN amount ELSE 0 END)
    FROM fact_payment_attempts WHERE try_seq>0 AND psp_code IS NOT NULL
    GROUP BY merchant_key, psp_code, COALESCE(issuer_bank_code,'UNKNOWN_BANK');
    """)
    db.commit()


def _checkpoint(db, *, job_id: str, path: Path, status: str, total: int, processed: int, inserted: int,
                rejected: int, started_at: str, started_clock: float, error: str | None = None) -> None:
    elapsed = max(time.monotonic() - started_clock, 0.001)
    speed = round(processed / elapsed, 1)
    eta = round(max(0, total - processed) / speed) if speed else 0
    now = datetime.now(timezone.utc).isoformat()
    stat = path.stat()
    db.execute("""INSERT INTO import_checkpoints (
      job_id,file_name,source_path,source_size,source_mtime,status,total_lines,last_processed_line,processed_count,
      inserted_count,rejected_count,speed_rows_per_sec,estimated_remaining_sec,started_at,updated_at,error_message)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(job_id) DO UPDATE SET status=excluded.status,total_lines=excluded.total_lines,
      last_processed_line=excluded.last_processed_line,processed_count=excluded.processed_count,
      inserted_count=excluded.inserted_count,rejected_count=excluded.rejected_count,
      speed_rows_per_sec=excluded.speed_rows_per_sec,estimated_remaining_sec=excluded.estimated_remaining_sec,
      updated_at=excluded.updated_at,error_message=excluded.error_message""",
      (job_id, path.name, str(path), stat.st_size, stat.st_mtime, status, total, processed, processed,
       inserted, rejected, speed, eta, started_at, now, error))
    db.commit()


def process_csv_file(path: Path, job_id: str) -> None:
    if not _ingest_lock.acquire(blocking=False):
        raise RuntimeError("یک عملیات ورود داده دیگر در حال اجرا است")
    db = get_db()
    started_clock = time.monotonic()
    started_at = datetime.now(timezone.utc).isoformat()
    try:
        stat = path.stat()
        previous = db.execute("SELECT * FROM import_checkpoints WHERE job_id=?", (job_id,)).fetchone()
        resume_line = 0
        if previous:
            if previous["source_size"] not in (0, stat.st_size) or previous["source_mtime"] not in (0, stat.st_mtime):
                raise RuntimeError("فایل مبدأ از زمان checkpoint تغییر کرده است؛ job_id جدید بسازید.")
            if previous["status"] == "COMPLETED":
                return
            resume_line = previous["last_processed_line"] or 0
            started_at = previous["started_at"]
        total = previous["total_lines"] if previous and previous["total_lines"] else _count_rows(path)
        inserted = previous["inserted_count"] if previous else 0
        rejected = previous["rejected_count"] if previous else 0
        _checkpoint(db, job_id=job_id, path=path, status="RUNNING", total=total, processed=resume_line,
                    inserted=inserted, rejected=rejected, started_at=started_at, started_clock=started_clock)
        buffer: list[tuple] = []
        processed = resume_line
        with path.open("r", encoding="utf-8-sig", newline="") as stream:
            reader = csv.DictReader(stream)
            if not reader.fieldnames or not REQUIRED_COLUMNS.issubset(set(reader.fieldnames)):
                raise ValueError("ساختار CSV با شِمای رسمی دیتاست تطابق ندارد")
            for line_number, row in enumerate(reader, start=1):
                if line_number <= resume_line:
                    continue
                processed = line_number
                try:
                    buffer.append(parse_record(row))
                except (ValueError, TypeError, OverflowError):
                    rejected += 1
                if len(buffer) >= CHUNK_SIZE:
                    inserted += insert_records(db, buffer)
                    buffer.clear()
                    _checkpoint(db, job_id=job_id, path=path, status="RUNNING", total=total, processed=processed,
                                inserted=inserted, rejected=rejected, started_at=started_at, started_clock=started_clock)
            if buffer:
                inserted += insert_records(db, buffer)
        rebuild_rollups(db)
        _checkpoint(db, job_id=job_id, path=path, status="COMPLETED", total=total, processed=processed,
                    inserted=inserted, rejected=rejected, started_at=started_at, started_clock=started_clock)
    except Exception as exc:
        try:
            _checkpoint(db, job_id=job_id, path=path, status="FAILED", total=locals().get("total", 0),
                        processed=locals().get("processed", 0), inserted=locals().get("inserted", 0),
                        rejected=locals().get("rejected", 0), started_at=started_at, started_clock=started_clock, error=str(exc))
        finally:
            raise
    finally:
        db.close()
        _ingest_lock.release()
