# ML Service Integration Contract

This file records the planned integration boundary for Kronos, FinBERT, and Isolation Forest based on `docs/backend/deployment/ml-service-deployment.md`.

## Boundary

- The ML service is a separate FastAPI service.
- It requires a shared API key for protected endpoints.
- The frontend must not call the ML service directly.
- The main TradingClaw backend must own the ML API key through server-side environment variables and expose user-safe responses.

## Existing ML Service Endpoints

| ML service endpoint | Purpose | Frontend exposure |
| --- | --- | --- |
| `GET /health` | Model health and loaded model status | Backend may expose summarized safe status |
| `POST /predict/kronos` | Candle-based price forecasting | Backend-mediated only |
| `POST /sentiment/finbert` | Financial text sentiment | Backend-mediated only |
| `POST /anomaly/isolation-forest` | Feature-based anomaly detection | Backend-mediated only |
| `POST /config/switch-model` | Switch active Kronos or FinBERT model | Admin/backend only unless separately approved |
| `POST /models/upload-isolation-forest` | Upload Isolation Forest model | Admin/backend only unless separately approved |

## Planned Backend Requirements

- Add a server-side ML client with base URL, API key, timeout, and retry controls.
- Use environment variables for ML base URL and API key.
- Do not log API key, request headers, raw prompt text, or user-sensitive payloads.
- Add service tests with fake ML responses.
- Add route/OpenAPI tests for user-safe endpoints.
- Add docs and demo steps under `docs/backend`.

## Planned Frontend Requirements

- Consume only main backend endpoints through `src/web/src/lib/api-client.ts`.
- Show loading, unavailable, timeout, stale, and retry states.
- Label ML output as forecast, sentiment, or anomaly. Do not label as guaranteed trade advice.
- Preserve mock mode until real backend endpoints exist.

## Failure Behavior

- ML service unreachable: show unavailable/neutral state and retry option.
- ML service slow: show yellow checking/slow state where applicable.
- ML service returns invalid shape: backend validates and returns safe error.
- ML API key missing: backend health/status indicates ML unavailable without exposing secret details.

## Security Requirements

- No ML key in frontend source, `VITE_*`, browser storage, screenshots, logs, docs, demos, or tests.
- Do not repeat deployment example secret values in generated docs.
- Do not enable live order execution from ML output.
