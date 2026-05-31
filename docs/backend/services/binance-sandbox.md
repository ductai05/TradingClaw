# Binance Sandbox Service

## Purpose

The Binance sandbox service is the only active exchange order surface for this feature. It uses Binance Spot Testnet only and exposes:

- `GET /api/v1/candles`
- `GET /api/v1/balances`
- `POST /api/v1/orders`

## Safety Rules

- `LIVE_TRADING_ENABLED=false` is the default.
- `BINANCE_USE_TESTNET=true` is the default.
- `BINANCE_TESTNET_BASE_URL` must be exactly `https://testnet.binance.vision`.
- `LIVE_TRADING_ENABLED=true` does not unlock live trading for this service.
- Raw API keys, secret keys, JWTs, signed payloads, and exchange credentials must not appear in responses, logs, docs, or Bruno files.

## Implementation Boundary

- `src/apps/external/binance_sandbox_client.py` wraps `python-binance`.
- `src/apps/services/binance_sandbox_service.py` owns symbol validation, virtual balance checks, idempotency, and normalization.
- `src/apps/api/routes/binance_sandbox.py` owns FastAPI route concerns and OpenAPI metadata.
- `src/apps/schemas/binance_sandbox.py` owns request and response models.

## Symbol Validation

Symbols are normalized to uppercase and must match Binance Spot syntax. The service then checks a cached Binance Testnet `exchangeInfo` allow-list. Legacy equity symbols such as `VNM` are rejected before kline calls.

## Orders

Only Spot `MARKET` and `LIMIT` orders are accepted. Margin, futures, leverage, stop, OCO, trailing-stop, withdrawal, and live-mode fields are rejected.
