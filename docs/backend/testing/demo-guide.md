# Demo Guide — TradingClaw Backend

> For the project-wide test plan, see [`docs/testing/test-plan.md`](../../testing/test-plan.md).
> For the Bruno API collection guide, see [`docs/testing/bruno-testing.md`](../../testing/bruno-testing.md).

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
  -d '{"email": "demo@example.com", "password": "<E2E_LOGIN_PASSWORD>"}'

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

# Unsupported equity-provider routes now fail validation with HTTP 400 or 422.
# The active demo path is Binance Testnet candles.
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

## Phase 3A Demos (Bot Engine Simulation)

Phase 3A demos use only in-memory simulation state. They do not require exchange credentials, credential decryption, order APIs, database migrations, LangChain, LangGraph, Groq, or any LLM provider.

The automated route tests exercise the same deterministic flows with mock ticks:

- `test_process_tick_triggers_alert`
- `test_alerts_ordered_desc`
- `test_monitor_health_includes_bot_engine_websocket_manager_market_data_service_backend`
- `test_tutor_alert_cross_user_404`

### Demo 6 - Bot Engine Trailing Stop Simulation

```bash
# Requires a Supabase JWT from Demo 1
export JWT="<access_token>"

# Create trailing stop simulation
curl -s -X POST http://localhost:8000/api/v1/bots/simulations \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"simulation_type":"trailing_stop","symbol":"BTCUSDT","config":{"entry_price":"50000.00","trailing_distance":"2000.00"}}' | python -m json.tool

# Save the returned simulation_id
export TS_SIM_ID="<simulation_id>"

# List current-user simulations for the frontend bot list
curl -s http://localhost:8000/api/v1/bots/simulations \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool

# Raise the peak price
curl -s -X POST http://localhost:8000/api/v1/bots/simulations/${TS_SIM_ID}/ticks \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","price":"53000.00","timestamp":"2026-05-23T15:00:01Z"}' | python -m json.tool

# Trigger the trailing stop alert
curl -s -X POST http://localhost:8000/api/v1/bots/simulations/${TS_SIM_ID}/ticks \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","price":"50900.00","timestamp":"2026-05-23T15:00:02Z"}' | python -m json.tool

# Save the returned alert_id
export TS_ALERT_ID="<alert_id>"
```

Expected: the final tick returns status `TRIGGERED`, one alert with `alert_type="trailing_stop_triggered"`, and `mode="simulation"`.

Frontend integration note: the Bots screen uses `GET /api/v1/bots/simulations`,
`POST /api/v1/bots/simulations`, `GET /api/v1/bots/simulations/{simulation_id}`,
`POST /api/v1/bots/simulations/{simulation_id}/ticks`, and
`POST /api/v1/bots/simulations/{simulation_id}/stop`. Unsupported update and
delete controls are not part of the real-runtime UI.

### Demo 7 - Bot Engine OCO Simulation

```bash
# Create OCO simulation
curl -s -X POST http://localhost:8000/api/v1/bots/simulations \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"simulation_type":"oco","symbol":"BTCUSDT","config":{"entry_price":"50000.00","take_profit_price":"55000.00","stop_loss_price":"48000.00"}}' | python -m json.tool

# Save the returned simulation_id
export OCO_SIM_ID="<simulation_id>"

# Trigger the take-profit side
curl -s -X POST http://localhost:8000/api/v1/bots/simulations/${OCO_SIM_ID}/ticks \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","price":"55100.00","timestamp":"2026-05-23T15:05:01Z"}' | python -m json.tool
```

Expected: the tick returns status `TRIGGERED`, one `take_profit_triggered` alert, and no later stop-loss alert can be emitted for the same simulation.

### Demo 8 - Monitor Agent Simulation Status

```bash
curl -s http://localhost:8000/api/v1/monitor/status \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool

curl -s http://localhost:8000/api/v1/monitor/alerts \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Expected: status includes simulation counts plus `components.bot_engine`, `components.websocket_manager`, `components.market_data_service`, and `components.backend`. Alerts are current-user scoped, newest first, and default to limit 50.

### Demo 9 - Tutor Agent Rule-Based Explanations

```bash
curl -s -X POST http://localhost:8000/api/v1/tutor/explain \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"topic":"trailing_stop"}' | python -m json.tool

curl -s -X POST http://localhost:8000/api/v1/tutor/explain \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"topic":"alert","alert_id":"'"${TS_ALERT_ID}"'"}' | python -m json.tool

curl -s -X POST http://localhost:8000/api/v1/tutor/explain \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"topic":"limitations"}' | python -m json.tool
```

Expected: explanations are deterministic text. Alert explanations work only for the current user's alert IDs; another user's alert ID must return 404/not found.

### Demo 9B - Gemini Tutor Feedback

Server-side Gemini configuration is optional for local demos. When `GEMINI_API_KEY`
or `GEMINI_API_KEYS` is absent, the endpoint returns deterministic fallback
content with `generated_via="fallback"`.

```bash
curl -s -X POST http://localhost:8000/api/v1/tutor/feedback \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"context":"journal_feedback","symbol":"BTCUSDT","emotion":"greedy","outcome":"loss","trade_type":"long","notes":"Chased the pump."}' | python -m json.tool

curl -s -X POST http://localhost:8000/api/v1/tutor/feedback \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"context":"market_analysis","symbol":"BTCUSDT"}' | python -m json.tool
```

Expected: responses include `advisory="not_trading_advice"`. Raw journal notes
are not echoed. With server-side Gemini configured, `generated_via="llm"` and
`model_name` contains the configured Gemini model.

## Binance Sandbox Demo

The Binance sandbox demo uses only Binance Spot Testnet and virtual funds.

Prerequisites:

```env
LIVE_TRADING_ENABLED=false
BINANCE_USE_TESTNET=true
BINANCE_TESTNET_BASE_URL=https://testnet.binance.vision
```

Store a Testnet credential:

```bash
curl -s -X PUT http://localhost:8000/api/v1/credentials/binance_testnet \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"api_key":"<binance-testnet-api-key>","secret_key":"<binance-testnet-secret-key>","key_label":"binance-testnet"}' | python -m json.tool
```

Validate the Testnet credential through account balance capability:

```bash
curl -s -X POST http://localhost:8000/api/v1/credentials/binance_testnet/validate \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"capability":"account_balance"}' | python -m json.tool
```

Disable and re-enable the Testnet credential:

```bash
curl -s -X PATCH http://localhost:8000/api/v1/credentials/binance_testnet/state \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"enabled":false}' | python -m json.tool

curl -s -X PATCH http://localhost:8000/api/v1/credentials/binance_testnet/state \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"enabled":true}' | python -m json.tool
```

Fetch candles:

```bash
curl -s "http://localhost:8000/api/v1/candles?symbol=BTCUSDT&interval=1h&limit=20" | python -m json.tool
```

View balances:

```bash
curl -s http://localhost:8000/api/v1/balances \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Place a Market order:

```bash
curl -s -X POST http://localhost:8000/api/v1/orders \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","side":"BUY","type":"MARKET","quote_order_qty":"25.00","client_order_id":"demo-market-001"}' | python -m json.tool
```

Place a Limit order:

```bash
curl -s -X POST http://localhost:8000/api/v1/orders \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","side":"BUY","type":"LIMIT","quantity":"0.001","price":"50000.00","time_in_force":"GTC","client_order_id":"demo-limit-001"}' | python -m json.tool
```

List persisted sandbox order history:

```bash
curl -s "http://localhost:8000/api/v1/orders?limit=10" \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Read one sandbox order detail:

```bash
export ORDER_ID="<order_id_from_history>"

curl -s http://localhost:8000/api/v1/orders/${ORDER_ID} \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Fetch Phase D Market selector data:

```bash
curl -s "http://localhost:8000/api/v1/market-data/binance/asset-summaries?symbols=BTCUSDT,ETHUSDT&limit=2" | python -m json.tool
```

Fetch read-only order book and recent trades:

```bash
curl -s "http://localhost:8000/api/v1/market-data/binance/order-book/BTCUSDT?limit=20" | python -m json.tool

curl -s "http://localhost:8000/api/v1/market-data/binance/trades/BTCUSDT?limit=20" | python -m json.tool
```

Funding remains unsupported for Binance Spot Testnet. The asset summary response must return `funding.supported=false`, `funding.state="unsupported"`, and null funding rate fields unless a later approved futures data source is implemented.

Manual timing check:

```bash
curl -w "elapsed=%{time_total}\n" -o /dev/null -s "http://localhost:8000/api/v1/candles?symbol=BTCUSDT&interval=1h&limit=20"
```

This timing is environment-dependent. Automated ASGI tests use mocked Binance calls for deterministic route-overhead assertions.

Bot-triggered sandbox order:

```bash
curl -s -X POST http://localhost:8000/api/v1/bots/simulations \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{
    "simulation_type":"trailing_stop",
    "symbol":"BTCUSDT",
    "config":{"entry_price":"50000.00","trailing_distance":"2000.00"},
    "execution_intent":{"enabled":true,"side":"SELL","type":"MARKET","quantity":"0.001"}
  }' | python -m json.tool
```

When WebSocket ticks or the manual local tick endpoint meet the trigger
condition, the simulation becomes `TRIGGERED` and the backend delegates one
Spot Testnet order to the sandbox service.

Bruno:

1. Open `bruno/TradingClaw API`.
2. Select the `local` environment.
3. Set `jwt` locally in Bruno.
4. Run the `Binance Sandbox` folder requests.

## Demo 10 - Phase E0 Dashboard Contracts

Phase E0 dashboard endpoints are authenticated backend/data contracts for the
future Dashboard real-data frontend phase. They do not implement the Dashboard
frontend redesign, ML gateway, provider backend, or live trading.

Prerequisites:

```bash
export JWT="<access_token>"
```

Portfolio summary and history:

```bash
curl -s http://localhost:8000/api/v1/dashboard/portfolio \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool

curl -s "http://localhost:8000/api/v1/dashboard/portfolio/history?limit=30" \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Expected: if `portfolio_snapshots.total_value_usd` rows exist for the current
user, the response returns current value and history points. If no writer has
produced rows, the response returns `state="unavailable"` and
`unavailable_reason="portfolio_snapshot_writer_missing"` instead of fabricated
portfolio values.

BTCUSDT market trend:

```bash
curl -s "http://localhost:8000/api/v1/dashboard/market-trend/BTCUSDT?interval=1h&limit=48" \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Expected: ticker and OHLCV fields come from existing Binance market contracts.
AI prediction, news, sentiment, and ML fields are explicit unavailable objects
until a later approved Phase F backend contract exists.

Bot status, alerts, sandbox activity, and component status:

```bash
curl -s http://localhost:8000/api/v1/dashboard/bot-status \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool

curl -s http://localhost:8000/api/v1/dashboard/alerts \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool

curl -s "http://localhost:8000/api/v1/dashboard/recent-activity?limit=10" \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool

curl -s http://localhost:8000/api/v1/dashboard/status \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Expected: bot status and alerts are in-memory simulation/system data, not
durable bot inventory or a persistent notification center. Recent activity is
current-user Binance Spot Testnet sandbox order history only. Component status
contains sanitized connected, degraded, or unavailable states.

### Demo 10B - Dashboard News With TinyFish Source

TinyFish is optional and server-side only. The key must be stored in `.env` or
the deployment secret manager, never in frontend `VITE_*` variables.

```env
TINYFISH_API_KEY=<your-tinyfish-api-key>
TINYFISH_NEWS_RECENCY_MINUTES=1440
TINYFISH_NEWS_RESULTS_PER_ASSET=5
TINYFISH_FETCH_TTL_SECONDS=3600
```

After starting the backend, call the dashboard news feed:

```bash
curl -s "http://localhost:8000/api/v1/dashboard/news?limit=10" \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Expected: when `news_articles` has rows, the response returns
`state="available"` and articles with source URLs, summaries, sentiment labels,
confidence, and `mentionedAssets` such as `BTCUSDT`. If the table is empty,
the service attempts on-demand ingestion. If FinBERT or required persistence is
not configured, the response may remain `state="empty"` or `state="unavailable"`
instead of fabricating news.

## Demo 11 - Phase F0 Backend-Mediated ML Gateway

Phase F0 ML endpoints are authenticated main-backend contracts. They do not
implement frontend ML UI, Dashboard ML widgets, Market ML signals, Reports
redesign, provider backend, database persistence, Supabase Auth changes, or
live trading. Browser clients must call these main-backend routes only.

Prerequisites:

```bash
export JWT="<access_token>"
```

ML gateway status:

```bash
curl -s http://localhost:8000/api/v1/ml/status \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Expected: returns `state`, `gateway_status`, and model availability for
Kronos, FinBERT, and Isolation Forest. If the server-side ML gateway config is
missing or the ML service is unavailable, the response returns explicit
unavailable or timeout state instead of fake ML output.

Kronos forecast:

```bash
curl -s -X POST http://localhost:8000/api/v1/ml/kronos/forecast \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{
    "symbol":"BTCUSDT",
    "interval":"1m",
    "horizon":2,
    "candles":[
      {
        "timestamp":"2026-06-07T10:00:00Z",
        "open":"49900",
        "high":"50100",
        "low":"49850",
        "close":"50000",
        "volume":"10"
      }
    ]
  }' | python -m json.tool
```

Expected: returns sanitized forecast points when the upstream model is
available. The response includes `advisory="not_trading_advice"` and does not
place or enable orders.

FinBERT sentiment:

```bash
curl -s -X POST http://localhost:8000/api/v1/ml/finbert/sentiment \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"text":"Bitcoin gains after a broad market update."}' | python -m json.tool
```

Expected: returns sanitized label, score, and probabilities. The response does
not echo the raw text.

Isolation Forest anomaly:

```bash
curl -s -X POST http://localhost:8000/api/v1/ml/isolation-forest/anomaly \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","interval":"1m","features":[0.05,1200000.0,0.85]}' | python -m json.tool
```

Expected: returns sanitized anomaly flag, anomaly score, threshold, and
severity when available, or an explicit unavailable state.

## Demo 12 - Phase F5 ML History Read Routes

Phase F5 ML history endpoints are authenticated main-backend read contracts
over the Phase F4 persistence tables. They do not write gateway responses,
implement frontend history UI, remove report mocks, store raw FinBERT text, or
enable live trading.

Prerequisites:

```bash
export JWT="<access_token>"
```

Model run history:

```bash
curl -s "http://localhost:8000/api/v1/ml/history/runs?limit=10" \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Kronos forecast history:

```bash
curl -s "http://localhost:8000/api/v1/ml/kronos/forecasts?symbol=BTCUSDT&timeframe=1h" \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

FinBERT sentiment history:

```bash
curl -s "http://localhost:8000/api/v1/ml/finbert/sentiment?symbol=BTCUSDT" \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Isolation Forest anomaly history:

```bash
curl -s "http://localhost:8000/api/v1/ml/isolation-forest/anomalies?symbol=BTCUSDT&timeframe=1h" \
  -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

Expected: responses return `available`, `empty`, or `unavailable` history
states. Public-market rows and current-user private rows are visible. Another
user's private ML history is not returned. Forecast rows include
`advisory="not_trading_advice"`, and FinBERT sentiment rows return hashes and
sanitized source metadata instead of raw text.

## Future Demos

### Demo 13 - Signal Generation Demo - Future

### Demo 14 - Smart Order Persistence Demo - Future

### Demo 15 - Live Order Execution Demo - Future

> Verify `LIVE_TRADING_ENABLED=false` before any future live-order demo.

### Demo 16 - Gemini Fallback Demo

Use Demo 9B to verify `/api/v1/tutor/feedback`. With no server-side Gemini key,
the endpoint returns deterministic fallback guidance. With `GEMINI_API_KEY` or
`GEMINI_API_KEYS` configured, it returns `generated_via="llm"` and a Gemini
model name. Users never provide LLM API keys in the browser.

### Demo 17 - Cost Governance Demo - Future
