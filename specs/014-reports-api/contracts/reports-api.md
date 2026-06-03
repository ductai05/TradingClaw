# Contracts: Reports API Integration

This feature consumes existing backend contracts. It does not add or modify FastAPI endpoints.

## Market OHLCV

Request:

```text
GET /api/v1/market-data/binance/ohlcv/{symbol}?interval={interval}&limit={limit}
```

Frontend call:

```text
api.get("/market-data/binance/ohlcv/BTCUSDT", { params: { interval, limit } })
```

Expected response shape:

```json
[
  {
    "symbol": "BTCUSDT",
    "provider": "binance",
    "timestamp": "2026-06-03T00:00:00Z",
    "open": "68000.00",
    "high": "69000.00",
    "low": "67000.00",
    "close": "68500.00",
    "volume": "123.45"
  }
]
```

Reports mapping:

- Map to normalized candle data using existing market candle schema and mappers.
- Map candles to `PriceForecast[]` for `PriceForecastChart`.
- Treat empty arrays as empty chart state.
- Treat schema parse failures as malformed-response state.

## Monitor Alerts

Request:

```text
GET /api/v1/monitor/alerts?limit={limit}
```

Frontend call:

```text
api.get("/monitor/alerts", { params: { limit } })
```

Expected response shape:

```json
{
  "alerts": [
    {
      "alert_id": "alert-1",
      "simulation_id": "simulation-1",
      "alert_type": "trailing_stop_triggered",
      "trigger_price": "50900.00",
      "tick": {
        "symbol": "BTCUSDT",
        "price": "50900.00",
        "timestamp": "2026-06-03T00:00:00Z"
      },
      "metadata": {},
      "mode": "simulation",
      "created_at": "2026-06-03T00:00:01Z"
    }
  ],
  "total": 1,
  "limit": 10
}
```

Reports mapping:

- Map alerts to `AnomalyEvent[]`.
- Derive severity from alert type when the backend does not provide an explicit severity.
- Treat 401 or 403 as unauthorized panel error.
- Treat empty alerts as empty anomaly state.

## Bot Simulations

Request:

```text
GET /api/v1/bots/simulations
```

Frontend call:

```text
api.get("/bots/simulations")
```

Expected response shape:

```json
[
  {
    "simulation_id": "simulation-1",
    "user_id": "user-1",
    "simulation_type": "trailing_stop",
    "symbol": "BTCUSDT",
    "config": {
      "entry_price": "50000.00",
      "trailing_distance": "2000.00"
    },
    "status": "TRIGGERED",
    "runtime_state": {},
    "execution_intent": {
      "enabled": false
    },
    "order_execution": null,
    "alerts": [],
    "last_tick_at": "2026-06-03T00:00:00Z",
    "created_at": "2026-06-03T00:00:00Z",
    "updated_at": "2026-06-03T00:00:00Z"
  }
]
```

Reports mapping:

- Map simulations to `SignalRecord[]`.
- Use simulation type and status to derive signal label, source label, confidence, and explanation.
- Treat empty simulations as empty signal history state.

## Sentiment

There is no real backend sentiment contract for this feature.

Reports mapping:

- In real mode, return an empty state with a clear message.
- In mock mode, use existing `MOCK_SENTIMENT`.

## Mock Mode

Environment flag:

```text
VITE_USE_MOCK_DATA=true
```

Behavior:

- When true, Reports uses `reports-mock-data.ts` without backend requests.
- When false or absent, Reports uses real API calls and surfaces failures honestly.
