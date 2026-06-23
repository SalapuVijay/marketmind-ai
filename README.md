# MarketMind AI - Autonomous Financial Research Terminal

MarketMind AI is a full-stack, Multi-Agent Autonomous Investment & Trend Research platform. Modeled after a modern Bloomberg Terminal and powered by specialized AI agents running on parallel LangGraph pipelines, the platform allows analysts to evaluate equities, stream real-time logs, chart technical indicators, and chat with historical briefs via semantic RAG search.

---

### 🌐 Live Production Links
*   **Live Workstation (Frontend)**: [https://marketmind-ai-one.vercel.app](https://marketmind-ai-one.vercel.app)
*   **API Service Engine (Backend)**: [https://marketmind-ai.onrender.com](https://marketmind-ai.onrender.com)
*   **Database Cloud (MongoDB Atlas)**: Integrated & Synced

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
