import uuid
from typing import Literal

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from pydantic import BaseModel

from backend.auth.security import require_admin
from backend.database.connection import get_db
from backend.services.ingestion import process_csv_file, resolve_dataset

router = APIRouter(prefix="/api/ingest", tags=["ingest"], dependencies=[Depends(require_admin)])


class IngestStartRequest(BaseModel):
    file_type: Literal["full", "sample"] = "full"


@router.get("/status")
def ingest_status(job_id: str | None = None):
    db = get_db()
    try:
        row = db.execute(
            "SELECT * FROM import_checkpoints WHERE job_id=?" if job_id else "SELECT * FROM import_checkpoints ORDER BY updated_at DESC LIMIT 1",
            (job_id,) if job_id else (),
        ).fetchone()
        if row:
            return dict(row)
        return {"job_id": job_id, "status": "IDLE", "total_lines": 0, "last_processed_line": 0,
                "processed_count": 0, "inserted_count": 0, "rejected_count": 0,
                "speed_rows_per_sec": 0, "estimated_remaining_sec": 0,
                "message": "هنوز هیچ فایل داده‌ای پردازش نشده است."}
    finally:
        db.close()


@router.post("/start")
def ingest_start(req: IngestStartRequest, background_tasks: BackgroundTasks):
    try:
        path = resolve_dataset(req.file_type)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    job_id = f"{req.file_type}_{path.stat().st_size}_{uuid.uuid4().hex[:8]}"
    background_tasks.add_task(process_csv_file, path, job_id)
    return {"message": "پردازش جریانی فایل آغاز شد.", "job_id": job_id, "file_name": path.name}
