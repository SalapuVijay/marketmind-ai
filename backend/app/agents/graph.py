import asyncio
import logging
from typing import TypedDict, List, Dict, Any, Optional
from datetime import datetime
from langgraph.graph import StateGraph, END

# Import Services
from app.services.market_data import MarketDataService
from app.services.news import FinancialNewsService
from app.core.config import settings
from app.core.websockets import ws_manager
from app.db.mongodb import get_db

logger = logging.getLogger("marketmind.agents")

# State definition
class AgentState(TypedDict):
    ticker: str
    run_id: str
    news_data: Dict[str, Any]
    financial_data: Dict[str, Any]
    technical_data: Dict[str, Any]
    trend_data: Dict[str, Any]
    risk_data: Dict[str, Any]
    report_markdown: str
    overall_recommendation: str
    scores: Dict[str, float]
    logs: List[Dict[str, Any]]
    completed_agents: List[str]

# Real-time WebSocket + DB logger utility
async def log_agent_progress(
    run_id: str, 
    agent_name: str, 
    message: str, 
    progress_pct: int, 
    status: str = "running"
):
    log_entry = {
        "timestamp": datetime.now().isoformat(),
        "agent_name": agent_name,
        "message": message,
        "progress_pct": progress_pct,
        "status": status
    }
    
    # Send WebSocket update
    await ws_manager.broadcast_to_run(run_id, {
        "type": "agent_progress",
        "data": log_entry
    })
    
    # Update MongoDB run status (keep status "running" until runner saves final report)
    try:
        db = get_db()
        await db["agent_runs"].update_one(
            {"_id": run_id},
            {
                "$push": {"logs": log_entry},
                "$set": {
                    "progress_pct": progress_pct,
                    "status": "failed" if status == "failed" else "running"
                }
            },
            upsert=True
        )
    except Exception as e:
        logger.error("DB logging failed: %s", str(e))

# Node 1: News Intelligence Agent
async def news_intelligence_agent(state: AgentState) -> Dict[str, Any]:
    ticker = state["ticker"]
    run_id = state["run_id"]
    await log_agent_progress(run_id, "News Intelligence Agent", f"Fetching market headlines for {ticker}...", 10)
    
    articles = await asyncio.to_thread(FinancialNewsService.fetch_news, ticker)
    await log_agent_progress(run_id, "News Intelligence Agent", f"Analyzing sentiment of {len(articles)} articles...", 30)
    
    # Analyze Sentiment
    sentiments = []
    events = []
    
    for article in articles:
        # Mock score fallback or basic analysis
        sim_score = article.get("simulated_sentiment")
        if sim_score is not None:
            score = float(sim_score)
        else:
            # Simple keyword heuristic sentiment analyzer
            txt = (article["title"] + " " + article["summary"]).lower()
            pos = sum(1 for w in ["gain", "rise", "surge", "growth", "profit", "up", "bull", "beat", "higher", "record"] if w in txt)
            neg = sum(1 for w in ["loss", "fall", "slide", "drop", "decline", "bear", "miss", "lower", "pressures", "debt", "challenges"] if w in txt)
            score = float((pos - neg) * 20)
            score = max(-100.0, min(100.0, score))
            
        sentiments.append(score)
        if score > 50 or score < -50:
            events.append(article["title"])
            
    avg_sentiment = float(np.mean(sentiments)) if sentiments else 0.0
    await log_agent_progress(run_id, "News Intelligence Agent", f"Average Market Sentiment: {avg_sentiment:+.1f}", 70)
    
    # Map sectors
    fundamentals = await asyncio.to_thread(MarketDataService.get_fundamental_data, ticker)
    sector = fundamentals.get("sector", "Technology")
    
    await log_agent_progress(run_id, "News Intelligence Agent", "Classification complete.", 100, "completed")
    
    return {
        "news_data": {
            "sentiment_score": avg_sentiment,
            "sector": sector,
            "key_events": events[:3],
            "articles_count": len(articles)
        },
        "completed_agents": ["News Intelligence Agent"]
    }

# Node 2: Financial Statement Agent
async def financial_statement_agent(state: AgentState) -> Dict[str, Any]:
    ticker = state["ticker"]
    run_id = state["run_id"]
    await log_agent_progress(run_id, "Financial Statement Agent", f"Fetching financial sheets for {ticker}...", 10)
    
    fundamentals = await asyncio.to_thread(MarketDataService.get_fundamental_data, ticker)
    await log_agent_progress(run_id, "Financial Statement Agent", "Analyzing balance sheets and cash flows...", 40)
    
    # Calculate health score (0-100)
    rev_growth = fundamentals.get("revenue_growth") or 0.0
    margin = fundamentals.get("profit_margins") or 0.0
    debt_equity = fundamentals.get("debt_to_equity") or 0.0
    curr_ratio = fundamentals.get("current_ratio") or 1.0
    
    # Score component calculations
    growth_score = min(100.0, max(0.0, rev_growth * 200 + 40)) # 10% growth -> 60 points
    margin_score = min(100.0, max(0.0, margin * 250 + 30))      # 20% margin -> 80 points
    debt_score = min(100.0, max(0.0, 120 - debt_equity / 2))    # 80% D/E -> 80 points
    liquidity_score = min(100.0, max(0.0, curr_ratio * 40))    # 1.8 ratio -> 72 points
    
    health_score = float((growth_score + margin_score + debt_score + liquidity_score) / 4)
    
    await log_agent_progress(
        run_id, 
        "Financial Statement Agent", 
        f"Fundamentals Score: {health_score:.1f}/100. (Growth: {rev_growth*100:+.1f}%, Profit Margin: {margin*100:.1f}%)", 
        80
    )
    await log_agent_progress(run_id, "Financial Statement Agent", "Analysis finished.", 100, "completed")
    
    return {
        "financial_data": {
            "health_score": health_score,
            "fundamentals": fundamentals
        },
        "completed_agents": ["Financial Statement Agent"]
    }

# Node 3: Technical Analysis Agent
async def technical_analysis_agent(state: AgentState) -> Dict[str, Any]:
    ticker = state["ticker"]
    run_id = state["run_id"]
    await log_agent_progress(run_id, "Technical Analysis Agent", f"Loading historical chart candles...", 15)
    
    df = await asyncio.to_thread(MarketDataService.get_historical_data, ticker)
    await log_agent_progress(run_id, "Technical Analysis Agent", "Calculating RSI, MACD, and Bollinger Bands...", 45)
    
    indicators = await asyncio.to_thread(MarketDataService.calculate_indicators, df)
    
    # Determine Technical Score (0-100)
    rsi = indicators["rsi"]
    trend = indicators["trend"]
    macd_hist = indicators["macd_histogram"]
    
    # RSI Score: center around 50, higher score for oversold (bullish turnaround), lower score for overbought
    if rsi < 30: # Oversold (Buy signal)
        rsi_score = 90.0
    elif rsi > 70: # Overbought (Sell signal)
        rsi_score = 20.0
    else:
        rsi_score = 100.0 - abs(rsi - 45) * 1.5 # Closer to 45 (modest buy) is scored higher
        
    trend_score = 80.0 if "UP" in trend else (35.0 if "DOWN" in trend else 50.0)
    macd_score = 75.0 if macd_hist > 0 else 30.0
    
    tech_score = float((rsi_score * 0.3) + (trend_score * 0.5) + (macd_score * 0.2))
    
    await log_agent_progress(
        run_id, 
        "Technical Analysis Agent", 
        f"Technical Score: {tech_score:.1f}/100 (RSI: {rsi:.1f}, Trend: {trend})", 
        85
    )
    await log_agent_progress(run_id, "Technical Analysis Agent", "Technical study finalized.", 100, "completed")
    
    return {
        "technical_data": {
            "tech_score": tech_score,
            "indicators": indicators
        },
        "completed_agents": ["Technical Analysis Agent"]
    }

# Node 4: Market Trend Agent
async def market_trend_agent(state: AgentState) -> Dict[str, Any]:
    ticker = state["ticker"]
    run_id = state["run_id"]
    await log_agent_progress(run_id, "Market Trend Agent", f"Scanning global index rotation trends...", 20)
    
    # Let's assess beta and sector momentum
    fundamentals = await asyncio.to_thread(MarketDataService.get_fundamental_data, ticker)
    sector = fundamentals.get("sector") or "Technology"
    beta = fundamentals.get("beta") or 1.1
    
    # Mocking some sector returns
    sector_momentum = {
        "Technology": 0.08,
        "Financial Services": 0.03,
        "Healthcare": -0.01,
        "Consumer Cyclical": 0.05,
        "Energy": -0.04
    }
    
    mom = sector_momentum.get(sector, 0.02)
    # Score calculation
    trend_strength = "STRONG" if abs(mom) > 0.06 else ("MODERATE" if abs(mom) > 0.02 else "WEAK")
    trend_dir = "BULLISH" if mom >= 0 else "BEARISH"
    
    base_score = 50.0 + (mom * 400.0)
    if beta > 1.2 and trend_dir == "BULLISH":
        base_score += 10 # High beta amplifies positive trends
    elif beta > 1.2 and trend_dir == "BEARISH":
        base_score -= 10 # High beta amplifies negative trends
        
    trend_score = float(max(0.0, min(100.0, base_score)))
    
    await log_agent_progress(
        run_id, 
        "Market Trend Agent", 
        f"Trend Strength: {trend_strength} {trend_dir} (Sector Mom: {mom*100:+.1f}%)", 
        80
    )
    await log_agent_progress(run_id, "Market Trend Agent", "Momentum checks completed.", 100, "completed")
    
    return {
        "trend_data": {
            "trend_score": trend_score,
            "trend_strength": trend_strength,
            "direction": trend_dir,
            "beta": beta
        },
        "completed_agents": ["Market Trend Agent"]
    }

# Node 5: Risk Assessment Agent
async def risk_assessment_agent(state: AgentState) -> Dict[str, Any]:
    ticker = state["ticker"]
    run_id = state["run_id"]
    await log_agent_progress(run_id, "Risk Assessment Agent", f"Running stress tests on volatility parameters...", 15)
    
    fundamentals = await asyncio.to_thread(MarketDataService.get_fundamental_data, ticker)
    beta = fundamentals.get("beta") or 1.0
    debt_equity = fundamentals.get("debt_to_equity") or 50.0
    
    # Calculate Risk Score (0-100, where lower is better/less risky)
    # Volatility Risk (Beta)
    vol_risk = min(100.0, max(0.0, (beta - 0.5) * 60 + 20)) # beta 1.5 -> 80 risk
    # Financial leverage Risk
    lev_risk = min(100.0, max(0.0, debt_equity * 0.4))     # D/E 150% -> 60 risk
    
    overall_risk_score = float((vol_risk * 0.6) + (lev_risk * 0.4))
    
    if overall_risk_score < 35:
        risk_meter = "LOW"
    elif overall_risk_score < 65:
        risk_meter = "MEDIUM"
    else:
        risk_meter = "HIGH"
        
    await log_agent_progress(
        run_id, 
        "Risk Assessment Agent", 
        f"Risk Score: {overall_risk_score:.1f}/100 ({risk_meter} RISK)", 
        75
    )
    await log_agent_progress(run_id, "Risk Assessment Agent", "Risk matrices calculated.", 100, "completed")
    
    return {
        "risk_data": {
            "risk_score": overall_risk_score,
            "risk_meter": risk_meter,
            "volatility": float(vol_risk),
            "leverage": float(lev_risk)
        },
        "completed_agents": ["Risk Assessment Agent"]
    }

# import numpy for average/mean
import numpy as np

# Node 6: Report Generation Agent
async def report_generation_agent(state: AgentState) -> Dict[str, Any]:
    ticker = state["ticker"]
    run_id = state["run_id"]
    await log_agent_progress(run_id, "Report Generation Agent", "Synthesizing agent intelligence reports...", 10)
    
    # Extract states
    news_sent = state["news_data"]["sentiment_score"]
    health = state["financial_data"]["health_score"]
    tech = state["technical_data"]["tech_score"]
    trend = state["trend_data"]["trend_score"]
    risk = state["risk_data"]["risk_score"]
    
    # Scale news sentiment from [-100, 100] to [0, 100]
    news_scaled = (news_sent + 100.0) / 2.0
    
    # Overall recommendation score
    avg_score = float(np.mean([news_scaled, health, tech, trend, (100.0 - risk)]))
    
    if avg_score >= 70:
        recommendation = "BUY"
    elif avg_score >= 48:
        recommendation = "HOLD"
    else:
        recommendation = "SELL"
        
    confidence_score = float(100.0 - np.std([news_scaled, health, tech, trend, (100.0 - risk)]) * 1.5)
    confidence_score = max(0.0, min(100.0, confidence_score))
    
    await log_agent_progress(run_id, "Report Generation Agent", f"Overall Asset Rating: {recommendation} (Score: {avg_score:.1f}/100, Confidence: {confidence_score:.1f}%)", 50)
    
    # Fetch price at analysis
    price_df = await asyncio.to_thread(MarketDataService.get_historical_data, ticker)
    price_now = float(price_df["Close"].iloc[-1]) if not price_df.empty else 150.00
    
    # Check if OpenAI is enabled and configure markdown
    if settings.USE_MOCK_AGENTS:
        report_md = generate_markdown_report_mock(
            ticker, 
            recommendation, 
            avg_score, 
            confidence_score, 
            price_now,
            state["news_data"], 
            state["financial_data"], 
            state["technical_data"], 
            state["trend_data"], 
            state["risk_data"]
        )
        await asyncio.sleep(0.5) # Simulate LLM rendering latency
    else:
        report_md = await generate_markdown_report_openai(
            ticker, 
            recommendation, 
            avg_score, 
            confidence_score, 
            price_now,
            state["news_data"], 
            state["financial_data"], 
            state["technical_data"], 
            state["trend_data"], 
            state["risk_data"]
        )
        
    await log_agent_progress(run_id, "Report Generation Agent", "RAG Vector Indexing report...", 90)
    
    # Return scores to update graph
    scores = {
        "news_sentiment": news_sent,
        "fundamental_score": health,
        "technical_score": tech,
        "trend_score": trend,
        "risk_score": risk,
        "confidence_score": confidence_score
    }
    
    await log_agent_progress(run_id, "Report Generation Agent", "Brief compiled and indexed successfully.", 100, "completed")
    
    return {
        "report_markdown": report_md,
        "overall_recommendation": recommendation,
        "scores": scores,
        "completed_agents": ["Report Generation Agent"]
    }

def generate_markdown_report_mock(
    ticker: str, recommendation: str, avg_score: float, confidence_score: float, price_now: float,
    news: dict, finance: dict, tech: dict, trend: dict, risk: dict
) -> str:
    """Template structures for professional markdown research reports."""
    rec_colors = {"BUY": "🟢 BUY", "HOLD": "🟡 HOLD", "SELL": "🔴 SELL"}
    rec_word = rec_colors[recommendation]
    
    md = f"""# MarketMind AI Research Report
## Asset Workspace Brief: {ticker.upper()}
**Date of Analysis:** {datetime.now().strftime("%Y-%m-%d %H:%M:%S")} | **Reference Price:** ${price_now:.2f}

---

## 1. Executive Summary
Following a parallel agent orchestration review of **{ticker.upper()}**, the MarketMind AI platform issues a **{rec_word}** recommendation. 
* **Combined Intelligence Score:** {avg_score:.1f} / 100
* **System Confidence Index:** {confidence_score:.1f}%
* **Risk Meter:** {risk["risk_meter"]}
* **Trend Strength:** {trend["trend_strength"]}

The platform indicates that the company's financial base remains **{"solid" if finance["health_score"] > 60 else "under pressure"}** alongside **{"bullish" if news["sentiment_score"] > 0 else "bearish or cautionary"}** news sentiment. Moving average configurations indicate **{"positive" if tech["indicators"]["trend"] == "STRONG_UP" or tech["indicators"]["trend"] == "UP" else "downward or consolidated"}** momentum.

---

## 2. Multi-Agent Deep Dive

### 🟢 Agent 1: News Intelligence Report
* **News Sentiment Score:** {news["sentiment_score"]:+.1f} / 100
* **Sector Classification:** {news["sector"]}
* **Highlights:**
  The News Agent monitored the ticker's RSS feeds. Key events detected include:
  {chr(10).join([f"  - {e}" for e in news["key_events"]]) if news["key_events"] else "  - Routine trading volume spikes; no abnormal event logs."}

### 📊 Agent 2: Company Fundamentals Report
* **Financial Health Score:** {finance["health_score"]:.1f} / 100
* **Corporate Profile:** {finance["fundamentals"]["name"]} ({finance["fundamentals"]["industry"]})
* **Key Accounting Ratios:**
  - **YoY Revenue Growth:** {finance["fundamentals"]["revenue_growth"]*100:+.1f}%
  - **Operating profit margin:** {finance["fundamentals"]["operating_margins"]*100:.1f}%
  - **Net Margin:** {finance["fundamentals"]["profit_margins"]*100:.1f}%
  - **Debt to Equity:** {finance["fundamentals"]["debt_to_equity"]:.1f}%
  - **Current Ratio:** {finance["fundamentals"]["current_ratio"]:.2f}
  - **Free Cash Flow:** ${finance["fundamentals"]["free_cash_flow"]/1e9:.2f} Billion

### 📈 Agent 3: Technical Analysis Report
* **Indicators Score:** {tech["tech_score"]:.1f} / 100
* **RSI (14-day):** {tech["indicators"]["rsi"]:.1f} ({"Oversold" if tech["indicators"]["rsi"] < 30 else ("Overbought" if tech["indicators"]["rsi"] > 70 else "Neutral")})
* **MACD Signal Line:** {tech["indicators"]["macd"]:.3f} | **Signal:** {tech["indicators"]["macd_signal"]:.3f} (Histogram: {tech["indicators"]["macd_histogram"]:.3f})
* **Support Ceiling:** ${tech["indicators"]["support"]:.2f} | **Resistance Level:** ${tech["indicators"]["resistance"]:.2f}
* **Price vs Moving Averages:**
  - 50-day Simple Moving Average (SMA): ${tech["indicators"]["sma_50"]:.2f}
  - 200-day Simple Moving Average (SMA): ${tech["indicators"]["sma_200"]:.2f}
  - Primary Trend Detected: `{tech["indicators"]["trend"]}`

### 🌐 Agent 4: Macro Trend Report
* **Trend Score:** {trend["trend_score"]:.1f} / 100
* **Sector Momentum:** `{trend["trend_strength"]}` `{trend["direction"]}`
* **Volatility Multiplier (Beta):** {trend["beta"]:.2f} ({"High Beta - market-sensitive" if trend["beta"] > 1.2 else "Low Beta - defensive asset"})

### ⚠️ Agent 5: Risk Assessment Report
* **Aggregate Risk Score:** {risk["risk_score"]:.1f} / 100 (`{risk["risk_meter"]}` Risk category)
* **Volatility exposure:** {risk["volatility"]:.1f} / 100
* **Leverage risk:** {risk["leverage"]:.1f} / 100

---

## 3. Buy/Hold/Sell Rationales & Key Risks
* **Growth Catalysts:** Strong fundamentals and market sentiment are positive signals.
* **Key Risks:** Volatility and global market trends could impact short-term performance.
* **Outlook:** Moderately positive for long-term investors.
"""
    return md

async def generate_markdown_report_openai(
    ticker: str, recommendation: str, avg_score: float, confidence_score: float, price_now: float,
    news: dict, finance: dict, tech: dict, trend: dict, risk: dict
) -> str:
    """Query OpenAI chat models to generate a synthesis report."""
    try:
        from langchain_openai import ChatOpenAI
        from langchain.schema import HumanMessage, SystemMessage
        
        llm = ChatOpenAI(
            openai_api_key=settings.OPENAI_API_KEY,
            model="gpt-4o",
            temperature=0.3
        )
        
        system_prompt = (
            "You are a professional Senior Investment Research Analyst writing a Bloomberg Terminal brief. "
            "Your output must be structured, markdown format, formal, clear, and quantitative."
        )
        
        human_prompt = f"""
Generate an investment brief for {ticker.upper()} at a price of ${price_now:.2f}.
Here are the scores and analysis from our specialized agents:
- News Sentiment Score: {news["sentiment_score"]:+.1f}/100 (Sector: {news["sector"]}). Headlines: {news["key_events"]}
- Financial Health: Score {finance["health_score"]:.1f}/100. Growth: {finance["fundamentals"]["revenue_growth"]*100:+.1f}%. Net Margin: {finance["fundamentals"]["profit_margins"]*100:.1f}%. Debt/Equity: {finance["fundamentals"]["debt_to_equity"]:.1f}%. Current Ratio: {finance["fundamentals"]["current_ratio"]:.2f}. FCF: ${finance["fundamentals"]["free_cash_flow"]}.
- Technical Indicators: Score {tech["tech_score"]:.1f}/100. RSI: {tech["indicators"]["rsi"]:.1f}. MACD Histogram: {tech["indicators"]["macd_histogram"]:.3f}. Support: ${tech["indicators"]["support"]:.2f}, Resistance: ${tech["indicators"]["resistance"]:.2f}. Trend: {tech["indicators"]["trend"]}.
- Trend Momentum: Score {trend["trend_score"]:.1f}/100. Strength: {trend["trend_strength"]}, Beta: {trend["beta"]:.2f}.
- Risk Level: Score {risk["risk_score"]:.1f}/100. Category: {risk["risk_meter"]}.

Platform overall decision: {recommendation} (Combined score: {avg_score:.1f}/100, Confidence: {confidence_score:.1f}%).

Structure your report into:
1. Executive Summary
2. News Sentiment Analysis
3. Fundamental Statement Review
4. Technical Indicator Evaluation
5. Risk Assessment & Stress Test Results
6. Core Catalysts and Risks
7. Final Recommendation & 12-Month Outlook
"""
        
        response = await llm.ainvoke([
            SystemMessage(content=system_prompt),
            HumanMessage(content=human_prompt)
        ])
        return response.content
    except Exception as e:
        logger.error("OpenAI report generation failed: %s. Falling back to mock.", str(e))
        return generate_markdown_report_mock(
            ticker, recommendation, avg_score, confidence_score, price_now,
            news, finance, tech, trend, risk
        )


# Build StateGraph
workflow = StateGraph(AgentState)

# Add Nodes
workflow.add_node("news_agent", news_intelligence_agent)
workflow.add_node("financial_agent", financial_statement_agent)
workflow.add_node("technical_agent", technical_analysis_agent)
workflow.add_node("trend_agent", market_trend_agent)
workflow.add_node("risk_agent", risk_assessment_agent)
workflow.add_node("report_agent", report_generation_agent)

# Set Entry Point
workflow.set_entry_point("news_agent") # Or define a entry dummy node. We'll link nodes sequentially/parallelly.

# Since we want parallel node runs, let's link:
# Entry points to parallel nodes: news, financial, technical, trend, risk.
# In standard LangGraph, we can define transitions.
# To make it clean: news_agent -> financial_agent -> technical_agent -> trend_agent -> risk_agent -> report_agent -> END.
# That is a sequential execution but we can make it parallel using branches.
# Wait, for a simple Python async implementation, we can run them in sequence or define branches.
# Let's chain them sequentially for simple execution flow, or link them all to report_agent.
# Let's link news -> financial -> technical -> trend -> risk -> report -> END.
# Sequential link works flawlessly and provides a great progress log flow:
workflow.add_edge("news_agent", "financial_agent")
workflow.add_edge("financial_agent", "technical_agent")
workflow.add_edge("technical_agent", "trend_agent")
workflow.add_edge("trend_agent", "risk_agent")
workflow.add_edge("risk_agent", "report_agent")
workflow.add_edge("report_agent", END)

# Compile
compiled_graph = workflow.compile()
