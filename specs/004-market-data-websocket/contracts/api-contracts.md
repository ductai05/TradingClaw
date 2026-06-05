# API Contracts: Market Data REST Endpoints

**Feature**: `specs/004-market-data-websocket`

---

## GET /api/v1/market-data/{provider}/assets

List all tradable assets from the specified exchange.

**Auth**: Public (no JWT required)

**Path Parameters**:

| Name | Type | Required | Example |
| --- | --- | --- | --- |
| `provider` | string | Yes | `binance`, `vndirect` |

**Response 200** — `application/json`:

```json
[
  {
    "symbol": "BTCUSDT",
    "base_asset": "BTC",
    "quote_asset": "USDT",
    "provider": "binance"
  },
  {
    "symbol": "ETHUSDT",
    "base_asset": "ETH",
    "quote_asset": "USDT",
    "provider": "binance"
  }
]
```

**Error Responses**:

| Status | Body | When |
| --- | --- | --- |
| 404 | `{"detail": "Provider 'xyz' not found"}` | Unknown provider name |
| 503 | `{"detail": "Provider 'binance' is unavailable"}` | Exchange down after retries |

---

## GET /api/v1/market-data/{provider}/ticker/{symbol}

Fetch a normalized ticker snapshot for a specific symbol.

**Auth**: Public

**Path Parameters**:

| Name | Type | Required | Example |
| --- | --- | --- | --- |
| `provider` | string | Yes | `binance` |
| `symbol` | string | Yes | `BTCUSDT` |

**Response 200** — `application/json`:

```json
{
  "symbol": "BTCUSDT",
  "provider": "binance",
  "price": "67234.50",
  "volume_24h": "12345.67",
  "change_24h_pct": "2.34",
  "high_24h": "68000.00",
  "low_24h": "65000.00",
  "timestamp": "2026-05-23T06:00:00Z"
}
```

**Error Responses**:

| Status | Body | When |
| --- | --- | --- |
| 404 | `{"detail": "Provider 'xyz' not found"}` | Unknown provider |
| 404 | `{"detail": "Symbol 'INVALID' not found on binance"}` | Symbol doesn't exist |
| 503 | `{"detail": "Provider 'binance' is unavailable"}` | Exchange down |

---

## GET /api/v1/market-data/{provider}/ohlcv/{symbol}

Fetch normalized OHLCV/kline data for a specific symbol.

**Auth**: Public

**Path Parameters**:

| Name | Type | Required | Example |
| --- | --- | --- | --- |
| `provider` | string | Yes | `binance` |
| `symbol` | string | Yes | `BTCUSDT` |

**Query Parameters**:

| Name | Type | Default | Constraints | Example |
| --- | --- | --- | --- | --- |
| `interval` | string | `1h` | One of: `1m`, `5m`, `15m`, `1h`, `4h`, `1d` | `1h` |
| `limit` | int | `24` | 1–1000 | `24` |

**Response 200** — `application/json`:

```json
[
  {
    "symbol": "BTCUSDT",
    "provider": "binance",
    "timestamp": "2026-05-23T05:00:00Z",
    "open": "66800.00",
    "high": "67100.00",
    "low": "66700.00",
    "close": "67050.00",
    "volume": "234.56"
  }
]
```

**Error Responses**:

| Status | Body | When |
| --- | --- | --- |
| 404 | `{"detail": "Provider 'xyz' not found"}` | Unknown provider |
| 404 | `{"detail": "Symbol 'INVALID' not found on binance"}` | Symbol doesn't exist |
| 501 | `{"detail": "Provider 'vndirect' does not support OHLCV"}` | Unsupported operation |
| 503 | `{"detail": "Provider 'binance' is unavailable"}` | Exchange down |

---

## WS /ws/market/{symbol}

Real-time ticker stream via WebSocket.

**Auth**: Public

**Path Parameters**:

| Name | Type | Example |
| --- | --- | --- |
| `symbol` | string | `BTCUSDT` |

**Server → Client Messages**:

Tick payload (same shape as REST ticker):

```json
{
  "symbol": "BTCUSDT",
  "provider": "binance",
  "price": "67234.50",
  "volume_24h": "12345.67",
  "change_24h_pct": "2.34",
  "high_24h": "68000.00",
  "low_24h": "65000.00",
  "timestamp": "2026-05-23T06:00:00.123Z"
}
```

Error frame (before close):

```json
{
  "type": "error",
  "message": "Symbol 'INVALID' is not supported"
}
```

**Connection Lifecycle**:

| Event | Server Action |
| --- | --- |
| Client opens connection | Accept, subscribe to symbol, start upstream if needed |
| Upstream tick arrives | Normalize, broadcast to all symbol subscribers |
| Client disconnects | Unsubscribe, stop upstream if last subscriber |
| Upstream disconnects | Reconnect within 5s |
| Reconnect fails after 30s | Fall back to REST polling |
| Upstream recovers | Resume WebSocket, stop polling |
| Every 30s | Send ping frame |
| Invalid symbol | Send error frame, close connection |
