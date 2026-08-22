import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import (
    auth,
    overview,
    opportunities,
    payments,
    customers,
    benchmark,
    time_analytics,
    ai_chat,
    ai_config,
    agent,
    admin,
    admin_import,
    profile,
    traceability,
    ingest,
    transactions,
)

app = FastAPI(
    title="Zarinpal Merchant Intelligence Enterprise Platform",
    description="پلتفرم هوش تجاری، تصمیم‌گیری و ایجنت هوشمند پذیرندگان زرین‌پال",
    version="3.5.0",
)

allowed_origins = [origin.strip() for origin in os.getenv(
    "CORS_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
).split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response

app.include_router(auth.router)
app.include_router(overview.router)
app.include_router(opportunities.router)
app.include_router(payments.router)
app.include_router(customers.router)
app.include_router(benchmark.router)
app.include_router(time_analytics.router)
app.include_router(ai_chat.router)
app.include_router(ai_config.router)
app.include_router(agent.router)
app.include_router(admin.router)
app.include_router(admin_import.router)
app.include_router(profile.router)
app.include_router(traceability.router)
app.include_router(ingest.router)
app.include_router(transactions.router)

@app.get("/health", include_in_schema=False)
def health():
    return {"status": "ok"}

@app.get("/")
def root():
    return {
        "status": "online",
        "service": "Zarinpal Enterprise Merchant Intelligence API",
        "version": "3.5.0",
        "features": [
            "JWT Role-Based Authentication (Admin / Merchant)",
            "Real Chunked Data Ingestion & Streaming",
            "Real Google Gemini & OpenAI SDK Integrations",
            "Deep Seasonal & Custom Date Range Analytics",
            "Interactive Deep-Dive Statistical Intelligence",
            "SQLite Analytics Store & Optional Redis-compatible Cache",
        ],
    }
