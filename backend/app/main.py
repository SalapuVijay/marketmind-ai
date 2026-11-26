import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.db.mongodb import db_manager
from app.db.seed import seed_database

# Import routers
from app.api import auth, agents, reports, portfolio, watchlist, chat, market

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("marketmind.main")

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration
raw_origins = settings.ALLOWED_ORIGINS.split(",")
origins = [origin.strip() for origin in raw_origins if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API routers
app.include_router(auth.router, prefix=f"{settings.API_V1_STR}/auth", tags=["Authentication"])
app.include_router(agents.router, prefix=f"{settings.API_V1_STR}/agents", tags=["Multi-Agent Workflow"])
app.include_router(reports.router, prefix=f"{settings.API_V1_STR}/reports", tags=["Research Reports"])
app.include_router(portfolio.router, prefix=f"{settings.API_V1_STR}/portfolio", tags=["Portfolio Tracker"])
app.include_router(watchlist.router, prefix=f"{settings.API_V1_STR}/watchlist", tags=["Watchlist Manager"])
app.include_router(chat.router, prefix=f"{settings.API_V1_STR}/chat", tags=["AI Chat Assistant"])
app.include_router(market.router, prefix=f"{settings.API_V1_STR}/market", tags=["Market Data & Dashboard"])

@app.on_event("startup")
async def startup_event():
    logger.info("Initializing database connections...")
    db_manager.connect()
    logger.info("Running database seeders...")
    await seed_database()
    logger.info("MarketMind AI Backend successfully initialized.")

@app.get("/")
def read_root():
    return {
        "status": "online",
        "project": settings.PROJECT_NAME,
        "db_mode": db_manager.mode,
        "docs": "/docs"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME,
        "db_mode": db_manager.mode,
        "mock_agents": settings.USE_MOCK_AGENTS,
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
