import asyncio
import os
import sys
import types
import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

# Add parent to path to support imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.security import get_password_hash, verify_password, create_access_token
from app.db.faiss_store import VectorStore
from app.db.mongodb import InMemoryCollection, InMemoryDatabase, db_manager
from app.db.seed import seed_database
from app.main import app
from app.services.market_data import MarketDataService


def test_password_security():
    """Verifies that hashing hashes passwords securely and matches verify controls."""
    pwd = "secure_analyst_pwd"
    h = get_password_hash(pwd)

    assert h != pwd
    assert verify_password(pwd, h) is True
    assert verify_password("wrong_pwd", h) is False


def test_jwt_generation():
    """Verifies access token generation works without crashing."""
    token = create_access_token(subject="user_test_id")
    assert isinstance(token, str)
    assert len(token) > 20


def test_technical_calculations():
    """Tests technical computations using standard mock history tables."""
    dates = pd.date_range(start="2026-01-01", periods=100)
    prices = np.linspace(100.0, 150.0, 100)

    df = pd.DataFrame({
        "Open": prices,
        "High": prices * 1.01,
        "Low": prices * 0.99,
        "Close": prices,
        "Volume": [1000000] * 100,
    }, index=dates)

    indicators = MarketDataService.calculate_indicators(df)

    assert indicators["rsi"] > 50
    assert indicators["trend"] == "STRONG_UP"
    assert "bb_upper" in indicators
    assert indicators["bb_upper"] > indicators["bb_lower"]
    assert indicators["support"] >= 99.0


def test_fundamental_null_fields_fallback(monkeypatch):
    """Ensures None values inside yfinance info payloads fall back cleanly without TypeErrors."""
    class DummyTicker:
        info = {
            "longName": "Null Test Corp",
            "sector": "Technology",
            "industry": "Software",
            "revenueGrowth": None,
            "profitMargins": None,
            "debtToEquity": None,
            "currentRatio": None,
            "freeCashflow": None,
            "beta": None,
        }

    import yfinance as yf
    monkeypatch.setattr(yf, "Ticker", lambda _t: DummyTicker())

    data = MarketDataService.get_fundamental_data("TEST")
    assert data["name"] == "Null Test Corp"
    assert isinstance(data["revenue_growth"], float)
    assert isinstance(data["profit_margins"], float)
    assert isinstance(data["debt_to_equity"], float)
    assert isinstance(data["current_ratio"], float)
    assert isinstance(data["free_cash_flow"], float)
    assert isinstance(data["beta"], float)


def test_in_memory_collection_operators():
    """Verifies $addToSet, $pull, $set, upsert, and sort on InMemoryCollection."""
    async def _run():
        col = InMemoryCollection("watchlists")
        await col.update_one({"user_id": "u1"}, {"$addToSet": {"symbols": "AAPL"}}, upsert=True)
        await col.update_one({"user_id": "u1"}, {"$addToSet": {"symbols": "AAPL"}})
        await col.update_one({"user_id": "u1"}, {"$addToSet": {"symbols": "NVDA"}})
        doc = await col.find_one({"user_id": "u1"})
        assert doc["symbols"] == ["AAPL", "NVDA"]

        await col.update_one({"user_id": "u1"}, {"$pull": {"symbols": "AAPL"}})
        doc = await col.find_one({"user_id": "u1"})
        assert doc["symbols"] == ["NVDA"]

        await col.insert_one({"_id": "r1", "timestamp": "2026-01-01"})
        await col.insert_one({"_id": "r2", "timestamp": "2026-06-01"})
        sorted_docs = await col.find({"timestamp": {"$in": ["2026-01-01", "2026-06-01"]}}).sort("timestamp", -1).to_list()
        assert [d["_id"] for d in sorted_docs] == ["r2", "r1"]

    asyncio.run(_run())


def test_vector_store_incremental_search(tmp_path):
    """Ensures adding a report updates the fallback vocabulary so new tickers are searchable."""
    vs = VectorStore()
    vs.meta_path = str(tmp_path / "meta.json")
    vs.index_path = str(tmp_path / "index.bin")
    vs.chunks = []
    vs.vectors = []

    vs.add_report("rep_1", "AAPL", "# Apple Brief\nAAPL shows strong iPhone ecosystem growth and margins.")
    vs.add_report("rep_2", "GOOGL", "# Alphabet Brief\nGOOGL cloud revenue surged on Gemini AI enterprise demand.")

    matches = vs.search("GOOGL Gemini cloud", k=2)
    assert len(matches) >= 1
    assert matches[0]["ticker"] == "GOOGL"


def test_api_end_to_end_with_in_memory_db(monkeypatch, tmp_path):
    """Tests auth, watchlist, agent run, polling, WebSocket replay, and RAG chat cleanly."""
    mem_db = InMemoryDatabase()
    monkeypatch.setattr(db_manager, "db", mem_db)
    monkeypatch.setattr(db_manager, "mode", "in_memory")
    monkeypatch.setattr(db_manager, "connect", lambda: None)

    # Isolate vector store files to temp directory
    from app.db import faiss_store
    monkeypatch.setattr(faiss_store.vector_store, "meta_path", str(tmp_path / "meta.json"))
    monkeypatch.setattr(faiss_store.vector_store, "index_path", str(tmp_path / "index.bin"))

    # Avoid external network requests in unit tests
    monkeypatch.setattr(
        MarketDataService,
        "get_historical_data",
        staticmethod(lambda ticker, period="1y": MarketDataService.generate_mock_history(ticker, period)),
    )
    monkeypatch.setattr(
        MarketDataService,
        "get_fundamental_data",
        staticmethod(lambda ticker: MarketDataService.generate_mock_fundamentals(ticker)),
    )
    from app.services.news import FinancialNewsService
    monkeypatch.setattr(
        FinancialNewsService,
        "fetch_news",
        staticmethod(lambda ticker: FinancialNewsService.generate_mock_news(ticker)),
    )

    asyncio.run(seed_database())

    with TestClient(app) as client:
        root_res = client.get("/")
        assert root_res.status_code == 200
        assert root_res.json()["status"] == "online"

        health_res = client.get("/health")
        assert health_res.status_code == 200
        assert health_res.json()["status"] == "healthy"

        login_res = client.post("/api/auth/login", json={"email": "analyst@marketmind.ai", "password": "password123"})
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Watchlist add/remove must mutate InMemoryDB properly
        add_wl = client.post("/api/watchlist/add", json={"symbol": "GOOGL"}, headers=headers)
        assert add_wl.status_code == 200
        assert "GOOGL" in add_wl.json()["symbols"]

        rem_wl = client.post("/api/watchlist/remove", json={"symbol": "GOOGL"}, headers=headers)
        assert rem_wl.status_code == 200
        assert "GOOGL" not in rem_wl.json()["symbols"]

        # Trigger agent run
        run_res = client.post("/api/agents/run/MSFT", headers=headers)
        assert run_res.status_code == 200
        run_id = run_res.json()["run_id"]

        # TestClient runs BackgroundTasks before returning response, so run should already be completed
        status_res = client.get(f"/api/agents/run/{run_id}", headers=headers)
        assert status_res.status_code == 200
        run_data = status_res.json()
        assert run_data["status"] == "completed"
        assert run_data["progress_pct"] == 100
        assert len(run_data["logs"]) > 0

        # WebSocket should replay buffered logs and run_completed even when connecting after completion
        with client.websocket_connect(f"/api/agents/ws/{run_id}") as ws:
            events = []
            for _ in range(len(run_data["logs"]) + 1):
                events.append(ws.receive_json())
            assert any(e["type"] == "agent_progress" for e in events)
            assert events[-1]["type"] == "run_completed"
            assert events[-1]["report_id"] == run_id

        # Report must exist
        rep_res = client.get(f"/api/reports/{run_id}", headers=headers)
        assert rep_res.status_code == 200
        assert rep_res.json()["ticker"] == "MSFT"

        # Chat must succeed
        chat_res = client.post("/api/chat", json={"ticker": "MSFT", "query": "Should I buy MSFT?"}, headers=headers)
        assert chat_res.status_code == 200
        assert "MSFT" in chat_res.json()["response"]
