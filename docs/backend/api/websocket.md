# WebSocket Streaming

## Endpoint

```text
WS /ws/market/{symbol}
```

The market WebSocket is public and streams normalized Binance Testnet ticker
payloads to connected clients.

## Backend Tick Listeners

`WebSocketManager` also supports backend listeners:

```python
manager.add_tick_listener(listener)
manager.remove_tick_listener(listener)
```

Listeners receive normalized tick dictionaries after client broadcast. Listener
failures are logged and must not disconnect frontend WebSocket clients.

## Bot Engine Integration

The background bot evaluator registers active symbols with the WebSocket
manager. This keeps upstream symbol streams active even when no frontend client
is connected. Incoming ticks are queued asynchronously and evaluated without
requiring manual REST tick injection.

## Message Shape

```json
{
  "symbol": "BTCUSDT",
  "provider": "binance",
  "price": "67234.50",
  "volume_24h": "12345.67",
  "change_24h_pct": "2.34",
  "high_24h": "68000.00",
  "low_24h": "65000.00",
  "timestamp": "2026-06-01T00:00:00Z"
}
```

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `WS_PING_INTERVAL` | `30` | Ping frame interval in seconds |
| `WS_RECONNECT_DELAY` | `5` | Delay before reconnect attempts |
| `WS_POLLING_FALLBACK_TIMEOUT` | `30` | Fallback threshold |

## Tests

- `src/apps/tests/services/test_websocket_manager.py`
- `src/apps/tests/services/test_bot_tick_evaluator.py`
