# Research: Market Data Connectors & WebSocket Tick Streaming

**Feature**: `specs/004-market-data-websocket`
**Date**: 2026-05-23

---

## R1: Binance Public REST API — Endpoint Shapes

**Decision**: Use three Binance REST endpoints — exchange info, 24h ticker, and klines.

**Rationale**: These are the minimum needed for `get_assets`, `get_ticker`, and `get_ohlcv`. All are public, rate-limited at 1200 weight/min, and require no API key.

| Use Case | Binance Endpoint | Weight |
| --- | --- | --- |
| Assets list | `GET /api/v3/exchangeInfo` | 20 |
| Ticker snapshot | `GET /api/v3/ticker/24hr?symbol=BTCUSDT` | 2 |
| OHLCV candles | `GET /api/v3/klines?symbol=BTCUSDT&interval=1h&limit=24` | 2 |

**Alternatives considered**: `/api/v3/ticker/price` (lighter weight but missing volume/change fields), Binance Futures API (out of scope).

---

## R2: Binance WebSocket Stream — Mini Ticker

**Decision**: Use `wss://stream.binance.com:9443/ws/{symbol_lower}@ticker` for the 24h ticker stream.

**Rationale**: The `@ticker` stream provides all fields needed for the normalized `Ticker` schema (price, volume, change, high/low). The `@miniTicker` stream is lighter but lacks `high_24h` and `low_24h`.

**Key behavior**:
- Stream URL format: `wss://stream.binance.com:9443/ws/btcusdt@ticker`
- Symbol MUST be lowercase in the stream URL.
- Each message is a JSON object with keys like `s` (symbol), `c` (close price), `v` (volume), `P` (price change percent), `h` (high), `l` (low), `E` (event time).
- Connection drops after ~24h of inactivity — must implement reconnect.

**Alternatives considered**: Combined stream `wss://stream.binance.com:9443/stream?streams=btcusdt@ticker` (needed for multi-symbol but adds complexity — defer to later).

---

## R3: VNDirect REST API — Endpoint Shapes

**Decision**: Use VNDirect's `finfo-api` for stock data. Two endpoints — listing and price.

**Rationale**: VNDirect does NOT provide an official public API with documented contracts. The community uses the `finfo-api.vndirect.com.vn` endpoints which serve JSON data for stocks listed on HOSE/HNX/UPCOM.

| Use Case | VNDirect Endpoint |
| --- | --- |
| Assets list | `GET /v4/stock_prices?sort=code:asc&size=9999&page=1` (returns all tickers) |
| Ticker snapshot | `GET /v4/stock_prices?sort=date:desc&size=1&q=code:VNM` |

**Key behavior**:
- Responses are paginated JSON with `data` array.
- No authentication required.
- No OHLCV kline endpoint → `get_ohlcv` raises `NotSupported`.
- No WebSocket API → only REST polling for VNDirect ticks.

**Alternatives considered**: SSI API (requires registration), TCBS API (unofficial, unreliable).

---

## R4: httpx AsyncClient for Connectors

**Decision**: Use `httpx.AsyncClient` with dependency injection for all connector HTTP calls.

**Rationale**: `httpx` is already in `requirements.txt` (Phase 1). It supports async, connection pooling, timeouts, and has `MockTransport` for testing without network access. Each connector receives `httpx.AsyncClient` in its constructor.

**Retry strategy**: Implement a simple retry decorator with exponential backoff (1s, 2s, 4s) for HTTP 429 and 5xx responses. Max 3 retries. On failure, raise `ProviderUnavailable`.

**Alternatives considered**: `aiohttp` (different API, not already a dependency), `tenacity` for retries (added complexity — simple decorator is sufficient).

---

## R5: WebSocket Manager Architecture

**Decision**: In-memory singleton `WebSocketManager` using `asyncio.Task` for upstream management, stored on `app.state`.

**Rationale**: FastAPI supports native WebSocket connections via Starlette. The manager tracks two dicts:
- `_subscriptions: dict[str, set[WebSocket]]` — clients per symbol
- `_upstream_tasks: dict[str, asyncio.Task]` — one background task per symbol that reads from Binance WS and broadcasts

**Lifecycle**:
1. Client connects to `WS /ws/market/{symbol}` → route handler calls `manager.subscribe(symbol, ws)`.
2. If first subscriber for symbol → `manager._start_upstream(symbol)` spawns an asyncio task.
3. Upstream task opens Binance WS, reads messages, normalizes, calls `manager.broadcast(symbol, data)`.
4. Client disconnects → `manager.unsubscribe(symbol, ws)`. If last subscriber → cancel upstream task.
5. On upstream disconnect → reconnect within 5s. If reconnect fails after 30s → switch to polling fallback.

**Testing**: Unit tests inject a `FakeUpstream` that yields pre-recorded tick messages. No real WebSocket connections.

**Alternatives considered**: Redis pub/sub (multi-process, overkill for Phase 2), `channels` library (Django-specific), `socketio` (different protocol).

---

## R6: Normalized Pydantic Models

**Decision**: Three response models in `src/apps/schemas/market_data.py`:

```python
class Asset(BaseModel):
    symbol: str          # e.g. "BTCUSDT"
    base_asset: str      # e.g. "BTC"
    quote_asset: str     # e.g. "USDT"
    provider: str        # "binance" | "vndirect"

class Ticker(BaseModel):
    symbol: str
    provider: str
    price: str           # string to preserve decimal precision
    volume_24h: str
    change_24h_pct: str
    high_24h: str
    low_24h: str
    timestamp: datetime

class OHLCV(BaseModel):
    symbol: str
    provider: str
    timestamp: datetime
    open: str
    high: str
    low: str
    close: str
    volume: str
```

**Rationale**: Using `str` for price fields preserves decimal precision across JSON serialization. The `docs/backend/api/data-contracts.md` uses `Decimal` but for REST responses, string representation avoids floating-point issues. The `provider` field is added to every model for client disambiguation.

---

## R7: Error Hierarchy

**Decision**: Three custom exception types in `src/apps/external/errors.py`:

| Exception | HTTP | When |
| --- | --- | --- |
| `ProviderNotFound` | 404 | Unknown provider name |
| `SymbolNotFound` | 404 | Symbol doesn't exist on exchange |
| `NotSupported` | 501 | Operation unsupported (e.g., VNDirect OHLCV) |
| `ProviderUnavailable` | 503 | Exchange down after retries |

**Rationale**: Clean separation between connector-level errors and HTTP status codes. The service layer catches these and the route handler translates them.

---

## R8: New Dependencies

**Decision**: No new pip dependencies needed for Phase 2.

**Rationale**:
- `httpx` — already in `requirements.txt`
- `websockets` — bundled with `uvicorn[standard]`
- FastAPI WebSocket support — built-in via Starlette
- `asyncio` — stdlib

The only change to `requirements.txt` is updating the comment from "Phase 1" to "Phase 1+2".

---

## R9: New Environment Variables

**Decision**: Add 4 new env vars to `Settings`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `BINANCE_WS_URL` | `wss://stream.binance.com:9443` | Binance WebSocket base URL |
| `WS_PING_INTERVAL` | `30` | Seconds between keepalive pings |
| `WS_RECONNECT_DELAY` | `5` | Seconds before reconnect attempt |
| `WS_POLLING_FALLBACK_TIMEOUT` | `30` | Seconds before switching to polling |

`BINANCE_BASE_URL` and `VNDIRECT_BASE_URL` are already in `.env.example` from Phase 1 but were not in the `Settings` class — they will be added.
