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

## Phase 2 Demos (Working)

### Demo 4 — Market Data REST API

```bash
# Fetch Binance assets (public)
curl http://localhost:8000/api/v1/market-data/binance/assets
# Expected: 200 OK with list of normalized Binance assets

# Fetch Binance BTCUSDT ticker (public)
curl http://localhost:8000/api/v1/market-data/binance/ticker/BTCUSDT
# Expected: 200 OK with normalized ticker data

# Fetch Binance BTCUSDT 1h klines (public)
curl "http://localhost:8000/api/v1/market-data/binance/ohlcv/BTCUSDT?interval=1h&limit=5"
# Expected: 200 OK with list of normalized OHLCV elements

# Fetch VNDirect VNM ticker (public)
curl http://localhost:8000/api/v1/market-data/vndirect/ticker/VNM
# Expected: 200 OK with normalized ticker data

# Fetch VNDirect VNM OHLCV (Not Supported)
curl http://localhost:8000/api/v1/market-data/vndirect/ohlcv/VNM
# Expected: 501 Not Implemented ("Operation OHLCV is not supported by provider vndirect")
```

### Demo 5 — WebSocket Tick Streaming

To demo real-time tick streaming, we can use `wscat` to connect to the backend's WebSocket route:

```bash
# Install wscat globally (requires Node.js)
npm install -g wscat

# Connect to the local market data WebSocket stream
wscat -c ws://localhost:8000/ws/market/BTCUSDT

# Expected output:
# Connected (press CTRL+C to quit)
# < {"symbol":"BTCUSDT","provider":"binance","price":"...","volume_24h":"...","change_24h_pct":"...","high_24h":"...","low_24h":"...","timestamp":"..."}
# < {"type":"ping"} (sent periodically as keepalive ping)
```

## Phase 2+ Demos (Not Yet Implemented)

### 6. Signal Generation Demo — 🔜

### 7. Smart Order Demo (Paper Mode) — 🔜

### 8. Order Execution Demo (Paper Mode) — 🔜

> **⚠️ Verify `LIVE_TRADING_ENABLED=false` before running any order demo.**

### 9. LLM Fallback Demo — 🔜

### 10. Cost Governance Demo — 🔜
