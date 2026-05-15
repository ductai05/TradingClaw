# TradingClaw Backend

FastAPI backend foundation for TradingClaw. It uses Supabase Auth for JWT identity, Supabase PostgreSQL for persistence, encrypted exchange credentials, static market data clients, and LangGraph agent result ingestion.

## Local Setup

```powershell
cd backend
python -m pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Health check:

```text
GET /health
```

Protected frontend routes expect:

```text
Authorization: Bearer <supabase-access-token>
```

LangGraph ingestion uses:

```text
X-Agent-Api-Key: <AGENT_INGEST_API_KEY>
```

`AGENT_INGEST_API_KEY` is optional only in development.

## Main Endpoints

- `GET /health`
- `GET|POST|PATCH|DELETE /api/v1/profiles/me`
- `GET /api/v1/credentials`
- `PUT|DELETE /api/v1/credentials/{exchange_name}`
- `GET /api/v1/market-data/{provider}/assets`
- `GET /api/v1/market-data/{provider}/ticker/{symbol}`
- `POST /api/v1/agent-results`
- `GET /api/v1/agent-results/me`

## Tests

```powershell
cd backend
pytest
```
