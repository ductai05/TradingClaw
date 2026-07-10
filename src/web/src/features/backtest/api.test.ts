import { afterEach, describe, expect, it } from "vitest"

import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { listBacktestResults, runBacktest } from "./api"
import type { BacktestRequest } from "./types"

const resultDto = {
  id: "bt-1",
  user_id: "user-1",
  symbol: "BTCUSDT",
  interval: "1h",
  strategy_type: "oco",
  config: { strategy: "oco", take_profit_pct: 10, stop_loss_pct: 5 },
  metrics: {
    initial_capital: "10000",
    final_equity: "11000",
    total_return_pct: 10,
    num_trades: 1,
    win_rate_pct: 100,
    max_drawdown_pct: 0,
    best_trade_pct: 10,
    worst_trade_pct: 10,
  },
  trades: [
    {
      side: "long",
      entry_time: "2025-01-01T00:00:00+00:00",
      entry_price: "100",
      exit_time: "2025-01-01T02:00:00+00:00",
      exit_price: "110",
      quantity: "100",
      pnl: "1000",
      pnl_pct: 10,
      exit_reason: "take_profit",
    },
  ],
  equity_curve: [
    { timestamp: "2025-01-01T00:00:00+00:00", equity: "10000" },
    { timestamp: "2025-01-01T02:00:00+00:00", equity: "11000" },
  ],
  candles_evaluated: 3,
  created_at: "2025-01-01T02:00:00+00:00",
}

describe("backtest api", () => {
  afterEach(() => {
    restoreApiMock()
  })

  it("runs a backtest and parses the result", async () => {
    const seen: Array<{ url?: string; method?: string; body?: unknown }> = []
    installApiMock((config) => {
      seen.push({ url: config.url, method: config.method, body: config.data })
      return resultDto
    })

    const request: BacktestRequest = {
      symbol: "BTCUSDT",
      interval: "1h",
      limit: 500,
      initial_capital: 10000,
      config: { strategy: "oco", take_profit_pct: 10, stop_loss_pct: 5 },
    }
    const result = await runBacktest(request)

    expect(seen[0]?.url).toContain("/backtest/run")
    expect(seen[0]?.method).toBe("post")
    expect(result.symbol).toBe("BTCUSDT")
    expect(result.metrics.total_return_pct).toBe(10)
    expect(result.trades).toHaveLength(1)
  })

  it("lists backtest summaries", async () => {
    installApiMock(() => [
      {
        id: resultDto.id,
        symbol: resultDto.symbol,
        interval: resultDto.interval,
        strategy_type: resultDto.strategy_type,
        metrics: resultDto.metrics,
        candles_evaluated: resultDto.candles_evaluated,
        created_at: resultDto.created_at,
      },
    ])

    const summaries = await listBacktestResults()
    expect(summaries).toHaveLength(1)
    expect(summaries[0]?.symbol).toBe("BTCUSDT")
  })
})
