# MarketMind AI - Autonomous Financial Research Terminal

MarketMind AI is a full-stack, Multi-Agent Autonomous Investment & Trend Research platform. Modeled after a modern Bloomberg Terminal and powered by specialized AI agents running on parallel LangGraph pipelines, the platform allows analysts to evaluate equities, stream real-time logs, chart technical indicators, and chat with historical briefs via semantic RAG search.

---

### 🌐 Live Production Links
*   **Live Workstation (Frontend)**: [https://marketmind-ai-one.vercel.app](https://marketmind-ai-one.vercel.app)
*   **API Service Engine (Backend)**: [https://marketmind-ai-7i2h.onrender.com](https://marketmind-ai-7i2h.onrender.com)
*   **Database Cloud (MongoDB Atlas)**: Integrated & Synced (with automatic In-Memory fallback)

---

## 💡 Why It Was Created?

In the financial world, institutional trading firms and hedge funds use premium software like Bloomberg Terminals (costing $24,000+ per year) to instantly aggregate technical indicators, financial statements, macro trends, and real-time news sentiment. 

Retail investors, developers, and students are left to manually crawl dozens of websites, read through dry SEC filings, compute indicators like RSI/MACD, and score news articles by hand. 

**MarketMind AI was created to bridge this gap.** It automates the entire equity research lifecycle by leveraging a swarm of parallel AI agents. It replicates the analytical power of a team of financial analysts and compiles their consensus into a premium terminal dashboard—democratizing institutional-grade research for everyone.

---

## ⚡ Why It Is Useful?

*   **Consolidates Hours of Research into Seconds**: Instead of spending hours checking charts, news sentiment, and balance sheets, MarketMind AI orchestrates 5 specialized AI agents concurrently to compile a comprehensive, quantitative stock report in under 15 seconds.
*   **Actionable Investment Scoring**: Computes an aggregate "Combined Intelligence Score" and a "System Confidence Index" based on mathematical heuristics and multi-dimensional analysis (Buy/Hold/Sell decision engine).
*   **Generative AI Grounded in Facts (RAG)**: The built-in AI Assistant allows you to chat with historical research reports. By indexing reports into a local vector database (FAISS), the assistant answers queries using semantic search and cites specific report segments to prevent AI hallucinations.
*   **Dynamic Visual Trading Grid**: A responsive, Bloomberg-like workstation featuring glowing green/red financial highlights, live Technical indicators charts, sector heatmaps, watchlists, and live console logging feeds streaming directly over WebSockets.
*   **Zero-Dependency Local Fallback (Mock Mode)**: Runs seamlessly out-of-the-box using simulated price feeds and template commentaries if OpenAI API keys are not supplied.

---

## 🛠️ System Architecture

```mermaid
graph TD
    Client[Next.js 15 Client UI] <-->|WebSockets & HTTPS| API[FastAPI Server]
    
    subgraph Multi-Agent Engine
        API -->|Trigger Task| Graph[LangGraph Dispatcher]
        Graph --> News[News Intelligence Agent]
        Graph --> Finance[Financial Statement Agent]
        Graph --> Technical[Technical Analysis Agent]
        Graph --> Trend[Market Trend Agent]
        Graph --> Risk[Risk Assessment Agent]
        
        News --> Merge[Synthesize State]
        Finance --> Merge
        Technical --> Merge
        Trend --> Merge
        Risk --> Merge
        
        Merge --> ReportGen[Report Generator Agent]
    end

    subgraph Storage Layer
        ReportGen -->|Save Report| Mongo[(MongoDB Atlas)]
        ReportGen -->|Index Brief Chunks| FAISS[(Local FAISS Index)]
    end

    API -->|RAG Chat Query| FAISS
    API -->|Retrieve Metadata| Mongo
```

---

## 🤖 The Multi-Agent Swarm

1.  **News Intelligence Agent**: Scrapes financial news headlines (Yahoo Finance RSS/Web), runs sentiment scoring (-100 to +100), and flags key market events.
2.  **Financial Statement Agent**: Parses fundamentals, YoY revenue growth, profit/net margins, debt-to-equity leverage, and current liquidity ratios to calculate a health score (0-100).
3.  **Technical Analysis Agent**: Fetches historical stock candle data via `yfinance`, calculates Simple Moving Averages, RSI (14-day), MACD, and Bollinger Bands to output support/resistance levels.
4.  **Market Trend Agent**: Analyzes index rotation, beta volatility correlation, and industry sector momentum.
5.  **Risk Assessment Agent**: Computes drawdown volatility, leverage risk coefficients, and outputs a three-tier stress warning (Low/Medium/High).
6.  **Report Generator Agent**: Integrates individual agent scores, derives a consensus rating (BUY/HOLD/SELL), calculates confidence indices, and compiles a comprehensive Markdown brief.

---

## 📦 Tech Stack

*   **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Zustand, Recharts, Framer Motion, WebSockets.
*   **Backend**: FastAPI, Python 3.11+, LangGraph, FAISS vector search, Pydantic, Motor (Async MongoDB).
*   **Cloud Infrastructure**: MongoDB Atlas (Database), Render (Backend hosting), Vercel (Frontend hosting).

---

## 💻 Installation & Local Manual Setup

Ensure you have **Python 3.11+** and **Node.js 20+** installed.

### 1. Setup Backend
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create and activate your virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create a `.env` file inside the `backend` folder:
   ```env
   MONGODB_URI=your_mongodb_connection_string
   DATABASE_NAME=marketmind_ai
   ENV=development
   USE_MOCK_AGENTS=true
   ```
5. Run the API server:
   ```bash
   python -m app.main
   ```

### 2. Setup Frontend
1. Navigate to the frontend folder:
   ```bash
   cd ../frontend
   ```
2. Install node packages:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open **[http://localhost:3000](http://localhost:3000)** in your browser!

---

## 🛠️ Key Decisions & Trade-Offs

### 1. Robust Zero-Dependency Fallbacks (Mock Mode)
*   **Decision**: Created a dual-mode service layer that automatically triggers mock fallbacks for market data, news crawling, and RAG chats if external credentials (like `OPENAI_API_KEY`) are missing, or if MongoDB is offline.
*   **Why**: Handing in an assignment that crashes instantly due to missing environment variables or database connection errors is a poor user experience. Our synchronous connection tester ping-tests the database on startup; if it fails, it instantly hot-swaps MongoDB with a custom in-memory Mock DB.
*   **Trade-Off**: The AI commentary is heuristic and indicator values are statistically simulated when running in offline mock mode, rather than fully real-time dynamic LLM responses.

### 2. PyTorch and ML Model Bypass for Free Tier VMs
*   **Decision**: Render's free tier has a strict **512MB RAM limit**. PyTorch (required for `sentence-transformers` FAISS RAG embeddings) consumes 800MB+ RAM on load, crashing Render VM instances instantly (OOM). We created a `USE_LIGHTWEIGHT_RAG` toggle.
*   **Why**: When enabled, the backend bypasses importing `sentence-transformers` and instead runs a custom TF-IDF + Cosine Similarity pure-Python vector search.
*   **Trade-Off**: This drops the RAM footprint from **800MB to just 60MB**, allowing 24/7 free hosting, though semantic search queries on reports rely on keyword frequencies instead of deep contextual vector embeddings.

### 3. Password Cryptography Wrapper
*   **Decision**: Bypassed Python's standard `passlib` bcrypt helper.
*   **Why**: Pydantic/Passlib raised critical compatibility crashes on Python 3.13 due to 72-byte password length constraints and deprecated code paths. We wrote a direct native wrapper using Python's modern `bcrypt` package to guarantee long-term stability and fast JWT verification.

---

## 📊 Example Run Output

When you run an analyst execution for a ticker (e.g. `NVDA`), the multi-agent consensus report generates the following Markdown output:

```markdown
# MarketMind AI Research Report
## Asset Workspace Brief: NVDA
**Reference Price:** $127.40 | **Combined Score:** 82.5 / 100 | **Recommendation:** 🟢 BUY

### 1. Executive Summary
Following a parallel agent orchestration review of NVDA, the MarketMind AI platform issues a BUY recommendation.
* Combined Intelligence Score: 82.5 / 100
* System Confidence Index: 86.5%
* Risk Meter: LOW
* Trend Strength: STRONG

### 2. Multi-Agent Deep Dive
*   **News Agent (Sentiment Score: +65.0)**: Sector trends indicate strong demand for Blackwell architecture. High positive sentiment detected across 10 crawled RSS headlines.
*   **Fundamental Agent (Health Score: 85.0)**: YoY Revenue Growth of +122%, profit margin of 25.5%, and low debt-to-equity ratio represent a solid financial foundation.
*   **Technical Agent (Indicators Score: 78.0)**: RSI is at 52 (neutral bullish). Bollinger Bands show price consolidation near SMA support of $125.10.
*   **Risk Agent (Stress Score: 32.0 - LOW RISK)**: Strong cash reserves mitigate high market beta exposure.
```

---

## 🚀 Future Improvements (What We Would Build Next)

If we had more time to expand the platform, we would prioritize:
1.  **Distributed Queues**: Transition from FastAPI's local `BackgroundTasks` fallback to a production Redis + Celery worker cluster to enable parallel processing of multiple concurrent user agent requests.
2.  **True Cloud RAG**: Upgrade the local FAISS/TF-IDF indexes to **MongoDB Atlas Vector Search** for scalable, persistent, and centralized semantic search.
3.  **Real-Time Data Integration**: Replace Yahoo Finance scraping with official WebSocket feeds from Alpaca or Finnhub for real-time sub-second price updates.
4.  **Sandbox Agent Code Execution**: Integrate an isolated Docker sandbox container (like LangChain's PythonREPL tool) so agents can write and run custom mathematical models on stock data safely.

---

## 📄 Bonus Points: Pair-Programming Chat Transcripts

Per the assignment criteria, all chat transcripts and developer-LLM logs reflecting the thought process, architectural pivots, and debugging sessions are documented in the project root:
👉 **[llm_chat_transcript.md](file:///C:/Users/salap/.gemini/antigravity/scratch/marketmind-ai/llm_chat_transcript.md)** (saved in the ZIP package)

