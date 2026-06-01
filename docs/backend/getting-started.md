# Getting Started — TradingClaw Backend

## Prerequisites

- **Python** 3.12+
- **Supabase CLI** (for local development with Supabase)
- **PostgreSQL** 15+ (managed by Supabase, or local for testing)
- **Git**
- **Node.js & npm** (optional, for installing `wscat` to test WebSockets)

## Clone and Install

```bash
git clone https://github.com/your-org/TradingClaw.git
cd TradingClaw
python -m venv .venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
```

## Environment Variables

Copy the environment template and fill in your values:

```bash
cp .env.example .env
```

See [`deployment/environment-variables.md`](deployment/environment-variables.md) for the full variable reference.

**Critical**: `LIVE_TRADING_ENABLED` defaults to `false`. Do not set it to `true` unless you understand the full guard chain documented in [`services/order-execution.md`](services/order-execution.md).

For Binance sandbox development, keep:

```env
LIVE_TRADING_ENABLED=false
BINANCE_USE_TESTNET=true
BINANCE_TESTNET_BASE_URL=https://testnet.binance.vision
```

Store Binance Spot Testnet credentials as `binance_testnet`, not `binance`.

## Running the Backend Locally

```bash
uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`. Swagger docs at `http://localhost:8000/docs`.

For the full-stack integration branch, start the backend before the frontend.
The local frontend runs at `http://localhost:5173` and is allowed by the default
`CORS_ORIGINS=http://localhost:5173` setting. Frontend normal runtime should use:

```env
VITE_ENABLE_MOCKS=false
VITE_API_URL=http://localhost:8000/api/v1
VITE_WS_URL=ws://localhost:8000/ws/market
```

The integration work is prepared on `009-fullstack-api-integration`; `develop`
is the final unified merge target after verification.

Sandbox checks:

- `GET /api/v1/candles?symbol=BTCUSDT&interval=1h&limit=20`
- `GET /api/v1/balances` with a Supabase JWT
- `POST /api/v1/orders` with a Market or Limit sandbox body
- Create a bot simulation with `execution_intent.enabled=true`, then publish
  matching WebSocket ticks or use the manual tick endpoint in local tests.

## Running Tests

```bash
python -m pytest src/apps/tests/ -v
```

Safety scans:

```bash
python -m pytest src/apps/tests/security/test_secret_hygiene.py -v
```

## WebSocket Testing

To manually test the WebSocket streaming API, you can install and use `wscat`:

```bash
npm install -g wscat
wscat -c ws://localhost:8000/ws/market/BTCUSDT
```

## Connecting to Supabase

### Local (Supabase CLI)

```bash
supabase start
# Apply existing migrations, including the provider purge and llm_token_logs table.
supabase db push
```

### Cloud

Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in your `.env` to point to your Supabase project.

## Next Steps

- Read the [Architecture Overview](architecture/overview.md) to understand the system layers
- Read the [API Endpoints](api/endpoints.md) for the full HTTP route reference
- Read the [Database Design](architecture/database-design.md) for table schemas and RLS policies
