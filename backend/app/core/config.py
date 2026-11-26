import os
from pathlib import Path
from typing import Optional
from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

# Load backend/.env explicitly regardless of current working directory
BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BACKEND_DIR / ".env")


class Settings(BaseSettings):
    PROJECT_NAME: str = "MarketMind AI"
    API_V1_STR: str = "/api"

    # Security
    SECRET_KEY: str = "09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Databases
    MONGODB_URI: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "marketmind_ai"
    REDIS_URI: str = "redis://localhost:6379"

    # AI Credentials
    OPENAI_API_KEY: Optional[str] = ""

    # Environment
    ENV: str = "development"

    # CORS allowed origins (comma-separated list)
    ALLOWED_ORIGINS: str = (
        "http://localhost:3000,http://localhost:3001,"
        "http://127.0.0.1:3000,http://127.0.0.1:3001,"
        "https://marketmind-ai-one.vercel.app"
    )

    # Execution & RAG toggles
    USE_MOCK_AGENTS: bool = True
    USE_LIGHTWEIGHT_RAG: bool = True
    USE_CELERY: bool = False

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()

# Auto-configure fallback if OpenAI key is missing
if not settings.OPENAI_API_KEY:
    settings.USE_MOCK_AGENTS = True
else:
    settings.USE_MOCK_AGENTS = os.getenv("USE_MOCK_AGENTS", "false").lower() == "true"
