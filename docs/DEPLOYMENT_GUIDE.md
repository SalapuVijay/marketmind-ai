# Deployment Guide - MarketMind AI

## 1. Production Docker Setup

Ensure you have Docker and Docker Compose installed.

### Environment Variable Checklist
In production, verify that you create a `.env` file containing the following:
```env
# API gateway secret for signing JWTs (must be high-entropy hash)
SECRET_KEY=e834c8928ab2cd...

# Actual Database URIs
MONGODB_URI=mongodb://username:password@mongo-host:27017/db
REDIS_URI=redis://redis-host:6379/0

# Production Flags
ENV=production
USE_MOCK_AGENTS=false # set to false to execute live OpenAI workflows
OPENAI_API_KEY=sk-proj-...
```

---

## 2. Docker Compose Execution

1. Build and boot all five services:
   ```bash
   docker-compose up --build -d
   ```
2. Check active containers:
   ```bash
   docker-compose ps
   ```
3. Watch logs of active agent runs:
   ```bash
   docker-compose logs -f backend
   ```

---

## 3. Production Hardening Checklist

1. **Enable TLS/SSL**: Hook up an Nginx or Traefik reverse proxy to serve HTTPS (port 443) and map WebSocket protocol redirects (`wss://`).
2. **Setup MongoDB Indexes**: Run seed commands to verify indexes are mapped:
   ```javascript
   db.users.createIndex({ "email": 1 }, { unique: true })
   db.reports.createIndex({ "ticker": 1, "timestamp": -1 })
   ```
3. **Isolate Worker Computes**: Map Celery workers to dedicated containers to prevent network lag from interrupting the FastAPI gateways.
