# Quickstart: Market Data Connectors & WebSocket Tick Streaming

**Feature**: `specs/004-market-data-websocket`

## Prerequisites

- Phase 1 backend running (`uvicorn src.apps.main:app --reload`)
- Environment variables set (see `.env.example`)
- Python 3.12+ with `requirements.txt` installed

## Try It

### 1. Fetch Binance Assets

```bash
curl http://localhost:8000/api/v1/market-data/binance/assets | head -c 500
```

### 2. Fetch Binance Ticker

```bash
curl http://localhost:8000/api/v1/market-data/binance/ticker/BTCUSDT
```

### 3. Fetch OHLCV Candles

```bash
curl "http://localhost:8000/api/v1/market-data/binance/ohlcv/BTCUSDT?interval=1h&limit=5"
```

### 4. Fetch VNDirect Ticker

```bash
curl http://localhost:8000/api/v1/market-data/vndirect/ticker/VNM
```

### 5. Try Unsupported Operation (VNDirect OHLCV)

```bash
curl http://localhost:8000/api/v1/market-data/vndirect/ohlcv/VNM
# Expected: 501 Not Implemented
```

### 6. WebSocket Live Ticks

```bash
# Using wscat (npm install -g wscat)
wscat -c ws://localhost:8000/ws/market/BTCUSDT

# Or using Python
python -c "
import asyncio, websockets, json
async def main():
    async with websockets.connect('ws://localhost:8000/ws/market/BTCUSDT') as ws:
        for _ in range(5):
            msg = await ws.recv()
            print(json.loads(msg))
asyncio.run(main())
"
```

### 7. Run Tests

```bash
python -m pytest src/apps/tests/test_binance_client.py src/apps/tests/test_vndirect_client.py src/apps/tests/test_market_data_service.py src/apps/tests/test_market_data_routes.py src/apps/tests/test_websocket_manager.py -v --tb=short
```

### 8. Run All Tests (Phase 1 + 2)

```bash
python -m pytest src/apps/tests/ -v --cov=src/apps --cov-report=term-missing --tb=short
```
