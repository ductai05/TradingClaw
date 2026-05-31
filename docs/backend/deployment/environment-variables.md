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
| `LIVE_TRADING_ENABLED` | **`false`** | Future guarded live-order flag. Phase 3A does not read this setting and does not execute paper, testnet, or live orders. |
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
| `VNDIRECT_BASE_URL` | `https://finfo-api.vndirect.com.vn` | VNDirect API base URL |
| `BINANCE_WS_URL` | `wss://stream.testnet.binance.vision:9443` | Binance Testnet WebSocket base URL |

## 6. WebSocket Streaming

| Variable | Default | Purpose |
| --- | --- | --- |
| `WS_PING_INTERVAL` | `30` | Interval between keepalive pings in seconds |
| `WS_RECONNECT_DELAY` | `5` | Time to wait before reconnecting in seconds |
| `WS_POLLING_FALLBACK_TIMEOUT` | `30` | Timeout before falling back to HTTP polling in seconds |

## 7. LLM Providers

> Future/planned scope only. Phase 3A does not require these variables and does not call Groq, OpenRouter, Gemini, OpenAI, LangChain, LangGraph, or any LLM provider.

| Variable | Default | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | — | Future Groq API key; unused by Phase 3A. |
| `OPENROUTER_API_KEY` | — | Future OpenRouter API key; unused by Phase 3A. |
| `GEMINI_API_KEY` | — | Future Google Gemini API key; unused by Phase 3A. |
| `OPENAI_API_KEY` | — | Future OpenAI API key; unused by Phase 3A. |

## 8. LLM Configuration

> Future/planned scope only. Phase 3A Tutor explanations are rule-based templates and do not use these settings.

| Variable | Default | Purpose |
| --- | --- | --- |
| `LLM_DEFAULT_PROVIDER` | `groq` | Future primary LLM provider name; unused by Phase 3A. |
| `LLM_TOTAL_TIMEOUT_S` | `6.0` | Future total wall-clock timeout for an LLM chain; unused by Phase 3A. |
| `LLM_MONTHLY_BUDGET_USD` | `200` | Future monthly LLM budget threshold; unused by Phase 3A. |
| `MONTHLY_LLM_BUDGET_USD` | `200` | Future per-summary monthly budget; unused by Phase 3A. |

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
VNDIRECT_BASE_URL=https://finfo-api.vndirect.com.vn
BINANCE_WS_URL=wss://stream.testnet.binance.vision:9443

# WebSocket Streaming
WS_PING_INTERVAL=30
WS_RECONNECT_DELAY=5
WS_POLLING_FALLBACK_TIMEOUT=30

# Future LLM Providers (not required by Phase 3A)
GROQ_API_KEY=<your-groq-key>
OPENROUTER_API_KEY=<your-openrouter-key>
GEMINI_API_KEY=<your-gemini-key>
OPENAI_API_KEY=<your-openai-key>

# Future LLM Configuration (not required by Phase 3A)
LLM_DEFAULT_PROVIDER=groq
LLM_TOTAL_TIMEOUT_S=6.0
LLM_MONTHLY_BUDGET_USD=200
```
