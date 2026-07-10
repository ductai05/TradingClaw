# Feature Specification: Market Data Connectors & WebSocket Tick Streaming

**Feature Branch**: `004-market-data-websocket`

**Created**: 2026-05-23

**Status**: Draft

**Input**: User description: "Phase 2: Set up Binance API and VNDirect API connectors for basic market/account data fetching, and implement FastAPI in-memory WebSocket manager to stream real-time tick data from Binance WebSocket to clients."

## User Scenarios & Testing

### User Story 1 - Public Market Data Retrieval (Priority: P1)

A visitor or authenticated user wants to fetch current market data (asset lists, ticker prices, OHLCV candles) from Binance or VNDirect through the TradingClaw backend. The backend normalizes responses from different exchanges into a consistent format so the frontend never needs exchange-specific logic.

**Why this priority**: Market data is the foundational data source for all downstream features — charting, AI analysis, signal generation, and order evaluation. Nothing works without it.

**Independent Test**: Can be tested by calling the three market-data REST endpoints with a known symbol and verifying the response contains the correct normalized fields. No user authentication is required.

**Acceptance Scenarios**:

1. **Given** the backend is running and connected to Binance, **When** a client calls `GET /api/v1/market-data/binance/assets`, **Then** the response contains a list of normalized asset objects with `symbol`, `base_asset`, and `quote_asset` fields.
2. **Given** the backend is running, **When** a client calls `GET /api/v1/market-data/binance/ticker/BTCUSDT`, **Then** the response contains a normalized ticker with `symbol`, `price`, `volume_24h`, `change_24h_pct`, `high_24h`, `low_24h`, and `timestamp`.
3. **Given** the backend is running, **When** a client calls `GET /api/v1/market-data/binance/ohlcv/BTCUSDT?interval=1h&limit=24`, **Then** the response contains up to 24 normalized OHLCV records, each with `timestamp`, `open`, `high`, `low`, `close`, and `volume`.
4. **Given** the backend is running, **When** a client calls `GET /api/v1/market-data/vndirect/ticker/VNM`, **Then** the response contains a normalized ticker using VNDirect's data source.
5. **Given** the backend is running, **When** a client calls `GET /api/v1/market-data/vndirect/ohlcv/VNM`, **Then** the response is a structured error indicating VNDirect does not support OHLCV data (`501 Not Implemented`).
6. **Given** the backend is running, **When** a client calls `GET /api/v1/market-data/unknown-exchange/ticker/BTC`, **Then** the response is `404 Not Found` with a message indicating the provider is not recognized.
7. **Given** the Binance API is temporarily unavailable, **When** a client calls a market-data endpoint, **Then** the backend retries up to 3 times with exponential backoff and returns a `503 Service Unavailable` if all retries fail.

---

### User Story 2 - Real-Time WebSocket Tick Streaming (Priority: P1)

A frontend client (React + TradingView chart) connects to a WebSocket endpoint to receive live price updates for a given symbol. The backend manages the connection lifecycle, streams normalized tick payloads sourced from the Binance WebSocket API, and handles disconnections gracefully.

**Why this priority**: Real-time chart updates are a core user experience requirement. Without live tick data, the trading dashboard feels static and unusable. This is a P1 alongside market data because the WebSocket depends on the same connector infrastructure.

**Independent Test**: Can be tested by connecting a WebSocket client to the server, receiving at least one tick payload, and verifying the message format. In unit tests, the Binance WebSocket source is mocked.

**Acceptance Scenarios**:

1. **Given** the backend is running, **When** a client opens a WebSocket connection to `WS /ws/market/BTCUSDT`, **Then** the connection is accepted and the client begins receiving normalized tick payloads within 2 seconds.
2. **Given** a client is connected to the WebSocket, **When** a new tick arrives from the Binance stream, **Then** the client receives a JSON message with `symbol`, `provider`, `price`, `volume_24h`, `change_24h_pct`, `high_24h`, `low_24h`, and `timestamp`.
3. **Given** multiple clients are connected to `WS /ws/market/BTCUSDT`, **When** a tick arrives, **Then** all connected clients receive the same tick payload (broadcast).
4. **Given** a client is connected, **When** the client disconnects, **Then** the server cleans up the connection and no further messages are sent to that client.
5. **Given** a client sends an invalid symbol, **When** the WebSocket connection is attempted, **Then** the server sends an error frame and closes the connection with an appropriate close code.
6. **Given** the upstream Binance WebSocket disconnects, **When** the backend detects the disconnection, **Then** it attempts to reconnect within 5 seconds and resumes streaming once reconnected.
7. **Given** the upstream Binance WebSocket cannot reconnect after 30 seconds, **When** the polling fallback activates, **Then** the backend polls the REST ticker endpoint periodically and continues broadcasting normalized payloads to connected clients.
8. **Given** the server is sending keepalive ping frames, **When** 30 seconds pass, **Then** a ping frame is sent to each connected client to maintain the connection.

---

### User Story 3 - Connector Adapter Interface (Priority: P2)

A developer adding a new exchange connector (e.g., Bybit, OKX) should implement a single protocol interface to make the new provider available across all market-data endpoints and the WebSocket manager, without modifying any existing code.

**Why this priority**: Extensibility is critical for a multi-exchange trading platform. The adapter pattern enables clean separation of concerns and makes unit testing possible with fake/mock connectors.

**Independent Test**: Can be tested by implementing a `FakeExchangeClient` that satisfies the interface protocol and injecting it into the market data service. All existing tests should pass with the fake provider.

**Acceptance Scenarios**:

1. **Given** a new class implements the exchange client interface, **When** the class is registered in the connector registry, **Then** all market-data REST endpoints and the WebSocket manager can use the new provider.
2. **Given** an exchange connector is tested, **When** unit tests run with a fake client, **Then** no real HTTP calls are made to any exchange API.
3. **Given** the connector interface defines methods for `get_assets`, `get_ticker`, and `get_ohlcv`, **When** a connector does not support a method (e.g., VNDirect OHLCV), **Then** it raises a `NotSupported` error that the service layer translates to a `501` response.

---

### User Story 4 - Market Data Service Dispatching (Priority: P2)

The market data service layer receives a provider name from the route handler and dispatches the call to the correct exchange connector. The service layer does NOT catch connector exceptions — it lets them propagate. Route handlers catch `ProviderNotFound`, `SymbolNotFound`, `NotSupported`, and `ProviderUnavailable` and translate them into the appropriate HTTP responses (404, 501, 503).

**Why this priority**: Without proper dispatching, each route handler would need to duplicate connector selection logic. The service layer centralizes this and enables consistent error handling.

**Independent Test**: Can be tested by injecting a fake connector registry and verifying the service routes calls to the correct connector and translates errors properly.

**Acceptance Scenarios**:

1. **Given** a request for provider `binance`, **When** the service dispatches the call, **Then** the Binance connector is used.
2. **Given** a request for provider `vndirect`, **When** the service dispatches the call, **Then** the VNDirect connector is used.
3. **Given** a request for an unknown provider, **When** the service tries to dispatch, **Then** a `ProviderNotFound` error is raised and the route handler returns `404`.
4. **Given** a connector raises `NotSupported`, **When** the service catches it, **Then** the route handler returns `501 Not Implemented`.
5. **Given** a connector raises a network error, **When** retries are exhausted, **Then** the service raises `ProviderUnavailable` and the route handler returns `503`.

---

### Edge Cases

- What happens when a client requests a symbol that does not exist on the exchange? The connector returns a `404` response from the exchange, translated to a `404` by the backend.
- What happens when the Binance rate limit is hit (HTTP 429)? The connector retries with exponential backoff, respecting the `Retry-After` header if present.
- What happens when multiple WebSocket clients subscribe to different symbols? The backend manages one upstream Binance stream per unique symbol and broadcasts to all clients subscribed to that symbol.
- What happens when the backend restarts? All WebSocket connections are dropped. Clients must reconnect (the frontend auto-reconnects).
- What happens when VNDirect returns an unexpected response format? The normalization layer returns a structured error rather than crashing.
- What happens when no clients are subscribed to a symbol? The backend closes the upstream Binance stream for that symbol to save resources.
- What happens when the HTTPS polling fallback is active and the upstream WebSocket recovers? The backend switches back to WebSocket streaming and stops polling.

## Requirements

### Functional Requirements

#### REST Market Data

- **FR-001**: System MUST expose `GET /api/v1/market-data/{provider}/assets` to return a list of normalized tradable assets from the specified exchange.
- **FR-002**: System MUST expose `GET /api/v1/market-data/{provider}/ticker/{symbol}` to return a normalized ticker snapshot for a specific symbol.
- **FR-003**: System MUST expose `GET /api/v1/market-data/{provider}/ohlcv/{symbol}` to return normalized OHLCV/kline data with configurable `interval` and `limit` query parameters.
- **FR-004**: All market-data REST endpoints MUST be public (no authentication required).
- **FR-005**: System MUST return `404 Not Found` for unrecognized provider names.
- **FR-006**: System MUST return `501 Not Implemented` when a provider does not support the requested operation (e.g., VNDirect OHLCV).
- **FR-007**: System MUST return `404 Not Found` when a requested symbol does not exist on the specified exchange.
- **FR-008**: System MUST retry failed exchange API calls up to 3 times with exponential backoff before returning `503 Service Unavailable`.

#### WebSocket Streaming

- **FR-009**: System MUST expose `WS /ws/market/{symbol}` as a public WebSocket endpoint that streams normalized tick payloads.
- **FR-010**: System MUST manage an in-memory connection pool per symbol, broadcasting each tick to all subscribed clients.
- **FR-011**: System MUST source tick data from the Binance WebSocket API. The stream URL MUST be composed from the `BINANCE_WS_URL` environment variable (e.g., `{BINANCE_WS_URL}/ws/{symbol_lower}@ticker`), not hardcoded.
- **FR-012**: System MUST send keepalive ping frames to connected clients every 30 seconds.
- **FR-013**: System MUST clean up client connections when a client disconnects.
- **FR-014**: System MUST close the upstream Binance stream for a symbol when no clients are subscribed to it.
- **FR-015**: System MUST attempt to reconnect to the upstream Binance WebSocket within 5 seconds of disconnection.
- **FR-016**: System MUST fall back to HTTPS ticker polling if the upstream WebSocket cannot reconnect within 30 seconds.
- **FR-017**: System MUST switch back to WebSocket streaming when the upstream connection recovers after a polling fallback.
- **FR-018**: System MUST send an error frame `{"type": "error", "message": "..."}` and close the connection for invalid symbols.

#### Connector Interface

- **FR-019**: System MUST define an exchange client interface (protocol) with methods: `get_assets`, `get_ticker`, `get_ohlcv`. **Note**: This is a Phase 2 subset of the full connector interface documented in `docs/backend/services/connectors.md`. The full interface also includes `get_balance` and `verify_permissions`, which are deferred because credential decryption is out of scope for Phase 2.
- **FR-020**: System MUST provide a Binance connector implementing the full interface.
- **FR-021**: System MUST provide a VNDirect connector implementing `get_assets` and `get_ticker`, raising `NotSupported` for `get_ohlcv`.
- **FR-022**: System MUST provide a connector registry that maps provider names to connector instances.
- **FR-023**: All connectors MUST normalize exchange-specific responses into common Pydantic response models.
- **FR-024**: Connector unit tests MUST NOT make real HTTP calls — all exchange responses MUST be mocked or recorded.

#### Configuration

- **FR-025**: System MUST load `BINANCE_BASE_URL` and `VNDIRECT_BASE_URL` from environment variables.
- **FR-026**: System MUST load `BINANCE_WS_URL` from environment variables (default: `wss://stream.binance.com:9443`).
- **FR-027**: System MUST load `WS_PING_INTERVAL`, `WS_RECONNECT_DELAY`, and `WS_POLLING_FALLBACK_TIMEOUT` from environment variables with sensible defaults (30s, 5s, 30s respectively).

### Non-Functional Requirements

- **NFR-001**: Ticker REST response time MUST be under 1 second for 95th percentile requests (excluding exchange latency).
- **NFR-002**: WebSocket tick delivery latency MUST be under 500ms from upstream receipt to client delivery.
- **NFR-003**: The WebSocket manager MUST support at least 100 concurrent client connections per symbol without degradation (defined as tick delivery latency exceeding 2 seconds). **Note**: This is a load-test concern. Unit tests verify correctness with small client counts; dedicated load testing is deferred to a performance validation phase.
- **NFR-004**: All new code MUST be covered by unit tests with at least 80% line coverage.
- **NFR-005**: No hardcoded API keys, base URLs, or secrets may appear in source code.
- **NFR-006**: Market data endpoints MUST NOT expose stored user credentials — credential decryption is OUT OF SCOPE for Phase 2.
- **NFR-007**: `LIVE_TRADING_ENABLED` remains `false` by default and is not modified by this feature.

### Key Entities

- **Asset**: Represents a tradable instrument — `symbol` (e.g., `BTCUSDT`), `base_asset` (e.g., `BTC`), `quote_asset` (e.g., `USDT`), `provider`.
- **Ticker**: Real-time price snapshot — `symbol`, `provider`, `price`, `volume_24h`, `change_24h_pct`, `high_24h`, `low_24h`, `timestamp`.
- **OHLCV**: Candlestick data point — `symbol`, `provider`, `timestamp`, `open`, `high`, `low`, `close`, `volume`.
- **ConnectorRegistry**: Maps provider names (`"binance"`, `"vndirect"`) to their `IExchangeClient` implementations.
- **WebSocketManager**: In-memory connection pool tracking clients per symbol and upstream streams per symbol.

## API & WebSocket Contracts

### REST Endpoints

| Endpoint | Method | Auth | Request | Response | Status Codes |
| --- | --- | --- | --- | --- | --- |
| `/api/v1/market-data/{provider}/assets` | GET | Public | — | `list[Asset]` | 200, 404, 503 |
| `/api/v1/market-data/{provider}/ticker/{symbol}` | GET | Public | — | `Ticker` | 200, 404, 501, 503 |
| `/api/v1/market-data/{provider}/ohlcv/{symbol}` | GET | Public | `?interval=1h&limit=24` | `list[OHLCV]` | 200, 404, 501, 503 |

### WebSocket Endpoint

| Endpoint | Auth | Message Direction | Payload |
| --- | --- | --- | --- |
| `WS /ws/market/{symbol}` | Public | Server → Client | `Ticker` JSON (same format as REST ticker) |
| | | Server → Client | `{"type": "error", "message": "..."}` on error |
| | | Server ↔ Client | Ping/Pong frames every 30s |

## Proposed `src/apps/` Module Structure

```
src/apps/
├── core/
│   └── config.py                    # ADD: BINANCE_WS_URL, WS_PING_INTERVAL, etc.
├── schemas/
│   └── market_data.py               # NEW: Asset, Ticker, OHLCV Pydantic models
├── external/                        # NEW: exchange connector layer
│   ├── __init__.py
│   ├── interface.py                 # IExchangeClient protocol
│   ├── registry.py                  # ConnectorRegistry (provider → client)
│   ├── binance_client.py            # Binance REST connector
│   ├── binance_ws.py                # Binance WebSocket upstream client
│   └── vndirect_client.py           # VNDirect REST connector
├── services/
│   ├── market_data_service.py       # NEW: dispatch to connectors, error translation
│   └── websocket_manager.py         # NEW: in-memory connection pool, broadcast
├── api/routes/
│   ├── market_data.py               # NEW: 3 REST endpoints
│   └── ws_market.py                 # NEW: WebSocket endpoint
└── tests/
    ├── test_binance_client.py       # NEW: fake HTTP responses
    ├── test_vndirect_client.py      # NEW: fake HTTP responses
    ├── test_market_data_service.py   # NEW: dispatching, error translation
    ├── test_market_data_routes.py    # NEW: REST endpoint HTTP status codes
    ├── test_websocket_manager.py     # NEW: connection lifecycle, broadcast
    └── conftest.py                  # UPDATE: add fake exchange clients
```

## Connector Interface Design

The `IExchangeClient` is a Python `Protocol` (structural subtyping) so any class implementing the right methods is a valid connector without explicit inheritance.

```
┌─────────────────────────┐
│   IExchangeClient       │  ← Protocol
├─────────────────────────┤
│ + get_assets()          │ → list[Asset]
│ + get_ticker(symbol)    │ → Ticker
│ + get_ohlcv(symbol, …)  │ → list[OHLCV]  (may raise NotSupported)
└─────────┬───────────────┘
          │
   ┌──────┴──────────────┐
   │                     │
┌──▼──────────┐  ┌───────▼─────────┐
│ BinanceClient│  │ VNDirectClient  │
│ (full impl) │  │ (partial impl)  │
│             │  │ - get_ohlcv:    │
│             │  │   NotSupported  │
└─────────────┘  └─────────────────┘
```

Each connector receives `httpx.AsyncClient` in its constructor for dependency injection during tests.

## WebSocket Manager Design

```
┌────────────────────────────────────────────────────────┐
│                   WebSocketManager                      │
├────────────────────────────────────────────────────────┤
│ _subscriptions: dict[symbol, set[WebSocket]]            │
│ _upstream_tasks: dict[symbol, asyncio.Task]              │
│ _fallback_active: dict[symbol, bool]                    │
├────────────────────────────────────────────────────────┤
│ + subscribe(symbol, ws)     → add client to pool        │
│ + unsubscribe(symbol, ws)   → remove client, cleanup    │
│ + broadcast(symbol, data)   → send to all subscribers   │
│ + _start_upstream(symbol)   → open Binance WS stream    │
│ + _stop_upstream(symbol)    → close when 0 subscribers  │
│ + _on_upstream_message(msg) → normalize + broadcast     │
│ + _on_upstream_disconnect() → reconnect / fallback      │
│ + _polling_fallback(symbol) → GET ticker loop           │
└────────────────────────────────────────────────────────┘

Flow:
  Client connects → subscribe(symbol, ws)
                  → if first for symbol: _start_upstream(symbol)
  Tick arrives    → _on_upstream_message → broadcast(symbol, data)
  Client leaves   → unsubscribe(symbol, ws)
                  → if last for symbol: _stop_upstream(symbol)
```

The manager is a **singleton** created during app startup and stored in `app.state`. It uses `asyncio.Task` for upstream management — no threading.

## Test Requirements

| Test File | What It Tests | Mock Strategy |
| --- | --- | --- |
| `test_binance_client.py` | All 3 `IExchangeClient` methods for Binance | `httpx.MockTransport` with recorded JSON responses |
| `test_vndirect_client.py` | `get_assets`, `get_ticker`, and `NotSupported` for `get_ohlcv` | `httpx.MockTransport` |
| `test_market_data_service.py` | Provider dispatch, `ProviderNotFound`, `NotSupported` translation, retry/503 | `FakeExchangeClient` injected into service |
| `test_market_data_routes.py` | 3 REST endpoints via ASGI test client | Service overridden with fake |
| `test_websocket_manager.py` | Subscribe, broadcast, unsubscribe, cleanup, reconnect, fallback, ping, recovery, invalid symbol | In-memory fake upstream (no real Binance WS) |

**Hard rule**: All unit tests must run without network access. No real Binance or VNDirect API calls.

## Demo Requirements

After implementation, the demo guide (`docs/backend/testing/demo-guide.md`) must include:

1. **Demo 4 — Market Data REST**: Fetch assets, ticker, and OHLCV from Binance via curl. Fetch VNDirect ticker. Attempt VNDirect OHLCV to see the 501.
2. **Demo 5 — WebSocket Streaming**: Connect to `ws://localhost:8000/ws/market/BTCUSDT` using `wscat` or a Python script. Observe live ticks.

## Docs Update Requirements

| Document | Required Update |
| --- | --- |
| `docs/backend/api/endpoints.md` | Mark 3 market-data REST endpoints and WS endpoint as ✅ Phase 2 |
| `docs/backend/services/connectors.md` | Update with actual implemented code paths, test references |
| `docs/backend/api/websocket.md` | Update with actual implementation details |
| `docs/backend/deployment/environment-variables.md` | Add `BINANCE_WS_URL`, `WS_PING_INTERVAL`, `WS_RECONNECT_DELAY`, `WS_POLLING_FALLBACK_TIMEOUT` |
| `docs/backend/testing/testing-strategy.md` | Add Phase 2 test files |
| `docs/backend/testing/demo-guide.md` | Add Demo 4 and Demo 5 |
| `docs/backend/getting-started.md` | Note any new dependencies added for Phase 2 |

## Success Criteria

### Measurable Outcomes

- **SC-001**: All 3 market-data REST endpoints return correct normalized data within 1 second for at least 2 different providers (Binance, VNDirect).
- **SC-002**: WebSocket clients receive the first tick payload within 2 seconds of connecting.
- **SC-003**: All unit tests pass without any real exchange API calls — fully mocked.
- **SC-004**: Test coverage for new `src/apps/external/`, `src/apps/services/market_data_service.py`, `src/apps/services/websocket_manager.py`, and new routes is at least 80%.
- **SC-005**: A new exchange connector can be added by implementing the interface and registering it — no existing code modified.
- **SC-006**: The WebSocket manager handles at least 10 concurrent clients on the same symbol without message loss.
- **SC-007**: No hardcoded exchange URLs, API keys, or secrets appear in source code.
- **SC-008**: The demo guide includes working curl and wscat commands for all new endpoints.
- **SC-009**: All Phase 1 endpoints remain functional — no regressions.
- **SC-010**: `LIVE_TRADING_ENABLED` remains `false` by default.

## Scope Boundaries

### In Scope

- Binance REST connector (assets, ticker, OHLCV)
- VNDirect REST connector (assets, ticker only)
- Binance WebSocket upstream streaming
- In-memory WebSocket connection manager with broadcast
- HTTPS polling fallback when WebSocket upstream fails
- Normalized Pydantic response models
- `IExchangeClient` protocol interface
- Connector registry
- Public REST endpoints (3)
- Public WebSocket endpoint (1)
- Retry with exponential backoff
- Keepalive ping/pong
- Unit tests with mocked exchange responses
- Demo scripts

### Out of Scope

- Account balance fetching (requires credential decryption — deferred)
- Credential verification (`POST /api/v1/credentials/{exchange_name}/verify`) — deferred
- Bot engine / order execution / smart orders
- Monitor agent / Tutor agent / Insight agent
- OHLCV persistence to database
- Market data caching layer (beyond simple fallback)
- Historical data backfill
- Multiple concurrent WebSocket streams per client
- Client-side authentication for WebSocket (market data is public)
- VNDirect WebSocket (VNDirect does not offer a public WebSocket API)

## Assumptions

- Phase 1 backend (`src/apps`) is complete and stable — profile, credential, and agent-result endpoints remain unchanged.
- The Binance public API does not require API keys for market data (public endpoints only).
- VNDirect's `finfo-api` endpoints are publicly accessible without authentication.
- `httpx` (already in `requirements.txt`) is sufficient for all connector HTTP calls.
- `websockets` library is available via FastAPI's standard WebSocket support (uvicorn[standard]).
- The WebSocket manager is per-process only (no cross-process pub/sub needed for Phase 2).
- Frontend will handle reconnection on WebSocket disconnect.
- The existing `src/apps/core/config.py` will be extended with new env vars without breaking Phase 1.
