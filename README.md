# MarketMind AI - Autonomous Financial Research Terminal

MarketMind AI is a full-stack, Multi-Agent Autonomous Investment & Trend Research platform. Modeled after a modern Bloomberg Terminal and powered by specialized AI agents running on parallel LangGraph pipelines, the platform allows analysts to evaluate equities, stream real-time logs, chart technical indicators, and chat with historical briefs via semantic RAG search.

---

## System Architecture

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

## Features

- **Parallel Agent Graph**: Orchestrates 5 specialized analysis agents concurrently (News, Fundamentals, Technicals, Macro Trends, Risks) using LangGraph, synthesizes results, and spawns a 6th agent to write report briefs.
- **Bloomberg Terminal UI**: Black background trading workstation with glowing green accents, animated charts, and resizable layout columns using Tailwind and Framer Motion.
- **RAG Chat Workspace**: Ask natural language questions regarding generated briefs; retrieves matching context using local FAISS indexes and cites specific reports.
- **Real-Time Log Streamer**: WebSocket connection manager streams progress messages from individual agents as they crawl and calculate.
- **Local Fallback (Mock) Mode**: Runs seamlessly out-of-the-box using simulated indicators and template commentary if OpenAI API keys are not supplied.
- **Portfolio & Watchlist Manager**: Records mock positions, evaluates aggregate portfolio returns, and computes weighted beta risk coefficients.

---

## API Specifications

All endpoints are prefixed with `/api` (port `8000`).

| Route | Method | Description | Security |
| :--- | :--- | :--- | :--- |
| `/auth/register` | `POST` | Create a new analyst account and return a JWT token | Open |
| `/auth/login` | `POST` | Verify credentials and return a JWT token | Open |
| `/auth/me` | `GET` | Retrieve logged-in profile metrics | Protected (Bearer JWT) |
| `/agents/run/{symbol}` | `POST` | Trigger background LangGraph workflow for symbol | Protected (Bearer JWT) |
| `/agents/run/{run_id}` | `GET` | Retrieve progress percentages and logs for active run | Protected (Bearer JWT) |
| `/reports` | `GET` | List all compiled research reports | Protected (Bearer JWT) |
| `/reports/semantic-search`| `GET` | Query past reports using natural language semantic matching | Protected (Bearer JWT) |
| `/reports/{id}` | `GET` | Retrieve complete details of a single report | Protected (Bearer JWT) |
| `/reports/{id}/export/markdown`| `GET` | Export and download report in Markdown file format | Protected (Bearer JWT) |
| `/watchlist` | `GET` | Get user stock watchlist symbols | Protected (Bearer JWT) |
| `/watchlist/add` | `POST` | Save a new stock symbol to watchlist | Protected (Bearer JWT) |
| `/portfolio` | `GET` | Retrieve user positions with current value and gain | Protected (Bearer JWT) |
| `/portfolio/add` | `POST` | Add or update a transaction position holding | Protected (Bearer JWT) |
| `/market/dashboard` | `GET` | Get index metrics, gainers, losers, and sector heatmap | Protected (Bearer JWT) |

---

## Database Schemas

### Users Collection (`users`)
```json
{
  "_id": "ObjectId",
  "username": "analyst",
  "email": "analyst@marketmind.ai",
  "hashed_password": "bcrypt_hash_string",
  "role": "admin",
  "created_at": "ISODate"
}
```

### Reports Collection (`reports`)
```json
{
  "_id": "run_id_string",
  "ticker": "AAPL",
  "timestamp": "ISODate",
  "overall_recommendation": "BUY",
  "scores": {
    "news_sentiment": 45.0,
    "fundamental_score": 82.5,
    "technical_score": 74.0,
    "trend_score": 68.2,
    "risk_score": 32.4,
    "confidence_score": 86.5
  },
  "analysis_markdown": "# MarketMind AI Report...",
  "price_at_analysis": 189.30,
  "risk_meter": "LOW",
  "trend_strength": "STRONG"
}
```

### Portfolios Collection (`portfolio`)
```json
{
  "user_id": "user_id_string",
  "assets": [
    {
      "symbol": "AAPL",
      "shares": 50,
      "average_cost": 178.50
    }
  ]
}
```

---

## Installation & Setup Instructions

### Option 1: Local Manual Setup (Zero Docker Dependencies)

Ensure you have **Python 3.11+** and **Node.js 20+** installed.

#### 1. Setup Backend
1. Open a terminal in `backend/`.
2. Install virtual environment and packages:
   ```bash
   python -m venv venv
   .\venv\Scripts\activate # On Windows PowerShell
   pip install -r requirements.txt
   ```
3. Set environment variables (optional). Create a `.env` file:
   ```env
   OPENAI_API_KEY=your_openai_key # If empty, mock mode executes automatically
   ENV=development
   ```
4. Run the API server:
   ```bash
   python -m uvicorn app.main:app --reload --port 8000
   ```
   *Note: On startup, the backend automatically seeds the database with the user `analyst@marketmind.ai` (password: `password123`) and sample reports.*

#### 2. Setup Frontend
1. Open another terminal in `frontend/`.
2. Install node dependencies:
   ```bash
   npm install
   ```
3. Run the Next.js dev server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser. Click **Enter Workspace** and click **Fill Recruiter Demo** to log in instantly.

---

### Option 2: Docker Compose Orchestration

Ensure Docker Desktop is running.

1. Navigate to the root directory containing `docker-compose.yml`.
2. Run the build and start command:
   ```bash
   docker-compose up --build
   ```
3. Docker will download image layers and spin up MongoDB, Redis, FastAPI backend, Celery worker queue, and the Next.js client.
4. Access the web client at [http://localhost:3000](http://localhost:3000).
