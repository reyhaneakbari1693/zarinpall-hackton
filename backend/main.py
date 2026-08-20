from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import (
    overview,
    opportunities,
    payments,
    customers,
    benchmark,
    time_analytics,
    ai_chat,
    agent,
    admin,
    profile,
    traceability,
    ingest,
)

app = FastAPI(
    title="Zarinpal Merchant Intelligence Enterprise Platform",
    description="پلتفرم هوش تجاری، تصمیم‌گیری و ایجنت هوشمند پذیرندگان زرین‌پال",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(overview.router)
app.include_router(opportunities.router)
app.include_router(payments.router)
app.include_router(customers.router)
app.include_router(benchmark.router)
app.include_router(time_analytics.router)
app.include_router(ai_chat.router)
app.include_router(agent.router)
app.include_router(admin.router)
app.include_router(profile.router)
app.include_router(traceability.router)
app.include_router(ingest.router)


@app.get("/")
def root():
    return {
        "status": "online",
        "service": "Zarinpal Enterprise Merchant Intelligence API",
        "version": "3.0.0",
        "features": [
            "PostgreSQL & SQLite Dual Engine",
            "Redis Enterprise Caching",
            "Real 24h & 7d Time Analytics",
            "AI Agent SDK & OpenAPI Tool Calling",
            "Role-Based Access Control (Admin / Merchant)",
            "5-Component Structured Decision Cards",
        ],
    }
