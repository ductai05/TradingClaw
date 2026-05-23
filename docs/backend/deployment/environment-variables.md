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
| `LIVE_TRADING_ENABLED` | **`false`** | ⚠️ Enables guarded live order execution when `true`. **Default is `false` — paper/testnet only.** See [Order Execution](../services/order-execution.md) for the full 7-condition guard chain. |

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
| `AGENT_INGEST_API_KEY` | — | Shared secret for LangGraph agent result ingestion (required outside development) |

## 5. Exchange Connectors

| Variable | Default | Purpose |
| --- | --- | --- |
| `BINANCE_BASE_URL` | `https://api.binance.com` | Binance API base URL |
| `VNDIRECT_BASE_URL` | `https://finfo-api.vndirect.com.vn` | VNDirect API base URL |
| `BINANCE_WS_URL` | `wss://stream.binance.com:9443` | Binance WebSocket base URL |

## 6. WebSocket Streaming

| Variable | Default | Purpose |
| --- | --- | --- |
| `WS_PING_INTERVAL` | `30` | Interval between keepalive pings in seconds |
| `WS_RECONNECT_DELAY` | `5` | Time to wait before reconnecting in seconds |
| `WS_POLLING_FALLBACK_TIMEOUT` | `30` | Timeout before falling back to HTTP polling in seconds |

## 7. LLM Providers

| Variable | Default | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | — | Groq API key (primary LLM provider) |
| `OPENROUTER_API_KEY` | — | OpenRouter API key (first fallback) |
| `GEMINI_API_KEY` | — | Google Gemini API key (second fallback) |
| `OPENAI_API_KEY` | — | OpenAI API key (third fallback) |

## 8. LLM Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `LLM_DEFAULT_PROVIDER` | `groq` | Primary LLM provider name |
| `LLM_TOTAL_TIMEOUT_S` | `6.0` | Total wall-clock timeout for the LLM chain |
| `LLM_MONTHLY_BUDGET_USD` | `200` | Monthly LLM budget threshold |
| `MONTHLY_LLM_BUDGET_USD` | `200` | Per-summary monthly budget for warnings/blocks |

## `.env.example` Template

```env
# Application
APP_NAME=TradingClaw
ENVIRONMENT=development
API_PREFIX=/api/v1
CORS_ORIGINS=http://localhost:5173

# Trading Safety
LIVE_TRADING_ENABLED=false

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
BINANCE_BASE_URL=https://api.binance.com
VNDIRECT_BASE_URL=https://finfo-api.vndirect.com.vn
BINANCE_WS_URL=wss://stream.binance.com:9443

# WebSocket Streaming
WS_PING_INTERVAL=30
WS_RECONNECT_DELAY=5
WS_POLLING_FALLBACK_TIMEOUT=30

# LLM Providers
GROQ_API_KEY=<your-groq-key>
OPENROUTER_API_KEY=<your-openrouter-key>
GEMINI_API_KEY=<your-gemini-key>
OPENAI_API_KEY=<your-openai-key>

# LLM Configuration
LLM_DEFAULT_PROVIDER=groq
LLM_TOTAL_TIMEOUT_S=6.0
LLM_MONTHLY_BUDGET_USD=200
```
