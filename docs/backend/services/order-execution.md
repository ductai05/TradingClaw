# Order Execution Engine — TradingClaw Backend

## Purpose

Guarded order execution with safety-first defaults. All orders default to paper/testnet mode.

## ⚠️ LIVE TRADING IS DISABLED BY DEFAULT

```
LIVE_TRADING_ENABLED=false
```

**This is the default configuration.** Live trading requires explicit enablement and passes through a 7-condition guard chain before any real order is placed.

## Guard Chain for Live Execution

All 7 conditions must be met for a live order to execute:

| # | Guard | Check |
| --- | --- | --- |
| 1 | Environment flag | `LIVE_TRADING_ENABLED=true` in environment variables |
| 2 | User confirmation | Explicit confirmation in the order request payload |
| 3 | User state | `trading_locked=false` on the user profile |
| 4 | Credential verification | Exchange credentials verified as trade-capable (no withdrawal permission) |
| 5 | Balance check | Sufficient balance for the requested order size |
| 6 | Trigger condition | Smart order trigger condition is met (if order is signal-linked) |
| 7 | Idempotency | Unique `(user_id, idempotency_key)` — prevents duplicate orders |

If **any** guard fails, the order is rejected with a descriptive error. No partial execution occurs.

## Paper/Testnet Mode Behavior

When `LIVE_TRADING_ENABLED=false` (default):

- Orders are recorded in the `orders` table with `mode: "paper"`
- No exchange API calls are made
- Simulated fill at current market price
- Full order lifecycle is recorded for portfolio tracking
- Identical API contract as live mode (same request/response format)

## Withdrawal Rejection

**Withdrawal is NEVER supported.** This is unconditional and cannot be configured:

- Exchange credentials with withdrawal permission are rejected during verification
- No withdrawal API endpoints exist
- This is enforced at the credential verification level, not just at the order level

## Idempotency Contract

Every order requires a unique `(user_id, idempotency_key)`:

```sql
UNIQUE (user_id, idempotency_key)
```

- Duplicate submissions return the existing order result (not an error)
- The client generates the idempotency key (UUID recommended)
- Keys are never reused across different order intents

## Related NFRs

- **NFR-T-01**: Live trading disabled by default
- **NFR-T-02**: 7-condition guard chain
- **NFR-T-03**: Paper mode identical API contract
- **NFR-T-04**: No withdrawal support
- **NFR-T-05**: Idempotent order placement

## Unit Test References

- `src/apps/tests/test_orders.py`
- `src/apps/tests/test_order_guards.py`
- `src/apps/tests/test_idempotency.py`

## Demo Procedure (Paper Mode Only)

1. Verify `LIVE_TRADING_ENABLED=false` in your `.env`
2. Create a user profile and store exchange credentials
3. Place a paper order: `POST /api/v1/orders` with `symbol: "BTCUSDT"`, `side: "BUY"`, `quantity: 0.001`
4. Verify the order is recorded with `mode: "paper"` in the response
5. Attempt to place a duplicate order with the same `idempotency_key` → verify same result returned
6. Attempt to place an order with `LIVE_TRADING_ENABLED=false` and `live: true` → verify rejection
