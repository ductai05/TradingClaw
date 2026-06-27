# Bruno API Collection Guide — TradingClaw

> **Collection**: `bruno/TradingClaw API/`
> **Environment**: `local` (only configured environment)
> **Purpose**: Manual API testing and demo execution for all backend endpoints

## 1. Prerequisites

- [Bruno](https://www.usebruno.com/) installed (desktop app or CLI)
- Backend running locally: `uvicorn src.apps.main:app --reload --port 8000`
- A Supabase JWT obtained through sign-up or sign-in (for authenticated endpoints)
- For Binance Sandbox requests: Binance Spot Testnet API credentials

## 2. Collection Structure

The collection mirrors the backend demo flow. Each folder maps to a demo section in [`docs/backend/testing/demo-guide.md`](../backend/testing/demo-guide.md).

| Folder | Requests | Auth | Demo Reference |
| --- | --- | --- | --- |
| `01_Health` | Health Check | Public | Demo 0 |
| `02_Auth` | Sign-up, sign-in flows | Supabase Auth API | Demo 1 (auth portion) |
| `03_Profiles` | Get Profile, Create Profile, Update Profile, Delete Profile | Supabase JWT | Demo 1 (profile portion) |
| `04_Credentials` | List, Read, Store, Rotate, Delete exchange credentials | Supabase JWT | Demo 2 |
| `05_Binance_Sandbox` | Get Candles, Get Balances, Post Market Order, Post Limit Order, Unsupported Symbol Rejected | Supabase JWT (balances/orders) / Public (candles) | Binance Sandbox Demo |
| `06_Agent_Results` | Ingest Result, Retrieve Results | Agent API Key / Supabase JWT | Demo 3 |
| `07_Simulations` | Create Simulation, Get Simulation, Process Tick, Stop Simulation | Supabase JWT | Demo 6, Demo 7 |
| `08_Monitor` | Get Status, Get Alerts | Supabase JWT | Demo 8 |
| `09_Tutor` | Explain Topic, Explain Alert | Supabase JWT | Demo 9 |

## 3. Environment Setup

The collection has one configured environment: **`local`**.

### 3.1 Public Variables

These are committed in `bruno/TradingClaw API/environments/local.bru` and do not contain secrets:

| Variable | Default | Purpose |
| --- | --- | --- |
| `base_url` | `http://localhost:8000` | Backend base URL |
| `api_prefix` | `/api/v1` | API route prefix |
| `symbol` | `BTCUSDT` | Default trading symbol |
| `unsupported_symbol` | `INVALID` | Symbol used for rejection tests |
| `interval` | `1h` | Default candle interval |
| `limit` | `20` | Default candle limit |
| `order_side` | `BUY` | Default order side |
| `order_quantity` | `0.001` | Default order quantity |
| `order_quote_quantity` | `25.00` | Default quote quantity for market orders |
| `order_price` | `73000.00` | Default limit order price |
| `client_order_id` | `demo-market-001` | Default client order ID |

### 3.2 Secret Variables

These must be set locally per user in the Bruno app. They are never committed to the repository.

| Variable | How to Obtain |
| --- | --- |
| `supabase_url` | Supabase project URL (from `.env` or Supabase dashboard) |
| `jwt` | Sign up or sign in via `02_Auth` requests, copy the `access_token` from the response |
| `supabase_anon_key` | Supabase project anon/public key |
| `user_email` | Email for sign-up/sign-in demo |
| `user_password` | Password for sign-up/sign-in demo |
| `agent_api_key` | Value of `AGENT_INGEST_API_KEY` from `.env` |
| `binance_testnet_api_key` | Binance Spot Testnet API key (from [testnet.binance.vision](https://testnet.binance.vision)) |
| `binance_testnet_secret_key` | Binance Spot Testnet secret key |

To set secret variables in Bruno:

1. Open the collection
2. Click the **Environments** button (top-right)
3. Select **local**
4. Fill in the secret variable values in the **Secret** tab
5. These values are stored locally in your Bruno config and not written to `local.bru`

## 4. Running Requests

### Sequential Demo Flow

For a complete end-to-end demo, run the folders in order:

1. **`01_Health`**: Verify the backend is running (no auth needed)
2. **`02_Auth`**: Sign up or sign in to obtain a JWT
3. **`03_Profiles`**: Create and manage a user profile
4. **`04_Credentials`**: Store and manage exchange credentials
5. **`05_Binance_Sandbox`**: Fetch candles, view balances, place sandbox orders
6. **`06_Agent_Results`**: Ingest and retrieve agent results
7. **`07_Simulations`**: Create a bot simulation, process ticks, trigger alerts
8. **`08_Monitor`**: Check simulation status and alerts
9. **`09_Tutor`**: Request rule-based explanations

### Single Request

To test a specific endpoint:

1. Open the folder containing the request
2. Ensure the required variables are set (JWT for authenticated endpoints)
3. Click **Send**
4. Verify the response status code and body

### Tips

- After running `02_Auth` sign-in, copy the `access_token` from the response and paste it into the `jwt` secret variable. All subsequent authenticated requests will use it.
- For `07_Simulations`, you need to copy the `simulation_id` from the Create Simulation response and use it in subsequent requests (Get Simulation, Process Tick, Stop Simulation). The requests reference this through a variable or you can paste it manually.
- For `09_Tutor` alert explanations, use an `alert_id` from the Process Tick response or the Monitor Alerts response.

## 5. Demo Flow Mapping

| Demo | Demo Guide Section | Bruno Folder | Key Assertions |
| --- | --- | --- | --- |
| Demo 0 | Health Check | `01_Health` | Status 200, `{"status":"healthy"}` |
| Demo 1 | Auth Flow and Profile CRUD | `02_Auth`, `03_Profiles` | 201 on create, 200 on read/update, 204 on delete |
| Demo 2 | Exchange Credential Onboarding | `04_Credentials` | No raw keys in response, 200 on store/rotate |
| Demo 3 | Agent Result Ingestion | `06_Agent_Results` | 201 on ingest, user-scoped retrieval |
| Demo 4 | Market Data REST API | N/A (use curl or Swagger) | See demo-guide.md |
| Demo 5 | WebSocket Tick Streaming | N/A (use wscat) | See demo-guide.md |
| Demo 6 | Trailing Stop Simulation | `07_Simulations` | TRIGGERED status, alert emitted |
| Demo 7 | OCO Simulation | `07_Simulations` | Take-profit or stop-loss triggered |
| Demo 8 | Monitor Status | `08_Monitor` | Simulation counts, component health |
| Demo 9 | Tutor Explanations | `09_Tutor` | Deterministic text, owner-scoped alert lookup |
| Sandbox | Binance Testnet | `05_Binance_Sandbox` | Candle data, virtual balances, order fills |

## 6. Secret Hygiene Rules

The following rules are enforced by `src/apps/tests/security/test_secret_hygiene.py` and apply to the Bruno collection:

- Bruno `.bru` request files must not contain real API keys, secret keys, JWTs, Fernet keys, or exchange credentials
- Only the `local.bru` environment file is committed; secret variable values are stored locally by Bruno
- The `vars:secret` block in `local.bru` lists variable names only, never values
- Review all `.bru` files before committing to ensure no secrets are embedded in headers, body, or scripts
