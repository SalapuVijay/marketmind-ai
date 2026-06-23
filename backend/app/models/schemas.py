from pydantic import BaseModel, Field, EmailStr
from typing import List, Dict, Any, Optional
from datetime import datetime

# Auth Schemas
class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    email: str
    password: str

class UserOut(BaseModel):
    id: str = Field(..., alias="_id")
    username: str
    email: str
    role: str
    created_at: Optional[datetime] = None

    class Config:
        populate_by_name = True

class Token(BaseModel):
    access_token: str
    token_type: str
    username: str
    role: str

class TokenData(BaseModel):
    user_id: Optional[str] = None

# Watchlist Schemas
class WatchlistUpdate(BaseModel):
    symbol: str

class WatchlistOut(BaseModel):
    symbols: List[str]

# Portfolio Schemas
class PortfolioItem(BaseModel):
    symbol: str
    shares: float = Field(..., gt=0)
    average_cost: float = Field(..., gt=0)

class PortfolioOut(BaseModel):
    symbol: str
    shares: float
    average_cost: float
    current_price: float
    total_value: float
    total_gain: float
    gain_percentage: float

# Chat Schemas
class ChatQuery(BaseModel):
    ticker: str
    query: str

class ChatResponse(BaseModel):
    response: str
    sources: List[str]
    timestamp: datetime

# Agent Run & Log Schemas
class AgentProgressLog(BaseModel):
    timestamp: str
    agent_name: str
    message: str
    progress_pct: int
    status: str  # 'running', 'completed', 'failed'

class AgentRunOut(BaseModel):
    run_id: str
    ticker: str
    status: str
    progress_pct: int
    logs: List[AgentProgressLog]
    created_at: datetime

# Report Schemas
class AgentScores(BaseModel):
    news_sentiment: float  # -100 to +100
    fundamental_score: float  # 0 to 100
    technical_score: float  # 0 to 100
    trend_score: float  # 0 to 100
    risk_score: float  # 0 to 100 (lower is better, or dynamic)
    confidence_score: float  # 0 to 100

class ReportOut(BaseModel):
    id: str = Field(..., alias="_id")
    ticker: str
    timestamp: datetime
    overall_recommendation: str  # 'BUY', 'HOLD', 'SELL'
    scores: AgentScores
    analysis_markdown: str
    price_at_analysis: float
    risk_meter: str  # 'LOW', 'MEDIUM', 'HIGH'
    trend_strength: str  # 'WEAK', 'MODERATE', 'STRONG'
    
    class Config:
        populate_by_name = True
