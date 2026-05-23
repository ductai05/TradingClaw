# WebSocket Streaming — TradingClaw Backend

## Purpose

Real-time market data streaming via WebSocket, providing normalized ticker and kline payloads to the frontend with automatic reconnection and polling fallback.

## Connection Lifecycle

```
Client → WS /ws/market/{symbol} → Server
         ↓
    Connection established
         ↓
    Normalized ticker payloads streamed
         ↓
    On disconnect: auto-reconnect within 5s
         ↓
    On provider failure: fall back to HTTPS polling within 30s
```

### Endpoint

```
WS /ws/market/{symbol}
```

- **Auth**: Public (no JWT required for market data)
- **Symbol**: Exchange symbol (e.g., `BTCUSDT`)

## Message Format

Each message is a JSON object with normalized ticker data:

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

## Reconnection Behavior

| Scenario | Action | Timeout |
| --- | --- | --- |
| WebSocket disconnected | Auto-reconnect attempt | 5 seconds |
| Provider connection failure | Retry with exponential backoff | Up to 30 seconds |
| All providers down | Fall back to HTTPS polling | Immediate |
| HTTPS polling failure | Return cached last-known data | N/A |

## Error Handling

- Provider failures are logged to `system_logs` with `service: "websocket_manager"`
- Client receives a `{"type": "error", "message": "..."}` frame on transient errors
- Connection is kept alive with ping/pong frames every 30 seconds

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `WS_PING_INTERVAL` | 30s | Ping frame interval |
| `WS_RECONNECT_DELAY` | 5s | Delay before reconnection attempt |
| `WS_POLLING_FALLBACK_TIMEOUT` | 30s | Time before switching to polling |

Related NFRs: NFR-P-04 (chart latency <1s), NFR-A-05 (WebSocket availability).

## Unit Test References

- `src/apps/tests/test_websocket_manager.py`
- `src/apps/tests/test_websocket_fallback.py`

## Demo Procedure

1. Start the backend
2. Connect to `ws://localhost:8000/ws/market/BTCUSDT` using a WebSocket client
3. Observe normalized ticker payloads streaming in real-time
4. Disconnect the Binance mock → verify auto-reconnect within 5s
5. Kill all providers → verify fallback to polling with cached data
