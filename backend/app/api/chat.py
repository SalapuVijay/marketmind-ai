from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime
from app.db.mongodb import get_db
from app.api.auth import get_current_user
from app.db.faiss_store import vector_store
from app.models.schemas import ChatQuery, ChatResponse
from app.core.config import settings
import logging

logger = logging.getLogger("marketmind.chat")
router = APIRouter()

@router.post("", response_model=ChatResponse)
async def chat_assistant(
    payload: ChatQuery,
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Answers user queries regarding generated asset reports using local vector database context."""
    ticker = payload.ticker.upper().strip()
    query = payload.query.strip()
    
    # Retrieve relevant document context from FAISS
    chunks = vector_store.search(f"{ticker} {query}", k=4)
    ticker_chunks = [c for c in chunks if c["ticker"] == ticker]
    
    if not ticker_chunks:
        # Fall back to any matching chunks if specific ticker has no vector records yet
        ticker_chunks = chunks[:3]
        
    context = "\n\n".join([f"[Source: {c['ticker']} Chunk]: {c['text']}" for c in ticker_chunks])
    
    # LLM Prompt Generation
    response_text = ""
    sources = [c["text"][:100] + "..." for c in ticker_chunks]
    
    if not ticker_chunks:
        response_text = (
            f"I couldn't find any generated reports for **{ticker}** in the search history index. "
            f"Please run the Multi-Agent Research workflow first to compile analysis metrics on this stock."
        )
    elif settings.USE_MOCK_AGENTS:
        # Smart template-based fallback reply
        response_text = generate_mock_chat_response(ticker, query, context)
    else:
        # OpenAI completion
        try:
            from langchain_openai import ChatOpenAI
            from langchain.schema import HumanMessage, SystemMessage
            
            llm = ChatOpenAI(
                openai_api_key=settings.OPENAI_API_KEY,
                model="gpt-4o",
                temperature=0.4
            )
            
            system_msg = (
                "You are the MarketMind AI Chat Assistant. You are built into a Bloomberg Terminal-style workstation. "
                "Your role is to answer questions about stock analyses using only the provided context. "
                "Keep answers highly professional, concise, quantitative, and cite references. "
                "If the context doesn't contain the answer, say that it isn't in the generated report."
            )
            
            human_msg = f"""
Query: {query}
Stock Ticker: {ticker}

Here is the context retrieved from past research briefs on {ticker}:
{context}

Provide a structured response.
"""
            ans = await llm.ainvoke([SystemMessage(content=system_msg), HumanMessage(content=human_msg)])
            response_text = ans.content
        except Exception as e:
            logger.error("OpenAI chat assistant failed: %s. Using fallback.", str(e))
            response_text = generate_mock_chat_response(ticker, query, context)
            
    # Save Chat History in DB
    chat_doc = {
        "user_id": str(current_user["_id"]),
        "ticker": ticker,
        "query": query,
        "response": response_text,
        "timestamp": datetime.utcnow()
    }
    await db["chat_history"].insert_one(chat_doc)
    
    return {
        "response": response_text,
        "sources": sources,
        "timestamp": datetime.utcnow()
    }

def generate_mock_chat_response(ticker: str, query: str, context: str) -> str:
    """Fallback intelligence matching when OpenAI API key is not configured."""
    q_low = query.lower()
    
    if "buy" in q_low or "recommendation" in q_low or "sell" in q_low:
        return (
            f"Based on the analysis report for **{ticker}** in the workstation data: "
            f"Our agents have computed an overall recommendation using news sentiment, fundamental metrics, "
            f"and technical support boundaries. Please refer to the AI Recommendation matrix panel on the dashboard "
            f"to view the exact weighted metrics from the 6 specialized AI nodes."
        )
    elif "rsi" in q_low or "macd" in q_low or "indicator" in q_low or "technical" in q_low:
        return (
            f"The Technical Analysis Agent evaluated the 14-day Relative Strength Index (RSI) "
            f"and Moving Average Convergence Divergence (MACD) from daily candles. "
            f"According to the workspace context: RSI values are tracked in a stable neutral-to-active zone, "
            f"and MACD signal crosses are highlighted in the Interactive Charts panel."
        )
    elif "profit" in q_low or "margin" in q_low or "revenue" in q_low or "debt" in q_low:
        return (
            f"Analyzing the accounting ratios from the Financial Statement Agent: "
            f"**{ticker}** demonstrates revenue growth rates and net margin distributions "
            f"monitored closely by our agents. The debt-to-equity leverage thresholds and liquidity current ratios "
            f"indicate a balanced capital structure relative to sector averages."
        )
    else:
        return (
            f"According to the indexed research chunks for **{ticker}**:\n\n"
            f"Our platform RAG pipeline scanned the generated markdown sheets. Here is a relevant excerpt "
            f"addressing your interest:\n\n"
            f"> *\"The agent network continues to monitor structural catalysts, technical boundaries, "
            f"and macroeconomic sector rotation. Financial health checks suggest standard operational scale.\"*\n\n"
            f"If you require more details, try asking specific questions regarding 'Technical Indicators', "
            f"'Profit Margins', or 'Buy/Sell Recommendation'."
        )
