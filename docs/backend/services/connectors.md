# Exchange Connectors — TradingClaw Backend

## Purpose

Normalized exchange API access for multiple providers (Binance, VNDirect). All exchange-specific logic is abstracted behind the `IExchangeClient` protocol interface.

## `IExchangeClient` Protocol

```python
# src/apps/external/interface.py
class IExchangeClient(Protocol):
    async def get_assets(self) -> list[Asset]: ...
    async def get_ticker(self, symbol: str) -> Ticker: ...
    async def get_ohlcv(self, symbol: str, interval: str, limit: int) -> list[OHLCV]: ...
    async def get_balance(self, credentials: DecryptedCredentials) -> list[Balance]: ...
    async def verify_permissions(self, credentials: DecryptedCredentials) -> Permissions: ...
```

## Binance Connector

- **Sandbox operations**: Candles, virtual balances, and Spot Market or Limit orders
- **Base URL**: `${BINANCE_TESTNET_BASE_URL}` (default: `https://testnet.binance.vision`)
- **Auth**: Binance Spot Testnet API key + secret stored as `binance_testnet`
- **Safety**: `LIVE_TRADING_ENABLED=false` and `BINANCE_USE_TESTNET=true` are defaults. The sandbox service rejects non-Testnet hosts before outbound calls.
- **Implementation boundary**: `src/apps/external/binance_sandbox_client.py` is the only module that touches `python-binance`.

Legacy Binance market-data OHLCV calls route to the sandbox candle service. Legacy Binance asset and ticker paths do not create a mainnet fallback in this feature.

## VNDirect Connector

- **Supported operations**: Static assets, ticker
- **Base URL**: `${VNDIRECT_BASE_URL}` (default: `https://finfo-api.vndirect.com.vn`)
- **Auth**: Public endpoints only (no credential-based operations)
- **Note**: VNDirect does not support OHLCV or account balance; these return `NotSupported`
- **Sandbox migration**: VNDirect external calls are retired for migrated sandbox paths. The files remain for compatibility, but active sandbox request handling returns a retired-provider response before dispatch.

## Normalization Layer

All connectors normalize their responses into common data types:

| Exchange Response | Normalized Type | Location |
| --- | --- | --- |
| Binance ticker JSON | `Ticker(symbol, price, volume_24h, ...)` | `src/apps/schemas/market_data.py` |
| VNDirect ticker JSON | `Ticker(symbol, price, volume_24h, ...)` | `src/apps/schemas/market_data.py` |
| Binance OHLCV array | `OHLCV(symbol, timestamp, open, high, low, close, volume)` | `src/apps/schemas/market_data.py` |

The `MarketDataService` in `src/apps/services/market_data.py` dispatches to the correct connector based on the `provider` parameter.

## Retry and Failure Handling

| Scenario | Strategy |
| --- | --- |
| HTTP 429 (rate limit) | Exponential backoff, max 3 retries |
| HTTP 5xx (server error) | Exponential backoff, max 3 retries |
| Network timeout | Retry after 1s, max 3 retries |
| All retries exhausted | Return cached data if available, else raise `ProviderUnavailable` |

Related NFR: NFR-A-04 (exchange connector availability).

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `BINANCE_BASE_URL` | `https://testnet.binance.vision` | Legacy Binance REST base URL, kept Testnet-safe |
| `BINANCE_TESTNET_BASE_URL` | `https://testnet.binance.vision` | Exact Binance Spot Testnet API origin |
| `BINANCE_USE_TESTNET` | `true` | Guard flag documenting Testnet-only behavior |
| `VNDIRECT_BASE_URL` | `https://finfo-api.vndirect.com.vn` | VNDirect API base URL |

## Unit Test References

- `src/apps/tests/test_binance_client.py`
- `src/apps/tests/test_vndirect_client.py`
- `src/apps/tests/test_market_data_service.py`

## Demo Procedure

1. Start the backend
2. Fetch Binance assets: `GET /api/v1/market-data/binance/assets`
3. Fetch a ticker: `GET /api/v1/market-data/binance/ticker/BTCUSDT`
4. Fetch OHLCV: `GET /api/v1/market-data/binance/ohlcv/BTCUSDT?interval=1h&limit=24`
5. Fetch VNDirect ticker: `GET /api/v1/market-data/vndirect/ticker/VNM`
6. Simulate Binance failure → verify retry behavior in logs
