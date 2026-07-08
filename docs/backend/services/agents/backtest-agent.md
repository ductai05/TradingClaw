# Backtest Agent - TradingClaw Backend

The **TradingClaw-Backtest** feature (spec §3.2, §5.4) replays a user-defined
strategy over historical Binance candles and reports hypothetical P/L. It
validates AI signals and personal strategies **without real money**
(glossary: _Backtest_).

## Scope

The backtest engine is **fully isolated** from live and simulation trading
(arch §5.1 "Backtest isolation"): it shares no state, memory, or resources with
the order path or the in-memory `SimulationStore`. Its only shared dependency is
the **read-only** `MarketDataService`, used to pull historical candles. Results
are written to their own `backtest_results` table (§5.6) and never touch the
order/simulation flow.

The engine is deterministic: identical inputs always produce identical output.
There is no LLM call, no news, and no live execution in this feature.

### Out of scope (deferred)

- **Kronos AI-signal replay** — replaying Insight forecasts over history is
  intentionally deferred; the current strategies are self-contained and
  require no ML gateway.
- Short/margin positions — strategies are **long-only**.
- Fees, slippage, and partial fills — the model is frictionless.

## Strategies

The `strategy_type` discriminates a validated config union.

| `strategy_type` | Meaning | Config fields |
| --- | --- | --- |
| `sma_crossover` | Fast/slow simple-moving-average crossover, long-only. Golden cross (fast crosses above slow) enters; death cross exits. | `fast_period`, `slow_period` (`fast_period < slow_period`) |
| `trailing_stop` | Enter long on the first candle; exit on a trailing-stop pullback. | `trailing_distance_pct` (0 < x ≤ 100) |
| `oco` | Enter long on the first candle; exit at take-profit or stop-loss (One-Cancels-Other). | `take_profit_pct`, `stop_loss_pct` |

`trailing_stop` and `oco` **reuse the Phase 3A bot primitives**
(`bot_engine.evaluate_trailing_stop` / `evaluate_oco`) by feeding each candle
close in as a tick, so the backtest exercises the exact logic the live Monitor
runs.

### Engine mechanics

- **Position sizing:** all-in. On entry, `quantity = capital / entry_price`;
  on exit, `capital = quantity * exit_price`.
- **Equity curve:** mark-to-market at every candle boundary
  (`cash + quantity * close`), so drawdown reflects unrealized swings.
- **Open positions at end of data** are force-closed at the last candle's close
  with `exit_reason = "end_of_data"` for a realized P/L.
- **Decimal math** throughout (no float drift on prices/quantities).

> **SMA warmup caveat:** a golden/death cross that coincides with the slow-SMA
> becoming defined (the first fully-warmed candle) is not detectable — there is
> no prior comparison point. Choose `limit` comfortably larger than
> `slow_period`.

## API Endpoints

All endpoints are registered under `/api/v1` and require Supabase JWT auth.
Results are strictly user-private (row-level security).

| Endpoint | Purpose |
| --- | --- |
| `POST /api/v1/backtest/run` | Run a strategy over history and persist the result |
| `GET /api/v1/backtest/results` | List the caller's runs (summaries, newest first) |
| `GET /api/v1/backtest/results/{result_id}` | Fetch one run (full trade log + equity curve) |

### Request contract — `POST /backtest/run`

```jsonc
{
  "symbol": "BTCUSDT",          // uppercase Binance spot symbol
  "interval": "1h",             // 1m | 5m | 15m | 1h | 4h | 1d
  "limit": 500,                 // candles, 10..1000
  "initial_capital": 10000.0,   // > 0
  "config": {                   // discriminated by "strategy"
    "strategy": "sma_crossover",
    "fast_period": 10,
    "slow_period": 30
  }
}
```

Config variants:

```jsonc
{ "strategy": "trailing_stop", "trailing_distance_pct": 5 }
{ "strategy": "oco", "take_profit_pct": 10, "stop_loss_pct": 5 }
```

### Response contract

`201 Created` returns the persisted result:

- `id`, `user_id`, `symbol`, `interval`, `strategy_type`
- `config` — the echoed strategy config
- `metrics` — `initial_capital`, `final_equity`, `total_return_pct`,
  `num_trades`, `win_rate_pct`, `max_drawdown_pct`, `best_trade_pct`,
  `worst_trade_pct`
- `trades[]` — `side`, `entry_time`, `entry_price`, `exit_time`, `exit_price`,
  `quantity`, `pnl`, `pnl_pct`, `exit_reason`
  (`take_profit` | `stop_loss` | `trailing_stop` | `signal_exit` | `end_of_data`)
- `equity_curve[]` — `timestamp`, `equity`
- `candles_evaluated`, `created_at`

`GET /backtest/results` returns lightweight summaries (metrics only, no trade
log or equity curve).

### Error contract

| Status | Cause |
| --- | --- |
| `422` | Invalid request (bad symbol/interval, `fast_period >= slow_period`, out-of-range values) |
| `503` | Historical candles unavailable (market/connector failure or insufficient data) |
| `404` | `result_id` does not exist or belongs to another user |

Prices, quantities, P/L, and equity are serialized as **decimal strings** to
preserve precision; percentages are numbers.

## Persistence

Migration [`src/db/009_backtest_results.sql`](../../../../src/db/009_backtest_results.sql)
creates `public.backtest_results`:

- `user_id` FK to `auth.users` (`on delete cascade`); rows always user-private.
- `config`, `metrics`, `trades`, `equity_curve` as `jsonb`.
- `strategy_type` CHECK constrained to the three supported strategies.
- Indexed on `(user_id, created_at desc)` and `(user_id, symbol, created_at desc)`.
- Row-level security: authenticated users may only `select` their own rows;
  writes are `service_role` only.

The migration must be applied to Supabase before the endpoints can persist.

## Implementation Modules

- `src/apps/agents/backtest_agent.py` — `BacktestAgent`, the pure engine.
- `src/apps/services/backtest_service.py` — candle load, run, persist; maps
  failures to `BacktestDataUnavailable` / `BacktestResultNotFound`.
- `src/apps/repositories/backtest_repository.py` — `backtest_results` access.
- `src/apps/api/routes/backtest.py` — the three endpoints.
- `src/apps/schemas/backtest.py` — request/result Pydantic contracts.

## Frontend

`src/web/src/features/backtest/` — a `/backtest` route (sidebar entry) with a
strategy-aware configuration form, metric tiles, an equity-curve chart
(lightweight-charts), a trade-log table, and a selectable run-history list.

## Test References

- `src/apps/tests/agents/test_backtest_agent.py` — per-strategy exits, warmup
  behavior, determinism, and metric scoring.
- `src/apps/tests/services/test_backtest_service.py` — persistence, user
  scoping, and error mapping with fake market/repository.
- `src/web/src/features/backtest/api.test.ts` — API parse round-trip.
- `src/web/src/features/backtest/components/backtest-form.test.tsx` — form
  validation.

Note: `src/apps/tests/services/test_bot_sandbox_execution.py::test_phase3a_does_not_add_db_migrations`
explicitly exempts `009_backtest_results.sql`; the backtest table is a separate
isolated feature whose `strategy_type` values legitimately include
`trailing_stop` / `oco`.
