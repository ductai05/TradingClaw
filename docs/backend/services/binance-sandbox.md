# Binance Sandbox Service

## Purpose

The Binance sandbox service is the only active exchange order surface for this
feature. It uses Binance Spot Testnet only and exposes:

- `GET /api/v1/candles`
- `GET /api/v1/balances`
- `POST /api/v1/orders`
- `GET /api/v1/orders`
- `GET /api/v1/orders/{order_id}`

The bot engine also calls `BinanceSandboxService.create_sandbox_order()` for
triggered sandbox execution.

## Safety Rules

- `LIVE_TRADING_ENABLED=false` is the default.
- `BINANCE_USE_TESTNET=true` is the default.
- `BINANCE_TESTNET_BASE_URL` must be exactly `https://testnet.binance.vision`.
- `LIVE_TRADING_ENABLED=true` does not unlock live trading for this service.
- Raw API keys, secret keys, JWTs, signed payloads, and exchange credentials
  must not appear in responses, logs, docs, tests, demos, or Bruno files.

## Implementation Boundary

- `src/apps/external/binance_sandbox_client.py` wraps `python-binance`.
- `src/apps/services/binance_sandbox_service.py` owns symbol validation,
  virtual balance checks, idempotency, persistence, and normalization.
- `src/apps/api/routes/binance_sandbox.py` owns FastAPI route concerns and
  OpenAPI metadata.
- `src/apps/schemas/binance_sandbox.py` owns request and response models.
- `src/apps/repositories/order_repository.py` owns service-role writes for
  sandbox orders, fills, and sanitized status events.

## Orders

Only Spot `MARKET` and `LIMIT` orders are accepted. Margin, futures, leverage,
stop, OCO, trailing-stop, withdrawal, and live-mode fields are rejected.

Backend D0.1 persists successful sandbox order results to `orders`,
`order_fills`, and `order_status_events` after applying
`src/db/005_market_phase_d_contracts.sql`. Order history reads are scoped to the
authenticated user. Cross-user order detail requests return 404.

## Tests

- `src/apps/tests/core/test_binance_sandbox_config.py`
- `src/apps/tests/external/test_binance_sandbox_client.py`
- `src/apps/tests/services/test_binance_sandbox_service.py`
- `src/apps/tests/api/test_binance_sandbox_routes.py`
- `src/apps/tests/db/test_market_phase_d_migration.py`
