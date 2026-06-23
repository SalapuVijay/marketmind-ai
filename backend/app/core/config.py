import os
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "MarketMind AI"
    API_V1_STR: str = "/api"
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Databases
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    DATABASE_NAME: str = os.getenv("DATABASE_NAME", "marketmind_ai")
    REDIS_URI: str = os.getenv("REDIS_URI", "redis://localhost:6379")
    
    # AI Credentials
    OPENAI_API_KEY: Optional[str] = os.getenv("OPENAI_API_KEY", "")
    
    # Environment
    ENV: str = os.getenv("ENV", "development")
    
    # CORS allowed origins (comma-separated list)
    ALLOWED_ORIGINS: str = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001")
    
    # Fallback configs
    # If True or if OPENAI_API_KEY is not set, agents generate smart simulations.
    USE_MOCK_AGENTS: bool = True
    
    class Config:
        case_sensitive = True

settings = Settings()

# Auto-configure fallback if key is missing
if not settings.OPENAI_API_KEY:
    settings.USE_MOCK_AGENTS = True
else:
    settings.USE_MOCK_AGENTS = os.getenv("USE_MOCK_AGENTS", "false").lower() == "true"
