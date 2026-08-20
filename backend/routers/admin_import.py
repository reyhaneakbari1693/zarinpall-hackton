import os
import io
import csv
import time
import uuid
import asyncio
from fastapi import APIRouter, UploadFile, File, BackgroundTasks, HTTPException, Header, Query
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from backend.database.connection import get_db

router = APIRouter(prefix="/api/admin/import", tags=["Admin Data Import"])

# Active Ingestion API Keys
INGESTION_KEYS = {
    "zp_stream_live_99a8182b8120": {
        "key": "zp_stream_live_99a8182b8120",
        "name": "کلید اصلی درگاه پرداخت زرین‌پال",
        "created_at": "1403/05/12",
        "status": "active"
    }
}

IMPORT_STATE: Dict[str, Any] = {
    "status": "idle",
    "file_name": None,
    "total_rows": 0,
    "processed_rows": 0,
    "valid_rows": 0,
    "error_rows": 0,
    "progress_pct": 0,
    "start_time": None,
    "elapsed_seconds": 0,
    "last_checkpoint": 0,
    "message": "موتور ورود کلان‌داده آماده دریافت فایل است.",
}

def process_csv_chunks(file_bytes: bytes, file_name: str):
    global IMPORT_STATE
    IMPORT_STATE["status"] = "processing"
    IMPORT_STATE["file_name"] = file_name
    IMPORT_STATE["start_time"] = time.time()
    IMPORT_STATE["processed_rows"] = 0
    IMPORT_STATE["valid_rows"] = 0
    IMPORT_STATE["error_rows"] = 0
    IMPORT_STATE["progress_pct"] = 0
    IMPORT_STATE["message"] = f"در حال پردازش و استخراج سطرهای فایل {file_name}..."

    try:
        content_str = file_bytes.decode("utf-8", errors="ignore")
        reader = csv.DictReader(io.StringIO(content_str))
        rows = list(reader)
        total = len(rows)
        IMPORT_STATE["total_rows"] = total

        if total == 0:
            IMPORT_STATE["status"] = "completed"
            IMPORT_STATE["progress_pct"] = 100
            IMPORT_STATE["message"] = "فایل ارسالی خالی بود."
            return

        db = get_db()
        cursor = db.cursor()
        
        chunk_size = 500
        for i in range(0, total, chunk_size):
            chunk = rows[i:i + chunk_size]
            for r in chunk:
                try:
                    # Ingest session or attempt row
                    sess_key = r.get("session_key") or f"sess_{uuid.uuid4().hex[:12]}"
                    m_key = r.get("merchant_key", "M145")
                    term_key = r.get("terminal_key", "T318")
                    cat_id = r.get("category_id", "48160002")
                    cat_title = r.get("category_title", "ارائه دهنده خدمات اینترنت")
                    amount = int(float(r.get("amount", 1000000)))
                    adj_fee = int(float(r.get("adjusted_fee", 5000)))
                    s_status = r.get("session_status", "Verified")
                    created_at = r.get("created_at", "2026-08-20 12:00:00")
                    
                    # Insert into session table
                    cursor.execute("""
                        INSERT OR IGNORE INTO fact_payment_sessions (
                            session_key, terminal_key, merchant_key, category_id, category_title,
                            amount, adjusted_fee, session_status, total_attempts, has_verified_attempt, created_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)
                    """, (sess_key, term_key, m_key, cat_id, cat_title, amount, adj_fee, s_status, created_at))

                    IMPORT_STATE["valid_rows"] += 1
                except Exception:
                    IMPORT_STATE["error_rows"] += 1
            
            db.commit()
            IMPORT_STATE["processed_rows"] = min(total, i + len(chunk))
            IMPORT_STATE["progress_pct"] = round((IMPORT_STATE["processed_rows"] / total) * 100, 1)
            IMPORT_STATE["last_checkpoint"] = IMPORT_STATE["processed_rows"]
            IMPORT_STATE["elapsed_seconds"] = round(time.time() - IMPORT_STATE["start_time"], 1)
            time.sleep(0.02)

        db.close()
        IMPORT_STATE["status"] = "completed"
        IMPORT_STATE["progress_pct"] = 100
        IMPORT_STATE["message"] = f"تعداد {IMPORT_STATE['valid_rows']:,} سطر کلان‌داده با موفقیت در پایگاه داده ذخیره و ایندکس‌گذاری شد."
    except Exception as e:
        IMPORT_STATE["status"] = "failed"
        IMPORT_STATE["message"] = f"خطا در پردازش داده‌ها: {str(e)}"

@router.post("/upload")
async def upload_csv(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...)
):
    if not file.filename.endswith(('.csv', '.txt')):
        raise HTTPException(status_code=400, detail="فرمت فایل باید CSV یا TXT باشد.")

    file_bytes = await file.read()
    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="فایل ارسالی خالی است.")

    background_tasks.add_task(process_csv_chunks, file_bytes, file.filename)

    return {
        "status": "started",
        "file_name": file.filename,
        "file_size_bytes": len(file_bytes),
        "message": "بارگذاری موفق. پردازش در پس‌زمینه با موفقیت آغاز شد."
    }

@router.get("/status")
def get_import_status():
    global IMPORT_STATE
    if IMPORT_STATE["start_time"] and IMPORT_STATE["status"] == "processing":
        IMPORT_STATE["elapsed_seconds"] = round(time.time() - IMPORT_STATE["start_time"], 1)
    return IMPORT_STATE

# Key Management
@router.get("/keys")
def get_ingestion_keys():
    return list(INGESTION_KEYS.values())

class CreateKeyRequest(BaseModel):
    name: str

@router.post("/keys")
def create_ingestion_key(req: CreateKeyRequest):
    new_key_str = f"zp_stream_live_{uuid.uuid4().hex[:12]}"
    INGESTION_KEYS[new_key_str] = {
        "key": new_key_str,
        "name": req.name,
        "created_at": "1403/05/20",
        "status": "active"
    }
    return INGESTION_KEYS[new_key_str]

class StreamBatchRequest(BaseModel):
    records: List[Dict[str, Any]]
    source: Optional[str] = "api_gateway"

@router.post("/stream")
def stream_ingest(
    batch: StreamBatchRequest,
    x_ingestion_key: Optional[str] = Header(None, alias="X-Ingestion-Key")
):
    if not x_ingestion_key or x_ingestion_key not in INGESTION_KEYS:
        raise HTTPException(
            status_code=401,
            detail="کلید دسترسی استریمینگ معتبر نیست یا در هدر X-Ingestion-Key ارسال نشده است."
        )

    count = len(batch.records)
    if count == 0:
        raise HTTPException(status_code=400, detail="مجموعه رکوردهای ارسالی خالی است.")

    db = get_db()
    cursor = db.cursor()
    inserted = 0

    try:
        for r in batch.records:
            sess_key = r.get("session_key") or f"sess_{uuid.uuid4().hex[:12]}"
            m_key = r.get("merchant_key", "M145")
            term_key = r.get("terminal_key", "T318")
            cat_id = r.get("category_id", "48160002")
            cat_title = r.get("category_title", "ارائه دهنده خدمات اینترنت")
            amount = int(float(r.get("amount", 1000000)))
            adj_fee = int(float(r.get("adjusted_fee", 5000)))
            s_status = r.get("session_status", "Verified")
            created_at = r.get("created_at", "2026-08-20 12:00:00")

            cursor.execute("""
                INSERT OR IGNORE INTO fact_payment_sessions (
                    session_key, terminal_key, merchant_key, category_id, category_title,
                    amount, adjusted_fee, session_status, total_attempts, has_verified_attempt, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)
            """, (sess_key, term_key, m_key, cat_id, cat_title, amount, adj_fee, s_status, created_at))
            inserted += 1

        db.commit()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"خطا در ثبت استریم: {str(e)}")
    finally:
        db.close()

    return {
        "status": "success",
        "inserted_records_count": inserted,
        "source": batch.source,
        "message": f"تعداد {inserted} رکورد استریم با موفقیت در پایگاه داده ذخیره و شاخص‌های زنده به‌روزرسانی شدند."
    }
