# Data Model: Unified Binance Sandbox Integration & Legacy API Migration

## CandleQuery

Represents a request for historical candle data.

| Field | Type | Validation |
| --- | --- | --- |
| `symbol` | string | Uppercase Binance Testnet symbol, non-empty |
| `interval` | string | One of the supported Binance kline intervals |
| `start_time` | datetime, optional | Must be before `end_time` when both are present |
| `end_time` | datetime, optional | Must be after `start_time` when both are present |
| `limit` | integer | 1 to 1000, default 20 |

## Candle

Normalized candle returned by the API.

| Field | Type | Notes |
| --- | --- | --- |
| `symbol` | string | Requested symbol |
| `interval` | string | Requested interval |
| `open_time` | datetime | UTC |
| `close_time` | datetime | UTC |
| `open` | string | Decimal string |
| `high` | string | Decimal string |
| `low` | string | Decimal string |
| `close` | string | Decimal string |
| `volume` | string | Decimal string |
| `trade_count` | integer | From Binance kline payload |
| `source` | string | `binance_testnet` |

## CandleResponse

| Field | Type |
| --- | --- |
| `symbol` | string |
| `interval` | string |
| `source` | string |
| `retrieved_at` | datetime |
| `limit` | integer |
| `candles` | list of `Candle` |

## SandboxCredential

Internal-only decrypted credential view.

| Field | Type | Exposure |
| --- | --- | --- |
| `user_id` | UUID | Internal |
| `exchange_name` | string | Must be `binance_testnet` |
| `api_key` | secret string | Internal only, never logged or returned |
| `secret_key` | secret string | Internal only, never logged or returned |

## BalanceItem

| Field | Type | Notes |
| --- | --- | --- |
| `asset` | string | Asset code |
| `free` | string | Decimal string |
| `locked` | string | Decimal string |
| `total` | string | Decimal string, `free + locked` |
| `source` | string | `binance_testnet` |
| `updated_at` | datetime | Backend retrieval timestamp |

## BalanceResponse

| Field | Type |
| --- | --- |
| `source` | string |
| `account_mode` | string, `sandbox` |
| `updated_at` | datetime |
| `balances` | list of `BalanceItem` |

## SandboxOrderRequest

Common order request fields.

| Field | Type | Validation |
| --- | --- | --- |
| `symbol` | string | Binance Testnet symbol |
| `side` | enum | `BUY` or `SELL` |
| `type` | enum | `MARKET` or `LIMIT` |
| `client_order_id` | string, optional | Idempotency key; generated if omitted |

Market order fields:

| Field | Type | Validation |
| --- | --- | --- |
| `quantity` | string, optional | Positive decimal string |
| `quote_order_qty` | string, optional | Positive decimal string |

Limit order fields:

| Field | Type | Validation |
| --- | --- | --- |
| `quantity` | string | Positive decimal string |
| `price` | string | Positive decimal string |
| `time_in_force` | enum | `GTC`, `IOC`, or `FOK` |

Rules:

- Market orders require exactly one of `quantity` or `quote_order_qty`.
- Limit orders require `quantity`, `price`, and `time_in_force`.
- Unsupported fields for margin, futures, leverage, stop, OCO, trailing stop, withdrawal, or live mode are rejected.

## SandboxOrder

| Field | Type | Notes |
| --- | --- | --- |
| `order_id` | string | Binance Testnet order ID as string |
| `client_order_id` | string | Idempotency key |
| `symbol` | string | Binance symbol |
| `side` | enum | `BUY` or `SELL` |
| `type` | enum | `MARKET` or `LIMIT` |
| `status` | string | Binance Testnet order status |
| `price` | string | Decimal string |
| `orig_qty` | string | Decimal string |
| `executed_qty` | string | Decimal string |
| `cumulative_quote_qty` | string | Decimal string |
| `fills` | list of `OrderFill` | May be empty |
| `virtual_balance_impact` | object | Asset deltas when known |
| `source` | string | `binance_testnet` |
| `created_at` | datetime | Backend normalized timestamp |

## OrderFill

| Field | Type |
| --- | --- |
| `price` | string |
| `qty` | string |
| `commission` | string |
| `commission_asset` | string |

## ApiError

Shared structured error body.

| Field | Type |
| --- | --- |
| `code` | string |
| `message` | string |
| `details` | object, optional |

## State Transitions

Order state is provider-owned by Binance Testnet. The backend normalizes returned statuses and does not maintain a local order lifecycle table in this feature.
