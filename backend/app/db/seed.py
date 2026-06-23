import asyncio
import logging
from datetime import datetime, timedelta
from app.db.mongodb import get_db
from app.core.security import get_password_hash
from app.db.faiss_store import vector_store

logger = logging.getLogger("marketmind.seed")

async def seed_database():
    """Seeds the in-memory or actual MongoDB with initial developer content."""
    db = get_db()
    
    # 1. Seed User
    user = await db["users"].find_one({"email": "analyst@marketmind.ai"})
    if not user:
        hashed_password = get_password_hash("password123")
        user_doc = {
            "username": "analyst",
            "email": "analyst@marketmind.ai",
            "hashed_password": hashed_password,
            "role": "admin",
            "created_at": datetime.utcnow()
        }
        res = await db["users"].insert_one(user_doc)
        user_id = str(res.inserted_id)
        logger.info("Seeded analyst user account.")
    else:
        user_id = str(user["_id"])
        
    # 2. Seed Watchlist
    watchlist = await db["watchlists"].find_one({"user_id": user_id})
    if not watchlist:
        await db["watchlists"].insert_one({
            "user_id": user_id,
            "symbols": ["AAPL", "NVDA", "TSLA", "MSFT", "AMZN"]
        })
        logger.info("Seeded default user watchlist.")
        
    # 3. Seed Portfolio
    portfolio = await db["portfolio"].find_one({"user_id": user_id})
    if not portfolio:
        await db["portfolio"].insert_one({
            "user_id": user_id,
            "assets": [
                {"symbol": "AAPL", "shares": 50, "average_cost": 178.50},
                {"symbol": "NVDA", "shares": 100, "average_cost": 115.00},
                {"symbol": "TSLA", "shares": 30, "average_cost": 190.20}
            ]
        })
        logger.info("Seeded default user portfolio.")
        
    # 4. Seed Reports
    count = await db["reports"].count_documents({})
    if count == 0:
        reports_to_seed = [
            ("AAPL", "BUY", 74.5, 88.0, 214.30, "LOW", "MODERATE", 65.0, 80.0, 72.0, 78.0, 28.0),
            ("NVDA", "BUY", 88.2, 92.5, 127.40, "MEDIUM", "STRONG", 85.0, 92.0, 80.0, 94.0, 48.0),
            ("TSLA", "HOLD", 52.4, 76.0, 187.20, "HIGH", "WEAK", -25.0, 58.0, 60.0, 45.0, 68.0)
        ]
        
        for symbol, rec, score, conf, price, risk_lvl, trend_str, news_s, fin_s, tech_s, trend_s, risk_s in reports_to_seed:
            report_id = f"report_seed_{symbol.lower()}"
            
            # Simple dummy text
            report_md = f"""# MarketMind AI Research Report
## Asset Workspace Brief: {symbol}
**Date of Analysis:** {datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")} | **Reference Price:** ${price:.2f}

---

## 1. Executive Summary
This is a pre-compiled seed research brief for **{symbol}**. The multi-agent evaluation issues a **{rec}** recommendation.
* **Combined Intelligence Score:** {score:.1f} / 100
* **System Confidence Index:** {conf:.1f}%
* **Risk Meter:** {risk_lvl}
* **Trend Strength:** {trend_str}

---

## 2. Multi-Agent Deep Dive
* **News Sentiment Score:** {news_s:+.1f} / 100 (Sector: Technology)
* **Financial Health Score:** {fin_s:.1f} / 100
* **Technical Indicators Score:** {tech_s:.1f} / 100 (RSI: 52.0, Trend: UP)
* **Macro Trend Score:** {trend_s:.1f} / 100 (Beta: 1.25)
* **Aggregate Risk Score:** {risk_s:.1f} / 100

---

## 3. Catalysts & Risks
- **Upward Momentum:** Sector rotation favors {symbol} growth pipelines.
- **Short-term Volatility:** High macroeconomic sensitivity remains a core challenge.
"""
            report_doc = {
                "_id": report_id,
                "ticker": symbol,
                "timestamp": datetime.utcnow() - timedelta(hours=12),
                "overall_recommendation": rec,
                "scores": {
                    "news_sentiment": news_s,
                    "fundamental_score": fin_s,
                    "technical_score": tech_s,
                    "trend_score": trend_s,
                    "risk_score": risk_s,
                    "confidence_score": conf
                },
                "analysis_markdown": report_md,
                "price_at_analysis": price,
                "risk_meter": risk_lvl,
                "trend_strength": trend_str
            }
            await db["reports"].insert_one(report_doc)
            
            # Also seed Vector Store
            vector_store.add_report(report_id, symbol, report_md)
            
        logger.info("Seeded initial asset reports and vector embeddings.")

if __name__ == "__main__":
    from app.db.mongodb import db_manager
    db_manager.connect()
    asyncio.run(seed_database())
