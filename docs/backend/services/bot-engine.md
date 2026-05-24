# Bot Engine Simulation - TradingClaw Backend

## Phase 3A Scope

Phase 3A implements an in-memory simulation and alert engine only. It supports manually injected REST ticks for:

- `trailing_stop` simulations
- `oco` simulations
- simulation alert payloads labeled with `"mode": "simulation"`

The Phase 3A bot engine does not place, submit, execute, cancel, or persist real exchange orders.

## Explicitly Out of Scope

The following behavior belongs to future phases and must not be implemented as part of Phase 3A:

- Real order execution or exchange order API calls
- Paper/live order placement through `POST /api/v1/orders`
- Persisted smart-order tables such as `smart_orders` or `smart_order_events`
- WebSocket-driven automatic tick feeding into the bot engine
- Credential decryption or exchange permission checks
- `LIVE_TRADING_ENABLED` checks inside Phase 3A bot engine code
- BE-6.5 or any endpoint outside the Phase 3A contract

Older smart-order execution designs are historical/future context only. They are not the Phase 3A implementation contract.

## Simulation Lifecycle

```text
CREATE -> RUNNING
            |-- tick does not trigger -> RUNNING
            |-- tick triggers alert   -> TRIGGERED
            `-- stop request          -> STOPPED

TRIGGERED -> later ticks ignored
STOPPED   -> later ticks ignored
```

All simulation state is stored in process memory through `SimulationStore`. State is lost on server restart by design.

## Trailing Stop Simulation

For long-position trailing stops:

- `entry_price` and `trailing_distance` are accepted as API strings and compared internally with `Decimal`.
- `trailing_distance` must be greater than zero and no greater than `entry_price`.
- `peak_price` starts at `entry_price`.
- `peak_price` updates when `tick.price > current_peak_price`.
- A `trailing_stop_triggered` alert is emitted when `tick.price <= peak_price - trailing_distance`.
- After triggering, the simulation transitions to `TRIGGERED` and emits no duplicate alerts.

## OCO Simulation

For OCO simulations:

- `take_profit_price` must be greater than `stop_loss_price`.
- A `take_profit_triggered` alert is emitted when `tick.price >= take_profit_price`.
- A `stop_loss_triggered` alert is emitted when `tick.price <= stop_loss_price`.
- Once one side triggers, the other side is cancelled logically by the terminal `TRIGGERED` state.
- No exchange leg is created or cancelled in Phase 3A.

## API Endpoints

All endpoints are registered under `/api/v1` and require Supabase JWT authentication:

| Endpoint | Purpose |
| --- | --- |
| `POST /api/v1/bots/simulations` | Create an in-memory simulation |
| `GET /api/v1/bots/simulations/{simulation_id}` | Read a current user's simulation |
| `POST /api/v1/bots/simulations/{simulation_id}/ticks` | Process one manual tick |
| `POST /api/v1/bots/simulations/{simulation_id}/stop` | Stop a running simulation |

## Test References

- `src/apps/tests/test_bot_engine.py`
- `src/apps/tests/test_simulation_store.py`
- `src/apps/tests/test_bot_routes.py`

Required checks include duplicate-alert prevention, terminal-state tick ignoring, cross-user isolation, zero/negative price rejection, trailing-distance validation, no credential requirement, and no order-execution scope creep.

Implementation modules:

- `src/apps/schemas/bot_engine.py`
- `src/apps/services/bot_engine.py`
- `src/apps/services/simulation_store.py`
- `src/apps/api/routes/bots.py`

## Demo Procedure

Use Demo 6 and Demo 7 in `docs/backend/testing/demo-guide.md` for the trailing stop and OCO curl flows.
