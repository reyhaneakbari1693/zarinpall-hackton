from __future__ import annotations

import hashlib
import secrets
import uuid
from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Header, HTTPException, UploadFile
from pydantic import BaseModel, Field

from backend.auth.security import require_admin
from backend.database.connection import PROJECT_ROOT, get_db
from backend.services.ingestion import insert_records, parse_record, process_csv_file

router = APIRouter(prefix="/api/admin/import", tags=["Admin Data Import"])
STAGING_DIR = PROJECT_ROOT / "data" / "staging"


@router.post("/upload")
async def upload_csv(background_tasks: BackgroundTasks, file: UploadFile = File(...), _admin: dict = Depends(require_admin)):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in {".csv", ".txt"}:
        raise HTTPException(status_code=400, detail="فرمت فایل باید CSV یا TXT باشد.")
    STAGING_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}_{Path(file.filename or 'dataset.csv').name}"
    destination = STAGING_DIR / safe_name
    size = 0
    with destination.open("wb") as output:
        while chunk := await file.read(1024 * 1024):
            size += len(chunk)
            if size > 2 * 1024 * 1024 * 1024:
                output.close()
                destination.unlink(missing_ok=True)
                raise HTTPException(status_code=413, detail="حداکثر اندازه فایل ۲ گیگابایت است.")
            output.write(chunk)
    if size == 0:
        destination.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="فایل ارسالی خالی است.")
    job_id = f"upload_{uuid.uuid4().hex[:12]}"
    background_tasks.add_task(process_csv_file, destination, job_id)
    return {"status": "STARTED", "job_id": job_id, "file_name": file.filename, "file_size_bytes": size,
            "message": "فایل ذخیره شد و پردازش جریانی در پس‌زمینه آغاز گردید."}


@router.get("/status")
def get_import_status(_admin: dict = Depends(require_admin)):
    db = get_db()
    try:
        row = db.execute("SELECT * FROM import_checkpoints ORDER BY updated_at DESC LIMIT 1").fetchone()
        return dict(row) if row else {"status": "IDLE", "total_lines": 0, "processed_count": 0,
                                      "inserted_count": 0, "rejected_count": 0, "progress_pct": 0,
                                      "message": "موتور ورود داده آماده است؛ هنوز فایلی پردازش نشده است."}
    finally:
        db.close()


class CreateKeyRequest(BaseModel):
    name: str = Field(min_length=3, max_length=100)


@router.get("/keys")
def get_ingestion_keys(_admin: dict = Depends(require_admin)):
    db = get_db()
    try:
        return [dict(row) for row in db.execute("SELECT key_id, name, prefix, status, created_at FROM ingestion_api_keys ORDER BY created_at DESC").fetchall()]
    finally:
        db.close()


@router.post("/keys")
def create_ingestion_key(req: CreateKeyRequest, _admin: dict = Depends(require_admin)):
    raw_key = "zp_stream_" + secrets.token_urlsafe(32)
    digest = hashlib.sha256(raw_key.encode()).hexdigest()
    key_id = uuid.uuid4().hex
    db = get_db()
    try:
        db.execute("INSERT INTO ingestion_api_keys (key_id,key_hash,name,prefix) VALUES (?,?,?,?)",
                   (key_id, digest, req.name, raw_key[:16]))
        db.commit()
    finally:
        db.close()
    return {"key_id": key_id, "name": req.name, "key": raw_key, "prefix": raw_key[:16], "status": "active",
            "warning": "این کلید فقط همین یک‌بار نمایش داده می‌شود."}


class StreamBatchRequest(BaseModel):
    records: list[dict[str, Any]] = Field(min_length=1, max_length=10_000)
    source: Optional[str] = Field("api_gateway", max_length=100)


@router.post("/stream")
def stream_ingest(batch: StreamBatchRequest, x_ingestion_key: Optional[str] = Header(None, alias="X-Ingestion-Key")):
    if not x_ingestion_key:
        raise HTTPException(status_code=401, detail="هدر X-Ingestion-Key الزامی است.")
    digest = hashlib.sha256(x_ingestion_key.encode()).hexdigest()
    db = get_db()
    try:
        key = db.execute("SELECT key_id FROM ingestion_api_keys WHERE key_hash=? AND status='active'", (digest,)).fetchone()
        if not key:
            raise HTTPException(status_code=401, detail="کلید استریم معتبر نیست.")
        parsed = []
        rejected = 0
        for raw in batch.records:
            try:
                parsed.append(parse_record({k: "" if v is None else str(v) for k, v in raw.items()}))
            except (ValueError, TypeError, OverflowError):
                rejected += 1
        if not parsed:
            raise HTTPException(status_code=422, detail="هیچ رکورد معتبری در بسته وجود ندارد.")
        operations = insert_records(db, parsed)
        return {"status": "success", "accepted_records_count": len(parsed), "rejected_records_count": rejected,
                "database_operations": operations, "source": batch.source}
    finally:
        db.close()
