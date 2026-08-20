import os
import sqlite3
from typing import Any

DATABASE_URL = os.environ.get("DATABASE_URL", "")
SQLITE_DB_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "data",
    "zarinpal_analytics.db",
)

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
    conn = sqlite3.connect(SQLITE_DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    conn.execute("PRAGMA temp_store=MEMORY")
    conn.execute("PRAGMA busy_timeout=5000")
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
