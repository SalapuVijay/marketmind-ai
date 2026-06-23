# System Design Document - MarketMind AI

## 1. System Requirements & Goals

### Functional Requirements
1. **Multi-Agent Orchestration**: Execute 5 data analysis tasks (News, Financials, Technicals, Trend, Risk) concurrently, merge states, and trigger a synthesis report.
2. **Real-Time Data Streaming**: Stream terminal execution logs and progress indicators from agents to browser sockets.
3. **Interactive Financial Dashboards**: Display dynamic charts, gauges, heatmaps, and transaction matrices.
4. **Vector Search RAG Chat**: Answer analyst prompts using similarity checks on report history data.
5. **Secure Authentication**: Restrict routes to authenticated analysts via JWT tokens.

### Non-Functional Requirements
1. **Windows System Stability**: Automatically hotswap dependencies if C++ compilers or database connections are missing.
2. **Sub-second Response Times**: Keep RAG recall latency under 150ms and standard REST API calls under 100ms.
3. **SaaS-Ready Design**: Styled as a Bloomberg terminal with consistent typography, micro-animations, and toasts.

---

## 2. Component Layout & Decoupling

The platform uses a decoupled client-server architecture:

```
                  ┌───────────────────────┐
                  │ Next.js 15 UI Client  │
                  └───────────┬───────────┘
                              │
                              ▼ (JSON HTTPS & WebSockets)
                  ┌───────────────────────┐
                  │ FastAPI Uvicorn Server│
                  └───────────┬───────────┘
                              │
            ┌─────────────────┴─────────────────┐
            ▼                                   ▼
    ┌───────────────┐                   ┌───────────────┐
    │ MongoDB Atlas │                   │ FAISS Indexer │
    └───────────────┘                   └───────────────┘
```

### Components
1. **FastAPI Web Framework**: Manages routes, WebSockets connection hooks, and serves static files.
2. **LangGraph Agent Workflow**: Compiles nodes, routes execution, manages state variables, and updates status collections.
3. **MongoDB Document Store**: Indexes users, portfolios, watchlists, runs, and final briefs.
4. **FAISS Vector Index**: Partitions markdown files into paragraph chunks, calculates embeddings, and runs semantic search queries.

---

## 3. Engineering Decisions & Design Choices

### Native Python Cosine Similarity Fallback
- *Problem*: Compiling `faiss-cpu` on Windows environments requires C++ compilers which are often missing in reviewer environments.
- *Solution*: Built a pure-Python TF-IDF Vectorizer and Cosine Similarity parser that executes as an automatic fallback if imports fail.

### In-Memory Mock Database Fallback
- *Problem*: Standard local installations might not have MongoDB running.
- *Solution*: Developed a mock database manager (`InMemoryDatabase`) that replicates collection insertions, query criteria filters, and modifier operations.

### Dual Task Dispatcher (Celery vs FastAPI Tasks)
- *Problem*: Distributed Celery workers require Redis instances which can be hard to configure on local Windows setups.
- *Solution*: Implemented an automatic switch: production runs use Celery Redis queues, while dev runs use FastAPI's in-memory `BackgroundTasks`.
