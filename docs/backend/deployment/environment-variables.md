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

## 9. ML Gateway

These variables are read by the main backend only. They must not be added as
`VITE_*` variables and must not be exposed to browser responses, screenshots,
logs, or frontend tests.

| Variable | Default | Purpose |
| --- | --- | --- |
| `ML_SERVICE_BASE_URL` | empty | External ML service origin used by the main-backend gateway. Empty config returns unavailable ML states. |
| `ML_SERVICE_API_KEY` | empty | Server-side service credential for backend-to-ML requests. Never expose to frontend. |
| `ML_SERVICE_TIMEOUT_SECONDS` | `10.0` | Timeout for backend-to-ML status, Kronos, FinBERT, and Isolation Forest calls. |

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

# ML Gateway (server-side only)
ML_SERVICE_BASE_URL=<server-side-ml-service-origin>
ML_SERVICE_API_KEY=<server-side-ml-service-key>
ML_SERVICE_TIMEOUT_SECONDS=10.0
```
