# Data Model: VNDirect Retirement and Bot Engine Completion

## Retired Provider Rejection

Represents a validation error for unsupported active provider values.

| Field | Type | Rules |
| --- | --- | --- |
| `code` | string | Stable value such as `provider_not_supported` or `exchange_not_supported` |
| `message` | string | Must state VNDirect is no longer active |
| `field` | string | `provider` or `exchange_name` |
| `value` | string | Rejected value, normalized to lowercase |

Validation:

- `vndirect` is rejected before service dispatch.
- HTTP status is 400 or 422.
- The old `provider_retired` body is not returned for active endpoints.

## StreamingTickEvent

Normalized tick event consumed by the background evaluator.

| Field | Type | Rules |
| --- | --- | --- |
| `symbol` | string | Uppercase Binance Spot symbol |
| `provider` | string | Expected `binance` or `binance_testnet`; never `vndirect` |
| `price` | decimal string | Required and greater than zero |
| `timestamp` | datetime | Required, UTC normalized |
| `source` | enum | `websocket`, `polling_fallback`, or `manual_test` |
| `raw` | object | Sanitized provider payload, no secrets |

Relationships:

- One tick may evaluate zero or more active simulations with the same symbol.
- A tick must not create an order unless a simulation transitions to `TRIGGERED`.

## BotEvaluatorHealth

Runtime health reported for monitor and tests.

| Field | Type | Rules |
| --- | --- | --- |
| `running` | boolean | True after worker startup |
| `subscribed_symbols` | string list | Active symbols registered for bot evaluation |
| `queue_size` | integer | Non-negative |
| `queue_capacity` | integer | Positive |
| `dropped_ticks` | integer | Non-negative |
| `last_tick_at` | datetime or null | Last accepted tick |
| `last_error` | string or null | Sanitized error text only |

## ExecutionIntent

Sandbox order instruction attached to a simulation.

| Field | Type | Rules |
| --- | --- | --- |
| `enabled` | boolean | Default false for alert-only simulations |
| `side` | enum | `BUY` or `SELL` |
| `type` | enum | `MARKET` or `LIMIT` only |
| `quantity` | decimal string or null | Required for sell Market and all Limit orders |
| `quote_order_qty` | decimal string or null | Allowed for buy Market orders |
| `price` | decimal string or null | Required for Limit orders |
| `time_in_force` | enum or null | Required for Limit orders |

Validation:

- Live, margin, futures, leverage, withdrawal, stop, and non-Testnet intent fields are rejected.
- Market orders require exactly one of `quantity` or `quote_order_qty`.
- Limit orders require `quantity`, `price`, and `time_in_force`.

## OrderExecutionState

Sandbox execution status stored with a simulation.

| Field | Type | Rules |
| --- | --- | --- |
| `status` | enum | `NOT_REQUESTED`, `PENDING`, `SUBMITTED`, `FAILED`, `BLOCKED`, `FINALIZED` |
| `idempotency_key` | string or null | Deterministic per trigger |
| `sandbox_order_id` | string or null | From Binance Testnet response |
| `client_order_id` | string or null | Sent to sandbox service |
| `failure_code` | string or null | Stable service error code |
| `failure_message` | string or null | Sanitized, no secrets |
| `triggered_leg` | string or null | `trailing_stop`, `take_profit`, or `stop_loss` |
| `trigger_tick` | StreamingTickEvent or null | Sanitized tick |
| `updated_at` | datetime | UTC timestamp |

State transitions:

```text
NOT_REQUESTED -> PENDING -> SUBMITTED -> FINALIZED
NOT_REQUESTED -> BLOCKED
PENDING -> FAILED
SUBMITTED -> FAILED
```

Simulation status is separate:

```text
RUNNING -> TRIGGERED
RUNNING -> STOPPED
TRIGGERED and STOPPED are terminal for evaluation
```

## SimulationResponse Changes

Add fields:

| Field | Type | Rules |
| --- | --- | --- |
| `execution_intent` | ExecutionIntent or null | Null means alert-only |
| `order_execution` | OrderExecutionState | Defaults to `NOT_REQUESTED` |

Rules:

- Existing simulation fields remain stable.
- `alerts` remain current-user scoped.
- `order_execution` never includes raw credentials or signed payloads.

## LLMTokenLog

Persistent row in `public.llm_token_logs`.

| Field | Type | Rules |
| --- | --- | --- |
| `id` | uuid | Primary key, default generated |
| `user_id` | uuid | Required, references authenticated user |
| `model_name` | text | Required provider model identifier |
| `prompt_tokens` | integer | Non-negative |
| `completion_tokens` | integer | Non-negative |
| `total_tokens` | integer | Equals prompt plus completion |
| `cost` | numeric | Non-negative decimal |
| `timestamp` | timestamptz | Defaults to current UTC time |

Security:

- No prompt text.
- No completion text.
- No provider key.
- No request payload.
- No exchange credential.

## Constraint Changes

Active exchange/provider database values after migration:

| Table | Column | Allowed Values |
| --- | --- | --- |
| `exchange_credentials` | `exchange_name` | `binance`, `binance_testnet` |
| `market_data_snapshots` | `provider` | `binance`, `binance_testnet` |
| `smart_orders` | `exchange` | `binance`, `binance_testnet` |
| `portfolio_balances` | `exchange` | `binance`, `binance_testnet` |
| `portfolio_snapshots` | `exchange` | `binance`, `binance_testnet` |
| `orders` | `exchange` | `binance`, `binance_testnet` |
| `assets` | `exchange` | `binance`, `binance_testnet` |
| `balances` | `exchange` | `binance`, `binance_testnet` |
