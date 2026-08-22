import argparse
from pathlib import Path

from backend.services.ingestion import process_csv_file, resolve_dataset

parser = argparse.ArgumentParser(description="ورود جریانی دیتاست زرین‌پال")
parser.add_argument("path", nargs="?", help="مسیر CSV؛ در صورت حذف، دیتاست کامل استاندارد جست‌وجو می‌شود")
parser.add_argument("--job-id", default="full_cli", help="شناسه ثابت برای ادامه امن عملیات")
args = parser.parse_args()
dataset = Path(args.path).expanduser().resolve() if args.path else resolve_dataset("full")
process_csv_file(dataset, args.job_id)
print("پردازش دیتاست با موفقیت تکمیل شد.")
