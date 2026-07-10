# Environment Variables — TradingClaw Backend

> **Consolidated** from `docs/api/backend-endpoints.md` and `docs/api/llm-providers.md` on 2026-05-23.

> **⚠️ Never commit actual values.** All variables below use `=<description>` format. Store real values in `.env` (gitignored) or your deployment platform's secrets manager.

## 1. Application Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_NAME` | `TradingClaw` | FastAPI app title |
| `ENVIRONMENT` | `development` | `development`, `test`, or `production` |
| `API_PREFIX` | `/api/v1` | API router prefix |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated frontend origins |

## 2. Trading Safety

| Variable | Default | Purpose |
| --- | --- | --- |
| `LIVE_TRADING_ENABLED` | **`false`** | Guarded live-order flag. Sandbox execution never treats this as live-trading permission. |
| `BINANCE_USE_TESTNET` | **`true`** | Binance sandbox guard flag. This feature remains Testnet-only even if live trading is enabled elsewhere. |

## 3. Supabase

| Variable | Default | Purpose |
| --- | --- | --- |
| `SUPABASE_URL` | — | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | — | Server-only key for backend persistence. **Never expose to frontend.** |
| `SUPABASE_JWT_AUDIENCE` | `authenticated` | Expected JWT audience claim |
| `SUPABASE_JWT_SECRET` | — | Optional legacy HS256 JWT secret fallback |
| `SUPABASE_JWT_ISSUER` | `{SUPABASE_URL}/auth/v1` | Optional issuer override |

## 4. Security

| Variable | Default | Purpose |
| --- | --- | --- |
| `CREDENTIAL_ENCRYPTION_KEY` | — | Fernet key (AES-256-GCM) for exchange credential encryption |
| `AGENT_INGEST_API_KEY` | — | Shared secret for legacy/planned agent result ingestion. Not required by Phase 3A Monitor/Tutor APIs. |

## 5. Exchange Connectors

| Variable | Default | Purpose |
| --- | --- | --- |
| `BINANCE_BASE_URL` | `https://testnet.binance.vision` | Legacy Binance REST base URL, kept Testnet-safe for this feature |
| `BINANCE_TESTNET_BASE_URL` | `https://testnet.binance.vision` | Exact Binance Spot Testnet HTTP origin |
| `BINANCE_WS_URL` | `wss://stream.testnet.binance.vision:9443` | Binance Testnet WebSocket base URL |

## 6. WebSocket Streaming

| Variable | Default | Purpose |
| --- | --- | --- |
| `WS_PING_INTERVAL` | `30` | Interval between keepalive pings in seconds |
| `WS_RECONNECT_DELAY` | `5` | Time to wait before reconnecting in seconds |
| `WS_POLLING_FALLBACK_TIMEOUT` | `30` | Timeout before falling back to HTTP polling in seconds |

## 7. Gemini LLM

Gemini is the only active backend LLM provider. Keys are server-side deployment
secrets and must not be exposed through `VITE_*` variables, browser storage,
responses, screenshots, logs, or frontend tests.

| Variable | Default | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | empty | Server-side Gemini API key (or list of keys) used by tutor feedback, news summarization, and optional composite signal narration. Co-exists and merges with `GEMINI_API_KEYS`. |
| `GEMINI_API_KEYS` | empty | Optional comma-separated server-side Gemini keys. All unique keys configured across both variables are merged and rotated in a Round Robin fashion. |
| `GEMINI_LLM_MODEL` | `gemini-2.5-flash` | Gemini model id for backend LLM calls. |
| `GEMINI_LLM_TIMEOUT_SECONDS` | `12.0` | Timeout for backend-to-Gemini requests. |

## 8. LLM Usage Logging

| Variable | Default | Purpose |
| --- | --- | --- |
| `LLM_USAGE_LOGGING_ENABLED` | `true` | Enables request-scoped token usage persistence. |
| `LLM_DEFAULT_INPUT_COST_PER_1M` | `0` | Default input-token cost when a model has no configured rate. |
| `LLM_DEFAULT_OUTPUT_COST_PER_1M` | `0` | Default output-token cost when a model has no configured rate. |

## 9. ML Gateway

These variables are read by the main backend only. They must not be added as
`VITE_*` variables and must not be exposed to browser responses, screenshots,
logs, or frontend tests.

| Variable | Default | Purpose |
| --- | --- | --- |
| `ML_SERVICE_BASE_URL` | empty | External ML service origin used by the main-backend gateway. Empty config returns unavailable ML states. |
| `ML_SERVICE_API_KEY` | empty | Server-side service credential for backend-to-ML requests. Never expose to frontend. |
| `ML_SERVICE_TIMEOUT_SECONDS` | `10.0` | Timeout for backend-to-ML status, Kronos, FinBERT, and Isolation Forest calls. |

## 10. News Sources

News source keys are server-side only. They must not be exposed as `VITE_*`
variables. TinyFish Search discovers recent news URLs for supported assets, and
TinyFish Fetch extracts clean article text transiently for FinBERT/Gemini
processing. The backend stores bounded article excerpts, summaries, source
URLs, sentiment, and symbols rather than full fetched article bodies.

| Variable | Default | Purpose |
| --- | --- | --- |
| `GNEWS_API_KEY` | empty | Optional GNews API key for general financial news. |
| `CRYPTOPANIC_API_KEY` | empty | Optional CryptoPanic API key for crypto news. |
| `ALPHA_VANTAGE_API_KEY` | empty | Optional Alpha Vantage key for news sentiment feed data. |
| `TINYFISH_API_KEY` | empty | Optional server-side TinyFish key for Search and Fetch news ingestion. |
| `TINYFISH_SEARCH_URL` | `https://api.search.tinyfish.ai` | TinyFish Search endpoint. |
| `TINYFISH_FETCH_URL` | `https://api.fetch.tinyfish.ai` | TinyFish Fetch endpoint. |
| `TINYFISH_NEWS_LANGUAGE` | `en` | Search result language. |
| `TINYFISH_NEWS_LOCATION` | `US` | Search result region. |
| `TINYFISH_NEWS_RECENCY_MINUTES` | `1440` | Search freshness window; set to `0` to omit recency filtering. |
| `TINYFISH_NEWS_RESULTS_PER_ASSET` | `5` | Maximum TinyFish Search results consumed per supported asset per polling cycle. |
| `TINYFISH_FETCH_TTL_SECONDS` | `3600` | TinyFish Fetch cache freshness tolerance in seconds. |
| `TINYFISH_FETCH_TIMEOUT_MS` | `45000` | TinyFish per-URL fetch timeout. |
| `NEWS_POLLING_INTERVAL_SECONDS` | `300` | Background news ingestion interval. |
| `NEWS_MAX_ARTICLES` | `1000` | Retention cap for persisted `news_articles` rows. |

## `.env.example` Template

```env
# Application
APP_NAME=TradingClaw
ENVIRONMENT=development
API_PREFIX=/api/v1
CORS_ORIGINS=http://localhost:5173

# Trading Safety
LIVE_TRADING_ENABLED=false
BINANCE_USE_TESTNET=true

# Supabase
SUPABASE_URL=<your-supabase-url>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
SUPABASE_JWT_AUDIENCE=authenticated
SUPABASE_JWT_SECRET=<optional-hs256-secret>
SUPABASE_JWT_ISSUER=<optional-issuer-override>

# Security
CREDENTIAL_ENCRYPTION_KEY=<fernet-key>
AGENT_INGEST_API_KEY=<agent-api-key>

# Exchange Connectors
BINANCE_BASE_URL=https://testnet.binance.vision
BINANCE_TESTNET_BASE_URL=https://testnet.binance.vision
BINANCE_WS_URL=wss://stream.testnet.binance.vision:9443

# WebSocket Streaming
WS_PING_INTERVAL=30
WS_RECONNECT_DELAY=5
WS_POLLING_FALLBACK_TIMEOUT=30

# Gemini LLM (server-side only)
GEMINI_API_KEY=<your-gemini-key>
GEMINI_API_KEYS=<optional-comma-separated-gemini-keys>
GEMINI_LLM_MODEL=gemini-2.5-flash
GEMINI_LLM_TIMEOUT_SECONDS=12.0

# LLM Usage Logging
LLM_USAGE_LOGGING_ENABLED=true
LLM_DEFAULT_INPUT_COST_PER_1M=0
LLM_DEFAULT_OUTPUT_COST_PER_1M=0

# ML Gateway (server-side only)
ML_SERVICE_BASE_URL=<server-side-ml-service-origin>
ML_SERVICE_API_KEY=<server-side-ml-service-key>
ML_SERVICE_TIMEOUT_SECONDS=10.0

# News Sources (server-side only)
GNEWS_API_KEY=<your-gnews-key>
CRYPTOPANIC_API_KEY=<your-cryptopanic-key>
ALPHA_VANTAGE_API_KEY=<your-alpha-vantage-key>
TINYFISH_API_KEY=<your-tinyfish-api-key>
TINYFISH_SEARCH_URL=https://api.search.tinyfish.ai
TINYFISH_FETCH_URL=https://api.fetch.tinyfish.ai
TINYFISH_NEWS_LANGUAGE=en
TINYFISH_NEWS_LOCATION=US
TINYFISH_NEWS_RECENCY_MINUTES=1440
TINYFISH_NEWS_RESULTS_PER_ASSET=5
TINYFISH_FETCH_TTL_SECONDS=3600
TINYFISH_FETCH_TIMEOUT_MS=45000
NEWS_POLLING_INTERVAL_SECONDS=300
NEWS_MAX_ARTICLES=1000
```
