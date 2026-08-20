from fastapi import FastAPI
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
)

app = FastAPI(
    title="Zarinpal Merchant Intelligence Enterprise Platform",
    description="پلتفرم هوش تجاری، تصمیم‌گیری و ایجنت هوشمند پذیرندگان زرین‌پال",
    version="3.5.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
            "PostgreSQL & Redis Enterprise Caching",
        ],
    }
