# Bot Engine

## Scope

The bot engine supports in-memory `trailing_stop` and `oco` simulations. It can
run in alert-only mode or attach a sandbox execution intent that submits a
Binance Spot Testnet order after a trigger.

## Evaluation Flow

```text
WebSocket tick
  -> WebSocketManager listeners
  -> BotTickEvaluator queue
  -> SimulationStore evaluation
  -> alert emitted
  -> optional BinanceSandboxService.create_sandbox_order()
```

Manual `POST /api/v1/bots/simulations/{simulation_id}/ticks` remains available
for tests and demos, but production evaluation does not depend on REST tick
injection.

## Execution Intent

`POST /api/v1/bots/simulations` may include:

```json
{
  "execution_intent": {
    "enabled": true,
    "side": "SELL",
    "type": "MARKET",
    "quantity": "0.001"
  }
}
```

Rules:

- `enabled=false` or omitted means alert-only.
- Only Spot `MARKET` and `LIMIT` order shapes are accepted.
- Margin, futures, leverage, withdrawals, stop orders, and live-mode fields are
  rejected by schema validation or sandbox service boundaries.
- Triggered and stopped simulations ignore later ticks.
- Replayed ticks do not create duplicate orders.

## Sandbox Boundary

The bot engine must not instantiate exchange clients, read raw credentials, or
call HTTP routes internally. Triggered execution delegates to
`BinanceSandboxService.create_sandbox_order()` only.

## Tests

- `src/apps/tests/services/test_bot_engine.py`
- `src/apps/tests/services/test_simulation_store.py`
- `src/apps/tests/services/test_bot_tick_evaluator.py`
- `src/apps/tests/services/test_bot_sandbox_execution.py`
- `src/apps/tests/api/test_bot_routes.py`
