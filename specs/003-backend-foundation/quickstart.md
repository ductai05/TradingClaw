# Quickstart: Backend Foundation (Phase 1)

## Prerequisites

- Python 3.12+
- A Supabase project (local via CLI or cloud) with the `src/db/001_backend_tables.sql` schema applied

## Setup (< 5 minutes)

```bash
# 1. Clone the repo (if not already)
git clone https://github.com/your-org/TradingClaw.git
cd TradingClaw

# 2. Create virtual environment
python -m venv .venv
source .venv/bin/activate      # Linux/Mac
# .venv\Scripts\activate       # Windows

# 3. Install dependencies
pip install -r requirements.txt

# 4. Copy env template
cp .env.example .env
# Edit .env with your Supabase URL and service role key

# 5. Start the backend
uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
```

## Verify

```bash
# Health check
curl http://localhost:8000/health
# Expected: {"status":"healthy","environment":"development"}

# Swagger docs
open http://localhost:8000/docs
```

## Run Tests

```bash
pytest src/apps/tests/ -v
pytest src/apps/tests/ -v --cov=src/apps --cov-report=term-missing
```

## Environment Variables (Phase 1 minimum)

| Variable | Required | Example |
| --- | --- | --- |
| `SUPABASE_URL` | Yes | `http://localhost:54321` |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | `eyJ...` |
| `CREDENTIAL_ENCRYPTION_KEY` | Yes | `Fernet.generate_key()` output |
| `ENVIRONMENT` | No | `development` (default) |
| `CORS_ORIGINS` | No | `http://localhost:5173` (default) |
| `AGENT_INGEST_API_KEY` | No (dev) | Required in non-dev environments |
