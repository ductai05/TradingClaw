# Data Model: Market Data Connectors & WebSocket Tick Streaming

**Feature**: `specs/004-market-data-websocket`
**Date**: 2026-05-23

---

## Entities

### Asset

Represents a tradable instrument on an exchange.

| Field | Type | Constraints | Source |
| --- | --- | --- | --- |
| `symbol` | string | Required, non-empty | Exchange API |
| `base_asset` | string | Required | Exchange API (e.g., `BTC`) |
| `quote_asset` | string | Required | Exchange API (e.g., `USDT`) |
| `provider` | string | Required, one of `binance`, `vndirect` | Backend |

**Notes**: Not persisted to database — returned directly from exchange API. Stateless.

---

### Ticker

Real-time price snapshot for a single symbol.

| Field | Type | Constraints | Source |
| --- | --- | --- | --- |
| `symbol` | string | Required | Exchange API |
| `provider` | string | Required | Backend |
| `price` | string | Decimal-safe string | Exchange API |
| `volume_24h` | string | Decimal-safe string | Exchange API |
| `change_24h_pct` | string | Decimal-safe string | Exchange API |
| `high_24h` | string | Decimal-safe string | Exchange API |
| `low_24h` | string | Decimal-safe string | Exchange API |
| `timestamp` | datetime | ISO-8601 | Exchange API |

**Notes**: Used for both REST responses and WebSocket payloads. Not persisted. String representation for all price fields to prevent floating-point precision loss.

---

### OHLCV

Single candlestick/kline data point.

| Field | Type | Constraints | Source |
| --- | --- | --- | --- |
| `symbol` | string | Required | Exchange API |
| `provider` | string | Required | Backend |
| `timestamp` | datetime | ISO-8601 | Exchange API |
| `open` | string | Decimal-safe string | Exchange API |
| `high` | string | Decimal-safe string | Exchange API |
| `low` | string | Decimal-safe string | Exchange API |
| `close` | string | Decimal-safe string | Exchange API |
| `volume` | string | Decimal-safe string | Exchange API |

**Notes**: Not persisted in Phase 2. Returned directly from Binance klines API. VNDirect does not support OHLCV.

---

## Relationships

```
Provider (string)
  └── 1:N → Asset
  └── 1:N → Ticker (one per symbol per poll)
  └── 1:N → OHLCV (one per symbol per interval)

ConnectorRegistry
  └── "binance"  → BinanceClient
  └── "vndirect" → VNDirectClient

WebSocketManager
  └── symbol → set[WebSocket]  (subscribers)
  └── symbol → Task            (upstream stream)
```

---

## Validation Rules

| Entity | Rule |
| --- | --- |
| Asset | `symbol` must be non-empty, `base_asset` and `quote_asset` must be non-empty |
| Ticker | All price fields must be valid decimal strings |
| OHLCV | `high >= low`, `open/close/volume` must be non-negative strings |
| Provider name | Must match a registered connector in the registry (`binance` or `vndirect`) |
| WebSocket symbol | Must be non-empty, validated against exchange before streaming |

---

## State Transitions

### WebSocket Upstream per Symbol

```
[No Subscribers] → subscribe → [Active: WS Stream]
[Active: WS Stream] → upstream disconnect → [Reconnecting]
[Reconnecting] → reconnect success → [Active: WS Stream]
[Reconnecting] → timeout (30s) → [Active: Polling Fallback]
[Active: Polling Fallback] → upstream recovers → [Active: WS Stream]
[Active: WS Stream] → last client unsubscribes → [No Subscribers]
[Active: Polling Fallback] → last client unsubscribes → [No Subscribers]
```

---

## Database Impact

**None.** Phase 2 does not persist market data to the database. All responses are fetched live from exchange APIs and streamed to clients. No new tables, no migrations.
