# معماری کلی پلتفرم هوش تجاری زرین‌پال (System Architecture Overview)

## ۱. نمای کلی
پلتفرم هوش تجاری زرین‌پال از یک ساختار چندلایه‌ای و رویدادمحور تشکیل شده است:

```
[ دیتای خام تراکنش‌ها (CSV / Streams) ]
                 │
                 ▼
[ خط لوله بارگذاری و ورکر پردازش (Worker Pipeline) ] ── (Checkpoint & Chunks)
                 │
                 ▼
[ پایگاه داده تحلیلی و جداول تجمعی (Database / Rollups) ]
                 │
                 ▼
[ لایه معنایی و موتور محاسبات (Analytics Engine) ]
                 │
                 ▼
[ لایه وب‌سرویس و امنیت مستأجر (API & Tenant Security) ]
                 │
                 ▼
[ رابط کاربری هوشمند فرانت‌اند (Next.js Dashboard + RTL + shadcn) ]
```

## ۲. مشخصات لایه‌ها
- **لایه ورود داده (`backend/services/ingestion.py` و `apps/worker`):** استخراج، اعتبارسنجی و بارگذاری chunkهای ۱۰٬۰۰۰ ردیفی با Checkpoint و idempotency.
- **لایه پایگاه داده (`backend/database` و `packages/database`):** مدل سشن/تلاش، WAL، rollupها و ایندکس‌های ترکیبی.
- **موتور تحلیلی (`backend/services` و `packages/analytics`):** SQL/Python مرجع محاسبه RFM، سلامت درگاه، زمان و بنچمارک.
- **لایه API (`backend/main.py` و `backend/routers`):** FastAPI، JWT/RBAC، tenant isolation و پاسخ‌های فارسی.
- **لایه وب (`src/app` و `src/components`):** Next.js App Router، RTL، Tailwind، الگوهای shadcn/ui و Material Design.
