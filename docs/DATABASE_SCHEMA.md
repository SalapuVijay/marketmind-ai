# Database Schema Design - MarketMind AI

MarketMind AI is designed with MongoDB as its core transactional and document store. Below is the structural field breakdown of collections.

---

## 1. Collection Layouts

### Users Collection (`users`)
- **Purpose**: Stores credentials, profile usernames, roles, and creation timestamps.
- **Fields**:
  - `_id`: `ObjectId` (Primary Key)
  - `username`: `String` (Unique)
  - `email`: `String` (Unique, Index)
  - `hashed_password`: `String` (Bcrypt)
  - `role`: `String` (Default: "user")
  - `created_at`: `Date`

### Reports Collection (`reports`)
- **Purpose**: Indexes complete synthesized analyst briefs, agent sub-scores, and metadata.
- **Fields**:
  - `_id`: `String` (Equal to `run_id` for key matching)
  - `ticker`: `String` (Index)
  - `timestamp`: `Date` (Index)
  - `overall_recommendation`: `String` ("BUY", "HOLD", "SELL")
  - `price_at_analysis`: `Double`
  - `risk_meter`: `String` ("LOW", "MEDIUM", "HIGH")
  - `trend_strength`: `String` ("WEAK", "MODERATE", "STRONG")
  - `scores`: `Document`
    - `news_sentiment`: `Double`
    - `fundamental_score`: `Double`
    - `technical_score`: `Double`
    - `trend_score`: `Double`
    - `risk_score`: `Double`
    - `confidence_score`: `Double`
  - `analysis_markdown`: `String`

### Portfolios Collection (`portfolio`)
- **Purpose**: Manages active stock positions and average cost bases per user account.
- **Fields**:
  - `user_id`: `String` (Index)
  - `assets`: `Array` of `Documents`
    - `symbol`: `String`
    - `shares`: `Double`
    - `average_cost`: `Double`

### Watchlists Collection (`watchlists`)
- **Purpose**: Stores simple array lists of watched assets.
- **Fields**:
  - `user_id`: `String` (Index)
  - `symbols`: `Array` of `Strings`

### Agent Runs Collection (`agent_runs`)
- **Purpose**: Stores execution states, progress numbers, and logs for current WebSocket streams.
- **Fields**:
  - `_id`: `String` (Run ID UUID)
  - `ticker`: `String`
  - `user_id`: `String`
  - `status`: `String` ("running", "completed", "failed")
  - `progress_pct`: `Integer`
  - `logs`: `Array` of `Documents`
    - `timestamp`: `String`
    - `agent_name`: `String`
    - `message`: `String`
    - `progress_pct`: `Integer`
    - `status`: `String`
  - `created_at`: `Date`
