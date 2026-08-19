import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data", "zarinpal_analytics.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA busy_timeout=5000")
    return conn

def to_persian_digits(s: str) -> str:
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
