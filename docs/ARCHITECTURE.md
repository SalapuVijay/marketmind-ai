# Technical Architecture - MarketMind AI

## 1. Frontend Architecture (Next.js 15 App Router)

- **Client-Side Rendering (CSR)**: Dashboard modules, interactive charts (Recharts), and WebSocket streams require dynamic browser-level DOM calculations. These components use the `"use client"` directive.
- **Global State Management**: Powered by **Zustand**. The store manages:
  - User session tokens (persisted in `localStorage`).
  - Watched symbols and live portfolio summaries.
  - Active WebSocket listener channels, log queues, and progress bar updates.
- **Micro-Animations**: Renders panels, fade transitions, and spinners using **Framer Motion** and Tailwind transition parameters.

---

## 2. Backend Concurrency & Asynchronous Design (FastAPI)

- **FastAPI / Uvicorn**: Runs on an async event loop (using Python's `asyncio` framework).
- **Asynchronous Database Client**: Queries MongoDB using `motor.motor_asyncio.AsyncIOMotorClient`, preventing database operations from blocking the Uvicorn worker thread.
- **LangGraph State Management**: The graph workflow represents states as standard dictionaries. Because nodes are async functions, they compile into execution pipelines that run concurrently.
- **WebSocket Broadcast Manager**: Uses an in-memory client registry map (`run_id` -> `[WebSockets]`). Thread-safe exception catch blocks disconnect broken handles when clients close pages.

---

## 3. RAG Architecture

```
[Markdown Report Document]
          │
          ▼ (Chunk Splitter)
   [Paragraphs List]
          │
          ▼ (Sentence Transformer / TF-IDF Vectorizer)
   [Embeddings Float32 Array]
          │
          ▼
   [FAISS Flat L2 Vector Database Index]
```

### Retrieval Cycle
1. User enters query: *"What are the risks of AAPL?"*
2. Context scanner retrieves matching report paragraphs using Vector similarity math.
3. Matching paragraphs are formatted into an LLM prompt as system instructions.
4. GPT-4o synthesizes the text to formulate a structured answer.
