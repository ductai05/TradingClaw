# Demo Guide — TradingClaw Backend

## Prerequisites

1. Backend running locally: `uvicorn src.apps.main:app --reload`
2. Supabase running (local or cloud)
3. Environment variables configured (see [`deployment/environment-variables.md`](../deployment/environment-variables.md))
4. At least one LLM API key set (Groq recommended)

## Demo Scripts

### 1. Auth Flow Demo

```bash
# Sign up via Supabase Auth
curl -X POST "${SUPABASE_URL}/auth/v1/signup" \
  -H "apikey: ${SUPABASE_ANON_KEY}" \
  -d '{"email": "demo@example.com", "password": "demo123456"}'

# Use the returned JWT for authenticated requests
export JWT="<access_token_from_signup>"

# Create profile
curl -X POST http://localhost:8000/api/v1/profiles/me \
  -H "Authorization: Bearer ${JWT}" \
  -d '{"full_name": "Demo User", "risk_level": "moderate"}'
```

### 2. Exchange Onboarding Demo

```bash
# Save Binance credentials (paper mode)
curl -X PUT http://localhost:8000/api/v1/credentials/binance \
  -H "Authorization: Bearer ${JWT}" \
  -d '{"api_key": "test-api-key", "secret_key": "test-secret-key", "key_label": "demo"}'

# Verify credentials
curl -X POST http://localhost:8000/api/v1/credentials/binance/verify \
  -H "Authorization: Bearer ${JWT}"
```

### 3. Market Data Demo

```bash
# Fetch static assets
curl http://localhost:8000/api/v1/market-data/binance/assets

# Fetch ticker
curl http://localhost:8000/api/v1/market-data/binance/ticker/BTCUSDT

# Fetch OHLCV
curl "http://localhost:8000/api/v1/market-data/binance/ohlcv/BTCUSDT?interval=1h&limit=24"

# WebSocket (use wscat or similar)
# wscat -c ws://localhost:8000/ws/market/BTCUSDT
```

### 4. Signal Generation Demo

```bash
# Trigger insight analysis
curl -X POST http://localhost:8000/api/v1/agent-outputs/insight \
  -H "Authorization: Bearer ${JWT}" \
  -d '{"symbol": "BTCUSDT"}'

# Read generated signal
curl http://localhost:8000/api/v1/agent-outputs/insight \
  -H "Authorization: Bearer ${JWT}"
```

### 5. Smart Order Demo (Paper Mode)

```bash
# Create a trailing stop
curl -X POST http://localhost:8000/api/v1/smart-orders \
  -H "Authorization: Bearer ${JWT}" \
  -d '{"symbol": "BTCUSDT", "order_type": "trailing_stop", "trailing_distance": 500}'

# Evaluate against a tick
curl -X POST http://localhost:8000/api/v1/smart-orders/evaluate \
  -H "Authorization: Bearer ${JWT}" \
  -d '{"symbol": "BTCUSDT", "price": 67000}'

# List smart orders
curl http://localhost:8000/api/v1/smart-orders \
  -H "Authorization: Bearer ${JWT}"
```

### 6. Order Execution Demo (Paper Mode)

> **⚠️ Verify `LIVE_TRADING_ENABLED=false` before running.**

```bash
# Place a paper order
curl -X POST http://localhost:8000/api/v1/orders \
  -H "Authorization: Bearer ${JWT}" \
  -d '{"symbol": "BTCUSDT", "side": "BUY", "quantity": 0.001, "order_type": "MARKET", "client_order_id": "demo-001"}'

# List orders
curl http://localhost:8000/api/v1/orders \
  -H "Authorization: Bearer ${JWT}"
```

### 7. LLM Fallback Demo

```bash
# Set GROQ_API_KEY to an invalid value in .env
# Restart the backend
# Trigger an insight request → should fall back to OpenRouter

curl -X POST http://localhost:8000/api/v1/agent-outputs/insight \
  -H "Authorization: Bearer ${JWT}" \
  -d '{"symbol": "BTCUSDT"}'

# Check the response meta.llm.provider → should show "openrouter"
# Check system_logs for the fallback audit entry
```

### 8. Cost Governance Demo

```bash
# Check usage summary
curl http://localhost:8000/api/v1/llm-usage/me/summary \
  -H "Authorization: Bearer ${JWT}"

# Make several LLM calls to accumulate usage
# Watch for quota warnings at 80% budget
```
