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

## Planned Phase G2 Market Workspace Ownership Rules

Status: proposed in `docs/design/phase-g2-market-contract-spec.md`, not active behavior changes unless Backend D0.1 explicitly updates tests and route code.

Current `WS /ws/market/{symbol}` remains ticker-only for Backend D0.1. It does not stream candles, order book, recent trades, or funding data.

Phase D frontend ownership rules:

1. The Market workspace owns one active stream for the selected symbol.
2. When the selected symbol changes, the frontend closes the previous stream before opening the new one.
3. Child widgets consume the workspace stream state and should not create duplicate streams for the same selected symbol.
4. Frames whose symbol does not match the selected workspace symbol are ignored.
5. Ping frames update heartbeat state and must not trigger warning toasts.
6. Error frames update controlled stream status with rate-limited user messaging.
7. Unsupported frames are ignored and counted for diagnostics only.

Backend D0.1 compatibility rules:

- Preserve ticker payload compatibility. Existing ticker frames without `type` must still be treated as ticker frames by clients.
- Ping frames use `type = "ping"` and may include a timestamp.
- Error frames use `type = "error"` and sanitized messages only.
- Candle delta frames are not part of Backend D0.1. If added later, use a separate approved contract with `type = "candle_delta"`, `symbol`, `interval`, `is_closed`, and a normalized candle payload.
