# Bot Engine (SmartOrderEngine) — TradingClaw Backend

## Purpose

Automated smart order execution for trailing stops, OCO (One-Cancels-Other) orders, and price alerts. The bot engine processes real-time market ticks via WebSocket and manages order lifecycle from creation through execution.

## Smart Order Types and Lifecycle

```
PENDING → ACTIVE → FILLED / CANCELLED
```

| Type | Description | Trigger |
| --- | --- | --- |
| `price_alert` | Notifies when price crosses threshold | Price crosses `trigger_price` |
| `trailing_stop` | Dynamic stop-loss that follows price | Price drops `trailing_distance` from peak |
| `oco` | Two linked orders; one cancels the other | Either `take_profit_price` or `stop_loss_price` hit |

## Peak Price Tracking

For trailing stops, the engine maintains a **stateful peak price** per order:

- Peak price is persisted to the `smart_orders` table (survives restarts)
- Updated on every tick where `current_price > peak_price`
- Trigger fires when `current_price <= peak_price - trailing_distance`

## WebSocket Tick Processing Loop

```
WebSocket Tick → SmartOrderEngine.evaluate(tick)
    ↓
For each ACTIVE smart order matching tick.symbol:
    ↓
    Check trigger condition
    ↓
    If triggered:
        - For price_alert: emit notification event
        - For trailing_stop: place market order (paper/testnet by default)
        - For OCO: place triggered leg, cancel other leg
    ↓
    Log event to smart_order_events
```

## OCO Linked Order Management

OCO orders use `linked_order_id` (self-FK on `smart_orders`) to pair two orders:

- When one leg triggers, the other is automatically cancelled
- Both legs share the same `linked_order_id`
- Cancellation is atomic (transactional)

## Slippage Tracking

For executed orders, the engine records:

- `expected_price`: the price when the trigger fired
- `actual_fill_price`: the fill price from the exchange

This enables post-trade slippage analysis for SC-05 edge cases.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `SMART_ORDER_EVAL_INTERVAL` | 1s | Evaluation frequency for active orders |
| `LIVE_TRADING_ENABLED` | `false` | Must be `true` for real order execution |

## Unit Test References

- `src/apps/tests/test_smart_orders.py`
- `src/apps/tests/test_trailing_stop.py`
- `src/apps/tests/test_oco_orders.py`

## Demo Procedure (Paper Mode)

1. Create a trailing stop: `POST /api/v1/smart-orders` with `order_type: "trailing_stop"`
2. Send simulated ticks via the evaluate endpoint
3. Observe the peak price updating
4. Send a tick that triggers the stop
5. Verify the smart order status is FILLED
6. Check `smart_order_events` for the trigger log
