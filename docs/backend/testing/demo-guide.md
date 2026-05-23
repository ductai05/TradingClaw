# Demo Guide — TradingClaw Backend

## Prerequisites

1. Backend running locally: `uvicorn src.apps.main:app --reload`
2. Supabase running (local or cloud)
3. Environment variables configured (see [`deployment/environment-variables.md`](../deployment/environment-variables.md))

## Phase 1 Demos (Working)

### Demo 0 — Health Check

```bash
# No auth required
curl http://localhost:8000/health
# Expected: {"status":"healthy","environment":"development"}
```

### Demo 1 — Auth Flow & Profile CRUD

```bash
# Sign up via Supabase Auth
curl -X POST "${SUPABASE_URL}/auth/v1/signup" \
  -H "apikey: ${SUPABASE_ANON_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"email": "demo@example.com", "password": "demo123456"}'

# Use the returned JWT for authenticated requests
export JWT="<access_token_from_signup>"

# Create profile
curl -X POST http://localhost:8000/api/v1/profiles/me \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"full_name": "Demo User", "risk_level": "medium"}'
# Expected: 201 Created with profile data

# Read profile
curl http://localhost:8000/api/v1/profiles/me \
  -H "Authorization: Bearer ${JWT}"
# Expected: 200 OK with profile data

# Update profile
curl -X PATCH http://localhost:8000/api/v1/profiles/me \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"risk_level": "high"}'
# Expected: 200 OK with updated profile

# Delete profile
curl -X DELETE http://localhost:8000/api/v1/profiles/me \
  -H "Authorization: Bearer ${JWT}"
# Expected: 204 No Content
```

### Demo 2 — Exchange Credential Onboarding

```bash
# Store credentials (encrypted at rest)
curl -X PUT http://localhost:8000/api/v1/credentials/binance \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"api_key": "test-api-key", "secret_key": "test-secret-key", "key_label": "demo"}'
# Expected: 200 OK — response has NO api_key/secret_key fields

# List credentials (masked)
curl http://localhost:8000/api/v1/credentials \
  -H "Authorization: Bearer ${JWT}"
# Expected: Array with exchange_name, key_label, NO raw keys

# Read single credential (masked)
curl http://localhost:8000/api/v1/credentials/binance \
  -H "Authorization: Bearer ${JWT}"
# Expected: 200 OK — exchange_name, key_label, NO raw keys

# Rotate credentials
curl -X PUT http://localhost:8000/api/v1/credentials/binance \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"api_key": "new-api-key", "secret_key": "new-secret-key", "key_label": "rotated"}'
# Expected: 200 OK — updated credentials

# Delete credentials
curl -X DELETE http://localhost:8000/api/v1/credentials/binance \
  -H "Authorization: Bearer ${JWT}"
# Expected: 204 No Content
```

### Demo 3 — Agent Result Ingestion

```bash
# Ingest a result (agent API key auth)
curl -X POST http://localhost:8000/api/v1/agent-results \
  -H "X-Agent-Api-Key: ${AGENT_INGEST_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"user_id": "<user_uuid>", "agent_name": "insight", "asset_symbol": "BTC", "insight_type": "technical", "summary": "BTC bullish based on RSI"}'
# Expected: 201 Created with result data

# Retrieve results (JWT auth, scoped to user)
curl http://localhost:8000/api/v1/agent-results/me \
  -H "Authorization: Bearer ${JWT}"
# Expected: Array of agent results for this user only
```

## Phase 2+ Demos (Not Yet Implemented)

### 4. Market Data Demo — 🔜

### 5. Signal Generation Demo — 🔜

### 6. Smart Order Demo (Paper Mode) — 🔜

### 7. Order Execution Demo (Paper Mode) — 🔜

> **⚠️ Verify `LIVE_TRADING_ENABLED=false` before running any order demo.**

### 8. LLM Fallback Demo — 🔜

### 9. Cost Governance Demo — 🔜
