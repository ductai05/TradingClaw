# Order Execution Engine - TradingClaw Backend

## Status

Order execution is future/planned backend scope. It is not part of Phase 3A.

Phase 3A bot simulations do not:

- place orders
- submit orders
- execute paper, testnet, or live orders
- call exchange order APIs
- decrypt exchange credentials
- write `orders`, `smart_orders`, or `smart_order_events`
- read `LIVE_TRADING_ENABLED`

For Phase 3A Bot Engine behavior, use [bot-engine.md](bot-engine.md).

## Future Scope

Future order execution work may introduce guarded paper/testnet/live order handling. That future work requires a separate spec, tests, safety review, and demo before implementation.

Required safety defaults for any future order execution:

- `LIVE_TRADING_ENABLED=false` by default.
- Paper/testnet mode before live mode.
- No withdrawal support.
- User confirmation for live requests.
- User state checks such as `trading_locked=false`.
- Verified trade-capable exchange credentials.
- Sufficient balance checks.
- Idempotency with a unique `(user_id, idempotency_key)`.

## Future Guard Chain for Live Execution

All conditions must be met before any future live order may execute:

| # | Guard | Check |
| --- | --- | --- |
| 1 | Environment flag | `LIVE_TRADING_ENABLED=true` in environment variables |
| 2 | User confirmation | Explicit confirmation in the order request payload |
| 3 | User state | `trading_locked=false` on the user profile |
| 4 | Credential verification | Exchange credentials verified as trade-capable and no withdrawal permission |
| 5 | Balance check | Sufficient balance for the requested order size |
| 6 | Trigger condition | Smart-order trigger condition is met, if order is signal-linked |
| 7 | Idempotency | Unique `(user_id, idempotency_key)` prevents duplicate orders |

If any guard fails, the future order request must be rejected. No partial execution may occur.

## Future Paper/Testnet Mode

Future paper/testnet behavior may record simulated orders and fills without exchange order API calls. This is not implemented by Phase 3A and must not be reused for Phase 3A bot simulations.

## Unit Test References

Future/planned only:

- `src/apps/tests/test_orders.py`
- `src/apps/tests/test_order_guards.py`
- `src/apps/tests/test_idempotency.py`

Phase 3A uses the bot simulation tests listed in [testing-strategy.md](../testing/testing-strategy.md).

## Demo Procedure

No order execution demo applies to Phase 3A. Use [demo-guide.md](../testing/demo-guide.md) Demo 6-9 for Phase 3A simulation, monitor, and tutor flows.
