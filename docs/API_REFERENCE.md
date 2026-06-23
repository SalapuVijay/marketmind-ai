# API Reference Guide - MarketMind AI

All endpoints are hosted on port `8000` and prefixed with `/api`.

---

## 1. Authentication Endpoints

### Register Seat
- **Route**: `POST /auth/register`
- **Request Body**:
  ```json
  {
    "username": "analyst",
    "email": "analyst@marketmind.ai",
    "password": "securepassword"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "access_token": "jwt_token_string",
    "token_type": "bearer",
    "username": "analyst",
    "role": "user"
  }
  ```

### Connect / Login
- **Route**: `POST /auth/login`
- **Request Body**:
  ```json
  {
    "email": "analyst@marketmind.ai",
    "password": "password123"
  }
  ```
- **Response (200 OK)**: Same as register.

---

## 2. Multi-Agent & WebSocket Endpoints

### Trigger Agent Run
- **Route**: `POST /agents/run/{symbol}`
- **Security**: Bearer Token required.
- **Response (200 OK)**:
  ```json
  {
    "run_id": "run_982hfksh8",
    "ticker": "AAPL",
    "status": "running"
  }
  ```

### WebSocket Log Handle
- **Route**: `WS /agents/ws/{run_id}`
- **Streams**:
  ```json
  {
    "type": "agent_progress",
    "data": {
      "timestamp": "2026-06-23T14:36:32",
      "agent_name": "Technical Analysis Agent",
      "message": "Technical Score: 78.4/100 (RSI: 54.0, Trend: UP)",
      "progress_pct": 60,
      "status": "running"
    }
  }
  ```

---

## 3. Reports & Portfolio Endpoints

### List Reports
- **Route**: `GET /reports`
- **Query Params**: `ticker` (optional), `recommendation` (optional)
- **Response (200 OK)**: Array of generated report objects.

### Semantic Vector Search
- **Route**: `GET /reports/semantic-search?q={query}`
- **Response (200 OK)**: Array of matched report chunks with similarity scores.

### Get Portfolio Holding
- **Route**: `GET /portfolio`
- **Response (200 OK)**:
  ```json
  [
    {
      "symbol": "AAPL",
      "shares": 50,
      "average_cost": 178.5,
      "current_price": 189.3,
      "total_value": 9465.0,
      "total_gain": 540.0,
      "gain_percentage": 6.05
    }
  ]
  ```
