import os
import sqlite3
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATABASE_URL = os.environ.get("DATABASE_URL", "")
SQLITE_DB_PATH = Path(
    os.environ.get("ZARINPAL_DB_PATH", PROJECT_ROOT / "data" / "zarinpal_analytics.db")
).resolve()

SQLITE_SCHEMA = """
CREATE TABLE IF NOT EXISTS fact_payment_attempts (
    session_key INTEGER NOT NULL,
    try_seq INTEGER NOT NULL,
    terminal_key TEXT,
    merchant_key TEXT NOT NULL,
    category_id TEXT,
    category_title TEXT,
    amount INTEGER NOT NULL CHECK(amount >= 0),
    adjusted_fee INTEGER,
    session_status TEXT NOT NULL,
    try_status TEXT NOT NULL,
    switch_response_code TEXT,
    psp_code TEXT,
    issuer_bank_code TEXT,
    payer_card_key TEXT,
    verify_type TEXT,
    init_time_ms INTEGER,
    verify_time_ms INTEGER,
    created_at TEXT NOT NULL,
    try_created_at TEXT,
    verified_at TEXT,
    settled_at TEXT,
    expire_in TEXT,
    PRIMARY KEY (session_key, try_seq)
);
CREATE TABLE IF NOT EXISTS fact_payment_sessions (
    session_key INTEGER PRIMARY KEY,
    terminal_key TEXT,
    merchant_key TEXT NOT NULL,
    category_id TEXT,
    category_title TEXT,
    amount INTEGER NOT NULL CHECK(amount >= 0),
    adjusted_fee INTEGER,
    session_status TEXT NOT NULL,
    total_attempts INTEGER DEFAULT 0,
    has_verified_attempt INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    verified_at TEXT,
    first_psp TEXT,
    first_issuer_bank TEXT,
    payer_card_key TEXT
);
CREATE TABLE IF NOT EXISTS import_checkpoints (
    job_id TEXT PRIMARY KEY,
    file_name TEXT NOT NULL,
    source_path TEXT,
    source_size INTEGER DEFAULT 0,
    source_mtime REAL DEFAULT 0,
    status TEXT NOT NULL,
    total_lines INTEGER DEFAULT 0,
    last_processed_line INTEGER DEFAULT 0,
    processed_count INTEGER DEFAULT 0,
    inserted_count INTEGER DEFAULT 0,
    rejected_count INTEGER DEFAULT 0,
    speed_rows_per_sec REAL DEFAULT 0,
    estimated_remaining_sec INTEGER DEFAULT 0,
    started_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    error_message TEXT
);
CREATE TABLE IF NOT EXISTS agg_merchant_hourly (
    merchant_key TEXT NOT NULL,
    day_of_week INTEGER NOT NULL,
    hour_of_day INTEGER NOT NULL,
    total_sessions INTEGER DEFAULT 0,
    verified_sessions INTEGER DEFAULT 0,
    total_amount_irr INTEGER DEFAULT 0,
    verified_amount_irr INTEGER DEFAULT 0,
    PRIMARY KEY (merchant_key, day_of_week, hour_of_day)
);
CREATE TABLE IF NOT EXISTS agg_merchant_daily (
    merchant_key TEXT NOT NULL,
    date_str TEXT NOT NULL,
    total_sessions INTEGER DEFAULT 0,
    verified_sessions INTEGER DEFAULT 0,
    total_amount_irr INTEGER DEFAULT 0,
    verified_amount_irr INTEGER DEFAULT 0,
    adjusted_fee_sum INTEGER DEFAULT 0,
    PRIMARY KEY (merchant_key, date_str)
);
CREATE TABLE IF NOT EXISTS agg_merchant_psp_performance (
    merchant_key TEXT NOT NULL,
    psp_code TEXT NOT NULL,
    issuer_bank_code TEXT NOT NULL,
    total_attempts INTEGER DEFAULT 0,
    verified_attempts INTEGER DEFAULT 0,
    failed_attempts INTEGER DEFAULT 0,
    inbank_attempts INTEGER DEFAULT 0,
    avg_init_time_ms REAL DEFAULT 0,
    total_failed_amount_irr INTEGER DEFAULT 0,
    PRIMARY KEY (merchant_key, psp_code, issuer_bank_code)
);
CREATE TABLE IF NOT EXISTS merchant_profiles (
    merchant_key TEXT PRIMARY KEY,
    merchant_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    settlement_iban TEXT,
    settlement_bank TEXT,
    auto_settlement INTEGER DEFAULT 1,
    notifications_sms INTEGER DEFAULT 1,
    notifications_email INTEGER DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS ingestion_api_keys (
    key_id TEXT PRIMARY KEY,
    key_hash TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    prefix TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_attempts_merchant_date ON fact_payment_attempts(merchant_key, created_at, session_status);
CREATE INDEX IF NOT EXISTS idx_attempts_merchant_session ON fact_payment_attempts(merchant_key, session_key, try_seq);
CREATE INDEX IF NOT EXISTS idx_attempts_psp_bank ON fact_payment_attempts(merchant_key, psp_code, try_status, issuer_bank_code);
CREATE INDEX IF NOT EXISTS idx_attempts_card ON fact_payment_attempts(merchant_key, payer_card_key);
CREATE INDEX IF NOT EXISTS idx_attempts_category_date ON fact_payment_attempts(category_id, created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_merchant_date ON fact_payment_sessions(merchant_key, created_at, session_status);
CREATE INDEX IF NOT EXISTS idx_sessions_category_date ON fact_payment_sessions(category_id, created_at, merchant_key);
"""


def _ensure_sqlite_schema(conn: sqlite3.Connection) -> None:
    conn.executescript(SQLITE_SCHEMA)
    # Older databases predate the extended checkpoint columns.
    columns = {row[1] for row in conn.execute("PRAGMA table_info(import_checkpoints)")}
    migrations = {
        "source_path": "TEXT",
        "source_size": "INTEGER DEFAULT 0",
        "source_mtime": "REAL DEFAULT 0",
        "inserted_count": "INTEGER DEFAULT 0",
        "rejected_count": "INTEGER DEFAULT 0",
        "estimated_remaining_sec": "INTEGER DEFAULT 0",
    }
    for name, ddl in migrations.items():
        if name not in columns:
            conn.execute(f"ALTER TABLE import_checkpoints ADD COLUMN {name} {ddl}")
    conn.commit()

def get_db():
    """
    Returns an active database connection.
    If DATABASE_URL is set to postgresql://..., it uses psycopg2/sqlalchemy;
    otherwise, connects to high-performance SQLite in WAL mode.
    """
    if DATABASE_URL.startswith("postgresql://") or DATABASE_URL.startswith("postgres://"):
        import psycopg2
        import psycopg2.extras
        conn = psycopg2.connect(DATABASE_URL)
        conn.cursor_factory = psycopg2.extras.RealDictCursor
        return conn

    # Default: High-throughput SQLite in WAL Mode
    SQLITE_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(SQLITE_DB_PATH), timeout=10, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    conn.execute("PRAGMA temp_store=MEMORY")
    conn.execute("PRAGMA busy_timeout=5000")
    _ensure_sqlite_schema(conn)
    return conn

def to_persian_digits(s: Any) -> str:
    if s is None:
        return ""
    persian = "۰۱۲۳۴۵۶۷۸۹"
    return "".join(persian[int(c)] if c.isdigit() else c for c in str(s))

def format_irr(amount: int) -> str:
    rounded = round(amount or 0)
    formatted = f"{rounded:,}"
    return f"{to_persian_digits(formatted)} ریال"

def format_toman(amount: int) -> str:
    toman = round((amount or 0) / 10)
    formatted = f"{toman:,}"
    return f"{to_persian_digits(formatted)} تومان"
