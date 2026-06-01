# Exchange Connectors

## Purpose

TradingClaw keeps exchange-specific network behavior behind connector and service
boundaries. The active backend now supports Binance Spot Testnet for market
candles, virtual balances, and sandbox orders.

## Active Surfaces

| Surface | Module | Responsibility |
| --- | --- | --- |
| Binance Testnet client | `src/apps/external/binance_sandbox_client.py` | Wraps `python-binance` and validates the Testnet base URL |
| Sandbox service | `src/apps/services/binance_sandbox_service.py` | Owns credentials, symbol validation, funds checks, idempotency, and order normalization |
| Market data service | `src/apps/services/market_data_service.py` | Routes legacy Binance OHLCV reads to sandbox candles when configured |
| WebSocket manager | `src/apps/services/websocket_manager.py` | Streams normalized ticks and notifies backend listeners |

## Removed Provider Policy

The retired equity connector has no active adapter, route dispatch, Bruno
request, or credential namespace. Requests using that provider value must fail
validation with HTTP 400 or 422 before service dispatch. The backend must not
return mock migration payloads for that provider.

## Safety

- `BINANCE_TESTNET_BASE_URL` must be exactly `https://testnet.binance.vision`.
- `LIVE_TRADING_ENABLED=true` does not unlock live execution.
- Only `binance` and `binance_testnet` are valid active exchange namespaces.
- Raw API keys, secret keys, JWTs, signed payloads, and exchange credentials
  must not appear in responses, logs, docs, demos, tests, or Bruno files.

## Tests

- `src/apps/tests/external/test_binance_sandbox_client.py`
- `src/apps/tests/services/test_binance_sandbox_service.py`
- `src/apps/tests/services/test_market_data_service.py`
- `src/apps/tests/api/test_market_data_routes.py`
