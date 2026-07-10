# Implementation Plan: Market Data Connectors & WebSocket Tick Streaming

**Branch**: `004-market-data-websocket` | **Date**: 2026-05-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/004-market-data-websocket/spec.md`

## Summary

Implement exchange connector adapters (Binance, VNDirect) behind an `IExchangeClient` protocol, expose three public REST endpoints for market data, build an in-memory WebSocket manager that streams normalized ticks from Binance to frontend clients, and add polling fallback for resilience. All code under `src/apps/`. No database changes. No new pip dependencies.

## Technical Context

**Language/Version**: Python 3.12

**Primary Dependencies**: FastAPI, httpx, uvicorn[standard] (websockets bundled), Pydantic v2

**Storage**: N/A — no database persistence in Phase 2

**Testing**: pytest + pytest-asyncio + httpx ASGI transport

**Target Platform**: Linux/Windows server

**Project Type**: Web service (FastAPI)

**Performance Goals**: REST <1s p95, WebSocket tick delivery <500ms, 100 concurrent WS clients/symbol

**Constraints**: No real exchange calls in tests, no hardcoded secrets, no credential decryption, LIVE_TRADING_ENABLED=false

## Constitution Check

*GATE: Pass — no violations.*

| Gate | Status | Notes |
| --- | --- | --- |
| Code under `src/apps/` | ✅ Pass | All new code in `src/apps/external/`, `src/apps/services/`, `src/apps/api/routes/` |
| Docs under `docs/backend/` | ✅ Pass | Updates to endpoints.md, connectors.md, websocket.md, env-vars.md, demo-guide.md |
| Unit tests required | ✅ Pass | 5 new test files, all mocked |
| Demo required | ✅ Pass | Demo 4 (REST) and Demo 5 (WebSocket) |
| No hardcoded secrets | ✅ Pass | All URLs from env vars |
| No live trading | ✅ Pass | No order execution in scope |
| No backend/app structure | ✅ Pass | Using src/apps/ exclusively |

## Project Structure

### Documentation (this feature)

```text
specs/004-market-data-websocket/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0 research
├── data-model.md        # Entity definitions
├── quickstart.md        # Try-it commands
├── contracts/
│   └── api-contracts.md # REST + WebSocket contracts
└── tasks.md             # Phase 2 output (created by /speckit-tasks)
```

### Source Code

```text
src/apps/
├── core/
│   └── config.py                       # [MODIFY] Add exchange + WS env vars
├── schemas/
│   └── market_data.py                  # [NEW] Asset, Ticker, OHLCV models
├── external/                           # [NEW] Exchange connector layer
│   ├── __init__.py                     # [NEW]
│   ├── errors.py                       # [NEW] ProviderNotFound, NotSupported, etc.
│   ├── interface.py                    # [NEW] IExchangeClient protocol
│   ├── registry.py                     # [NEW] ConnectorRegistry
│   ├── binance_client.py              # [NEW] Binance REST connector
│   ├── binance_ws.py                  # [NEW] Binance WS upstream client
│   └── vndirect_client.py            # [NEW] VNDirect REST connector
├── services/
│   ├── market_data_service.py         # [NEW] Dispatch + error translation
│   └── websocket_manager.py          # [NEW] In-memory connection pool
├── api/routes/
│   ├── market_data.py                 # [NEW] 3 REST endpoints
│   └── ws_market.py                   # [NEW] WS /ws/market/{symbol}
├── main.py                            # [MODIFY] Register new routers + WS manager
└── tests/
    ├── conftest.py                    # [MODIFY] Add fake exchange client fixtures
    ├── test_binance_client.py         # [NEW]
    ├── test_vndirect_client.py        # [NEW]
    ├── test_market_data_service.py    # [NEW]
    ├── test_market_data_routes.py     # [NEW]
    └── test_websocket_manager.py      # [NEW]
```

**Structure Decision**: Extends the existing `src/apps/` layout with a new `external/` package for exchange connectors (adapter pattern) and new route/service modules. Phase 1 code is untouched except for adding routers to `main.py`, adding fixtures to `conftest.py`, and extending `config.py`.

---

## Detailed File Plan

### Layer 1: Configuration

#### [MODIFY] `src/apps/core/config.py`

Add these fields to the `Settings` class:

```python
# ── Exchange Connectors ──────────────────────────────────────
BINANCE_BASE_URL: str = "https://api.binance.com"
VNDIRECT_BASE_URL: str = "https://finfo-api.vndirect.com.vn"
BINANCE_WS_URL: str = "wss://stream.binance.com:9443"

# ── WebSocket Manager ───────────────────────────────────────
WS_PING_INTERVAL: int = 30      # seconds
WS_RECONNECT_DELAY: int = 5     # seconds
WS_POLLING_FALLBACK_TIMEOUT: int = 30  # seconds
```

No Phase 1 fields are modified. Only additions.

---

### Layer 2: Schemas

#### [NEW] `src/apps/schemas/market_data.py`

Three Pydantic `BaseModel` classes:

| Model | Fields | Notes |
| --- | --- | --- |
| `Asset` | `symbol`, `base_asset`, `quote_asset`, `provider` | All strings |
| `Ticker` | `symbol`, `provider`, `price`, `volume_24h`, `change_24h_pct`, `high_24h`, `low_24h`, `timestamp` | Price fields as strings for decimal safety |
| `OHLCV` | `symbol`, `provider`, `timestamp`, `open`, `high`, `low`, `close`, `volume` | Price fields as strings |

---

### Layer 3: External Connectors

#### [NEW] `src/apps/external/__init__.py`

Empty init.

#### [NEW] `src/apps/external/errors.py`

Four exception classes: `ProviderNotFound`, `SymbolNotFound`, `NotSupported`, `ProviderUnavailable`.

#### [NEW] `src/apps/external/interface.py`

```python
class IExchangeClient(Protocol):
    async def get_assets(self) -> list[Asset]: ...
    async def get_ticker(self, symbol: str) -> Ticker: ...
    async def get_ohlcv(self, symbol: str, interval: str = "1h", limit: int = 24) -> list[OHLCV]: ...
```

#### [NEW] `src/apps/external/registry.py`

```python
class ConnectorRegistry:
    def __init__(self) -> None:
        self._clients: dict[str, IExchangeClient] = {}

    def register(self, provider: str, client: IExchangeClient) -> None: ...
    def get(self, provider: str) -> IExchangeClient: ...  # raises ProviderNotFound
    def providers(self) -> list[str]: ...
```

#### [NEW] `src/apps/external/binance_client.py`

- Constructor receives `httpx.AsyncClient` and `base_url: str`.
- `get_assets()` → `GET /api/v3/exchangeInfo` → normalize to `list[Asset]`.
- `get_ticker(symbol)` → `GET /api/v3/ticker/24hr?symbol={symbol}` → normalize to `Ticker`. Raises `SymbolNotFound` on 400 response.
- `get_ohlcv(symbol, interval, limit)` → `GET /api/v3/klines?symbol={symbol}&interval={interval}&limit={limit}` → normalize to `list[OHLCV]`.
- Retry wrapper: 3 retries, exponential backoff, raises `ProviderUnavailable` on exhaustion.

#### [NEW] `src/apps/external/binance_ws.py`

- Async function or class that connects to `{settings.BINANCE_WS_URL}/ws/{symbol_lower}@ticker` — the stream URL is composed from the `BINANCE_WS_URL` environment variable, never hardcoded.
- Yields normalized `Ticker` objects from the stream.
- Handles reconnection internally.
- Used by `WebSocketManager._start_upstream()`.
- Implementation note: verify in tests that the URL is constructed from `Settings.BINANCE_WS_URL`, not hardcoded.

#### [NEW] `src/apps/external/vndirect_client.py`

- Constructor receives `httpx.AsyncClient` and `base_url: str`.
- `get_assets()` → `GET /v4/stock_prices?sort=code:asc&size=9999&page=1` → normalize to `list[Asset]`.
- `get_ticker(symbol)` → `GET /v4/stock_prices?sort=date:desc&size=1&q=code:{symbol}` → normalize to `Ticker`. Raises `SymbolNotFound` if `data` is empty.
- `get_ohlcv(...)` → raises `NotSupported`.
- Retry wrapper: same as Binance.

---

### Layer 4: Services

#### [NEW] `src/apps/services/market_data_service.py`

```python
class MarketDataService:
    def __init__(self, registry: ConnectorRegistry) -> None: ...

    async def get_assets(self, provider: str) -> list[Asset]: ...
    async def get_ticker(self, provider: str, symbol: str) -> Ticker: ...
    async def get_ohlcv(self, provider: str, symbol: str, interval: str, limit: int) -> list[OHLCV]: ...
```

Dispatches to `registry.get(provider)`. The service does NOT catch connector exceptions — `ProviderNotFound`, `SymbolNotFound`, `NotSupported`, and `ProviderUnavailable` propagate to route handlers, which translate them into HTTP status codes (404, 501, 503).

#### [NEW] `src/apps/services/websocket_manager.py`

```python
class WebSocketManager:
    def __init__(self, settings: Settings) -> None: ...

    async def subscribe(self, symbol: str, websocket: WebSocket) -> None: ...
    async def unsubscribe(self, symbol: str, websocket: WebSocket) -> None: ...
    async def broadcast(self, symbol: str, data: dict) -> None: ...
    async def _start_upstream(self, symbol: str) -> None: ...
    async def _stop_upstream(self, symbol: str) -> None: ...
    async def _polling_fallback(self, symbol: str) -> None: ...
```

Stored on `app.state.ws_manager` during startup.

---

### Layer 5: Routes

#### [NEW] `src/apps/api/routes/market_data.py`

Three endpoints on `APIRouter(prefix="/market-data", tags=["Market Data"])`:

| Route | Handler | Returns |
| --- | --- | --- |
| `GET /{provider}/assets` | `get_assets()` | `list[Asset]` |
| `GET /{provider}/ticker/{symbol}` | `get_ticker()` | `Ticker` |
| `GET /{provider}/ohlcv/{symbol}` | `get_ohlcv()` | `list[OHLCV]` |

Each handler gets `MarketDataService` via `Depends()`, catches connector exceptions, returns appropriate HTTP status.

#### [NEW] `src/apps/api/routes/ws_market.py`

```python
@router.websocket("/ws/market/{symbol}")
async def market_websocket(websocket: WebSocket, symbol: str):
    manager: WebSocketManager = websocket.app.state.ws_manager
    await websocket.accept()
    await manager.subscribe(symbol, websocket)
    try:
        while True:
            await websocket.receive_text()  # keep connection alive
    except WebSocketDisconnect:
        await manager.unsubscribe(symbol, websocket)
```

---

### Layer 6: Application Entry Point

#### [MODIFY] `src/apps/main.py`

Changes:
1. Import new routers: `market_data_router`, `ws_market_router`.
2. Import `WebSocketManager`, `ConnectorRegistry`, `BinanceClient`, `VNDirectClient`.
3. In `create_app()`:
   - Create `httpx.AsyncClient` (shared).
   - Build `ConnectorRegistry`, register Binance + VNDirect.
   - Build `WebSocketManager(settings)`.
   - Store on `app.state.ws_manager` and `app.state.registry`.
   - Register new routers.
   - Add shutdown handler to close httpx client.

---

### Layer 7: Tests

#### [MODIFY] `src/apps/tests/conftest.py`

Add:
- `FakeExchangeClient` class implementing `IExchangeClient` with canned data.
- `fake_registry` fixture returning a `ConnectorRegistry` with the fake client.
- Helper to build `MarketDataService` with fake registry.

#### [NEW] `src/apps/tests/test_binance_client.py`

| Test | What | Mock |
| --- | --- | --- |
| `test_get_assets` | Parse exchangeInfo response | `httpx.MockTransport` |
| `test_get_ticker` | Parse 24hr ticker | `httpx.MockTransport` |
| `test_get_ticker_unknown_symbol` | Binance 400 → `SymbolNotFound` | `httpx.MockTransport` |
| `test_get_ohlcv` | Parse klines response | `httpx.MockTransport` |
| `test_retry_on_server_error` | 500 → retry → success | `httpx.MockTransport` |
| `test_provider_unavailable_after_retries` | 500 × 4 → `ProviderUnavailable` | `httpx.MockTransport` |

#### [NEW] `src/apps/tests/test_vndirect_client.py`

| Test | What | Mock |
| --- | --- | --- |
| `test_get_assets` | Parse stock_prices response | `httpx.MockTransport` |
| `test_get_ticker` | Parse single stock price | `httpx.MockTransport` |
| `test_get_ticker_unknown_symbol` | Empty data → `SymbolNotFound` | `httpx.MockTransport` |
| `test_get_ohlcv_not_supported` | Raises `NotSupported` | No HTTP call |

#### [NEW] `src/apps/tests/test_market_data_service.py`

| Test | What | Mock |
| --- | --- | --- |
| `test_dispatch_to_binance` | Correct connector called | `FakeExchangeClient` |
| `test_dispatch_to_vndirect` | Correct connector called | `FakeExchangeClient` |
| `test_unknown_provider` | Raises `ProviderNotFound` | Empty registry |
| `test_not_supported_translation` | `NotSupported` bubbles up | Fake raising `NotSupported` |
| `test_provider_unavailable` | `ProviderUnavailable` bubbles up | Fake raising error |

#### [NEW] `src/apps/tests/test_market_data_routes.py`

| Test | What | Mock |
| --- | --- | --- |
| `test_get_assets_200` | Happy path | Service override |
| `test_get_ticker_200` | Happy path | Service override |
| `test_get_ohlcv_200` | Happy path | Service override |
| `test_unknown_provider_404` | Error translation | Service override |
| `test_not_supported_501` | Error translation | Service override |
| `test_symbol_not_found_404` | Error translation | Service override |
| `test_provider_unavailable_503` | Error translation | Service override |

#### [NEW] `src/apps/tests/test_websocket_manager.py`

| Test | What | Mock |
| --- | --- | --- |
| `test_subscribe_and_broadcast` | Client receives tick | In-memory, no upstream |
| `test_multiple_subscribers` | All clients get same tick | In-memory |
| `test_unsubscribe_cleanup` | Connection removed | In-memory |
| `test_last_unsubscribe_closes_upstream_connection` | Upstream WS close() called | Fake upstream |
| `test_reconnect_on_disconnect` | Reconnect fires within delay | Mocked upstream |
| `test_polling_fallback` | Polling starts after timeout | Mocked upstream |
| `test_recovery_from_polling_to_websocket` | Resumes WS, stops polling (FR-017) | Mocked upstream |
| `test_ping_keepalive` | Ping sent every interval (FR-012) | In-memory |
| `test_invalid_symbol_error_frame` | Error frame sent, connection closed (FR-018) | In-memory |

---

### Layer 8: Documentation Updates

#### [MODIFY] `docs/backend/api/endpoints.md`

Mark 4 endpoints as ✅ Phase 2:
- `GET /api/v1/market-data/{provider}/assets`
- `GET /api/v1/market-data/{provider}/ticker/{symbol}`
- `GET /api/v1/market-data/{provider}/ohlcv/{symbol}`
- `WS /ws/market/{symbol}`

#### [MODIFY] `docs/backend/services/connectors.md`

Update test references and implementation paths to match actual files.

#### [MODIFY] `docs/backend/api/websocket.md`

Update with actual implementation details.

#### [MODIFY] `docs/backend/deployment/environment-variables.md`

Add `BINANCE_WS_URL`, `WS_PING_INTERVAL`, `WS_RECONNECT_DELAY`, `WS_POLLING_FALLBACK_TIMEOUT`.

#### [MODIFY] `docs/backend/testing/testing-strategy.md`

Add Phase 2 test files to test organization.

#### [MODIFY] `docs/backend/testing/demo-guide.md`

Add Demo 4 (Market Data REST) and Demo 5 (WebSocket Streaming).

#### [MODIFY] `docs/backend/getting-started.md`

Add "WebSocket Testing (Optional)" section noting `npm install -g wscat` for WebSocket demo. Note that no new Python dependencies are needed for Phase 2.

#### [MODIFY] `requirements.txt`

Update comment from "Phase 1" to "Phase 1+2". No new deps.

#### [MODIFY] `.env.example`

Add new env vars with defaults.

---

## Validation Commands

```bash
# 1. Run ALL tests (Phase 1 + 2) — must all pass
python -m pytest src/apps/tests/ -v --tb=short

# 2. Coverage check — ≥80% on new code
python -m pytest src/apps/tests/ -v --cov=src/apps/external --cov=src/apps/services/market_data_service --cov=src/apps/services/websocket_manager --cov=src/apps/api/routes/market_data --cov=src/apps/api/routes/ws_market --cov-report=term-missing

# 3. Phase 1 regression — all 35 Phase 1 tests must still pass
python -m pytest src/apps/tests/test_health.py src/apps/tests/test_auth.py src/apps/tests/test_profiles.py src/apps/tests/test_agent_results.py src/apps/tests/test_credentials.py -v

# 4. Hardcoded secrets audit
grep -rn "api.binance.com\|stream.binance.com\|finfo-api.vndirect" src/apps/ --include="*.py" | grep -v "config.py\|test_\|conftest"

# 5. LIVE_TRADING_ENABLED still false
grep "LIVE_TRADING_ENABLED" src/apps/core/config.py

# 6. Start server and test REST endpoints
uvicorn src.apps.main:app --reload
curl http://localhost:8000/health
curl http://localhost:8000/api/v1/market-data/binance/ticker/BTCUSDT
```

## Complexity Tracking

No violations. The plan uses existing patterns (service → repository/connector DI, route → service dependency injection) established in Phase 1.
