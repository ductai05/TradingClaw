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

## 7. LLM Providers

Provider API keys are still optional. If a provider adapter is enabled, usage
metadata must be reported to the request-scoped collector and prompts must not
be stored.

| Variable | Default | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | — | Future Groq API key; unused by Phase 3A. |
| `OPENROUTER_API_KEY` | — | Future OpenRouter API key; unused by Phase 3A. |
| `GEMINI_API_KEY` | — | Future Google Gemini API key; unused by Phase 3A. |
| `OPENAI_API_KEY` | — | Future OpenAI API key; unused by Phase 3A. |

## 8. LLM Usage Logging

| Variable | Default | Purpose |
| --- | --- | --- |
| `LLM_USAGE_LOGGING_ENABLED` | `true` | Enables request-scoped token usage persistence. |
| `LLM_DEFAULT_INPUT_COST_PER_1M` | `0` | Default input-token cost when a model has no configured rate. |
| `LLM_DEFAULT_OUTPUT_COST_PER_1M` | `0` | Default output-token cost when a model has no configured rate. |
| `LLM_DEFAULT_PROVIDER` | `groq` | Optional primary provider name for adapter configuration. |
| `LLM_TOTAL_TIMEOUT_S` | `6.0` | Optional total wall-clock timeout for provider calls. |
| `LLM_MONTHLY_BUDGET_USD` | `200` | Optional monthly LLM budget threshold. |

## 9. AI Signals and News Pipeline

| Variable | Default | Purpose |
| --- | --- | --- |
| `KRONOS_MODEL_VARIANT` | `Kronos-Tokenizer-base` | Forecast model variant identifier for signal snapshots. |
| `KRONOS_RUNTIME` | `local` | Kronos runtime mode for Spec 014 real-provider validation. |
| `KRONOS_REPO_PATH` | — | Absolute path to the local Kronos repository or runtime package root. |
| `KRONOS_TOKENIZER_ID` | `NeoQuasar/Kronos-Tokenizer-base` | Hugging Face tokenizer identifier used by local Kronos inference. |
| `KRONOS_MODEL_ID` | `NeoQuasar/Kronos-small` | Hugging Face model identifier used for first local inference path. |
| `KRONOS_DEVICE` | `auto` | Device selector for local Kronos inference (`auto`, `cpu`, or CUDA device). |
| `KRONOS_MAX_CONTEXT` | `512` | Maximum Kronos lookback context for the selected tokenizer/model path. |
| `KRONOS_PRED_LEN` | `24` | Forecast horizon used by the local inference smoke path. |
| `KRONOS_SIGNAL_MIN_CONFIDENCE` | `0.55` | Minimum confidence before a forecast can become a signal. |
| `KRONOS_SIGNAL_THRESHOLD_PCT` | `0.01` | Minimum forecast move percentage before a BUY/SELL signal is emitted. |
| `MARKET_DATA_PROVIDER` | `binance_spot_public` | Read-only provider used for AI inference candles. |
| `BINANCE_MARKET_DATA_BASE_URL` | `https://api.binance.com` | Read-only Binance Spot market-data base URL for real OHLCV input; separate from Testnet order/sandbox config. |
| `NEWS_DAILY_CRON_HOUR` | `6` | Daily briefing crawl hour, server time. |
| `NEWS_DAILY_CRON_MINUTE` | `0` | Daily briefing crawl minute, server time. |
| `NEWS_SPIKE_SENTIMENT_DELTA` | `0.65` | Sentiment delta threshold for ad-hoc spike processing. |
| `NEWS_CRAWL_MAX_ITEMS_PER_SOURCE` | `50` | Per-source crawl cap for each pipeline run. |
| `VIETSTOCK_RSS_URL` | `https://en.vietstock.vn/rss` | Vietstock RSS source for finance news. |
| `REUTERS_PROVIDER` | `lseg` | Reuters provider adapter mode; requires licensed credentials. |
| `LSEG_API_KEY` | — | Server-only LSEG/Reuters API key if Reuters provider is enabled. |
| `LSEG_API_SECRET` | — | Server-only LSEG/Reuters API secret if Reuters provider is enabled. |
| `X_BEARER_TOKEN` | — | Server-only X API bearer token for recent-search ingestion. |
| `REDDIT_CLIENT_ID` | — | Server-only Reddit API client ID. |
| `REDDIT_CLIENT_SECRET` | — | Server-only Reddit API client secret. |
| `REDDIT_USER_AGENT` | `TradingClaw/014-ai-signals-news-filter` | Reddit API user-agent value. |

Real provider credentials and endpoint overrides for enabled market-data,
Kronos, LLM, Vietstock, Reuters, Twitter/X, and Reddit adapters must also be
configured through environment variables or deployment secrets. Do not hardcode
provider credentials, and do not expose them through frontend `VITE_*` values
unless the value is intentionally public and browser-safe.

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

# LLM Providers
GROQ_API_KEY=<your-groq-key>
OPENROUTER_API_KEY=<your-openrouter-key>
GEMINI_API_KEY=<your-gemini-key>
OPENAI_API_KEY=<your-openai-key>

# LLM Usage Logging
LLM_USAGE_LOGGING_ENABLED=true
LLM_DEFAULT_INPUT_COST_PER_1M=0
LLM_DEFAULT_OUTPUT_COST_PER_1M=0
LLM_DEFAULT_PROVIDER=groq
LLM_TOTAL_TIMEOUT_S=6.0
LLM_MONTHLY_BUDGET_USD=200

# AI Signals & News Pipeline
KRONOS_MODEL_VARIANT=Kronos-Tokenizer-base
KRONOS_RUNTIME=local
KRONOS_REPO_PATH=<absolute-path-to-Kronos-repo>
KRONOS_TOKENIZER_ID=NeoQuasar/Kronos-Tokenizer-base
KRONOS_MODEL_ID=NeoQuasar/Kronos-small
KRONOS_DEVICE=auto
KRONOS_MAX_CONTEXT=512
KRONOS_PRED_LEN=24
KRONOS_SIGNAL_MIN_CONFIDENCE=0.55
KRONOS_SIGNAL_THRESHOLD_PCT=0.01
MARKET_DATA_PROVIDER=binance_spot_public
BINANCE_MARKET_DATA_BASE_URL=https://api.binance.com
NEWS_DAILY_CRON_HOUR=6
NEWS_DAILY_CRON_MINUTE=0
NEWS_SPIKE_SENTIMENT_DELTA=0.65
NEWS_CRAWL_MAX_ITEMS_PER_SOURCE=50
VIETSTOCK_RSS_URL=https://en.vietstock.vn/rss
REUTERS_PROVIDER=lseg
LSEG_API_KEY=<server-only-lseg-key>
LSEG_API_SECRET=<server-only-lseg-secret>
X_BEARER_TOKEN=<server-only-x-bearer-token>
REDDIT_CLIENT_ID=<server-only-reddit-client-id>
REDDIT_CLIENT_SECRET=<server-only-reddit-client-secret>
REDDIT_USER_AGENT=TradingClaw/014-ai-signals-news-filter
```
