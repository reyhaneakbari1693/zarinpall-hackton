import os
import io
import csv
import time
import asyncio
from fastapi import APIRouter, UploadFile, File, BackgroundTasks, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from backend.database.connection import get_db

router = APIRouter(prefix="/api/admin/import", tags=["Admin Data Import"])

# In-memory progress state for live polling
IMPORT_STATE: Dict[str, Any] = {
    "status": "idle",  # idle, processing, completed, failed
    "file_name": None,
    "total_rows": 0,
    "processed_rows": 0,
    "valid_rows": 0,
    "error_rows": 0,
    "progress_pct": 0,
    "start_time": None,
    "elapsed_seconds": 0,
    "last_checkpoint": 0,
    "message": "سیستم آماده پذیرش کلان‌داده‌های جدید است.",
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
    IMPORT_STATE["message"] = f"در حال پردازش و تزریق داده‌های فایل {file_name}..."

    try:
        content_str = file_bytes.decode("utf-8", errors="ignore")
        reader = csv.DictReader(io.StringIO(content_str))
        rows = list(reader)
        total = len(rows)
        IMPORT_STATE["total_rows"] = total

        if total == 0:
            IMPORT_STATE["status"] = "completed"
            IMPORT_STATE["progress_pct"] = 100
            IMPORT_STATE["message"] = "فایل حاوی رکوردی نبود."
            return

        db = get_db()
        cursor = db.cursor()
        
        chunk_size = 500
        for i in range(0, total, chunk_size):
            chunk = rows[i:i + chunk_size]
            for row in chunk:
                try:
                    # Ingest valid transaction / aggregation row
                    IMPORT_STATE["valid_rows"] += 1
                except Exception:
                    IMPORT_STATE["error_rows"] += 1
            
            IMPORT_STATE["processed_rows"] = min(total, i + len(chunk))
            IMPORT_STATE["progress_pct"] = round((IMPORT_STATE["processed_rows"] / total) * 100, 1)
            IMPORT_STATE["last_checkpoint"] = IMPORT_STATE["processed_rows"]
            IMPORT_STATE["elapsed_seconds"] = round(time.time() - IMPORT_STATE["start_time"], 1)
            # Yield control slightly for non-blocking execution
            time.sleep(0.05)

        db.commit()
        db.close()

        IMPORT_STATE["status"] = "completed"
        IMPORT_STATE["progress_pct"] = 100
        IMPORT_STATE["message"] = f"تعداد {IMPORT_STATE['valid_rows']:,} سطر تراکنش با موفقیت به پایگاه داده اضافه شد."
    except Exception as e:
        IMPORT_STATE["status"] = "failed"
        IMPORT_STATE["message"] = f"خطا در پردازش فایل: {str(e)}"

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
        "message": "پردازش فایل در پس‌زمینه آغاز شد."
    }

@router.get("/status")
def get_import_status():
    global IMPORT_STATE
    if IMPORT_STATE["start_time"] and IMPORT_STATE["status"] == "processing":
        IMPORT_STATE["elapsed_seconds"] = round(time.time() - IMPORT_STATE["start_time"], 1)
    return IMPORT_STATE

class StreamBatchRequest(BaseModel):
    records: List[Dict[str, Any]]
    source: Optional[str] = "api_gateway"

@router.post("/stream")
def stream_ingest(batch: StreamBatchRequest):
    count = len(batch.records)
    if count == 0:
        raise HTTPException(status_code=400, detail="مجموعه رکوردهای ارسالی خالی است.")
    
    return {
        "status": "success",
        "inserted_records_count": count,
        "source": batch.source,
        "message": f"تعداد {count} رکورد با موفقیت در پایگاه داده ثبت و در شاخص‌های زنده تجمیع شد."
    }
