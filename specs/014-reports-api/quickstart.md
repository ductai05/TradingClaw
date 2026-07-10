# Quickstart: Reports API Integration

## Prerequisites

- Frontend dependencies installed with `cd src/web && npm install`.
- Optional backend running at the URL configured by `VITE_API_URL`.

## Mock Fallback Demo

Use this path when the backend is unavailable or authentication is not configured.

```powershell
cd src/web
$env:VITE_USE_MOCK_DATA='true'
npm run dev -- --port 5175
```

Open:

```text
http://localhost:5175/reports
```

Expected:

- Reports page renders without crashing.
- Forecast, sentiment, anomaly, and signal sections use demo data.
- Period selector opens and changes visible period context.
- Browser console has no rendering errors.

## Real API Demo

Start the backend if available:

```powershell
uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
```

Start the frontend:

```powershell
cd src/web
$env:VITE_API_URL='http://localhost:8000/api/v1'
$env:VITE_USE_MOCK_DATA='false'
npm run dev -- --port 5175
```

Open:

```text
http://localhost:5175/reports
```

Expected:

- `PriceForecastChart` uses OHLCV data from `GET /api/v1/market-data/binance/ohlcv/BTCUSDT`.
- `AnomalyDetectionPanel` maps `GET /api/v1/monitor/alerts`.
- `SignalHistoryTable` maps `GET /api/v1/bots/simulations`.
- `SentimentTimeline` shows a graceful empty state if no sentiment API exists.
- Unauthorized or unavailable authenticated endpoints show panel-level errors without crashing the page.

## Quality Gates

```powershell
cd src/web
npm run build
npm test -- --passWithNoTests
```

## Browser Verification Checklist

- Loaded with data or explicit fallback data.
- Loading state if possible.
- Empty or error state if possible.
- Period selector open state.
- Console has no rendering errors.

## Scope Notes

- No backend code, database scripts, live trading behavior, credential flow, or out-of-scope pages are changed.
- Documentation update is limited to `docs/design/ui-layout.md` Appendix A/B.
