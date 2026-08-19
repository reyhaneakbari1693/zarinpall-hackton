from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import (
    overview,
    opportunities,
    payments,
    customers,
    benchmark,
    ai_chat,
    traceability,
    ingest,
)

app = FastAPI(
    title="Zarinpal Merchant Intelligence API",
    description="پلتفرم هوش تجاری و تصمیم‌گیری پذیرندگان زرین‌پال",
    version="2.0.0",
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
app.include_router(ai_chat.router)
app.include_router(traceability.router)
app.include_router(ingest.router)


@app.get("/")
def root():
    return {
        "status": "online",
        "service": "Zarinpal Merchant Intelligence Platform (FastAPI)",
        "version": "2.0.0",
    }
