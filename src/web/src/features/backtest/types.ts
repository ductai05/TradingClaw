import { z } from "zod"

export const BACKTEST_STRATEGIES = ["sma_crossover", "trailing_stop", "oco"] as const
export type BacktestStrategy = (typeof BACKTEST_STRATEGIES)[number]

export const SUPPORTED_INTERVALS = ["1m", "5m", "15m", "1h", "4h", "1d"] as const
export type BacktestInterval = (typeof SUPPORTED_INTERVALS)[number]

// --- Strategy configs -------------------------------------------------------

export const SmaCrossoverConfigSchema = z.object({
  strategy: z.literal("sma_crossover"),
  fast_period: z.number().int().min(1).max(500),
  slow_period: z.number().int().min(2).max(500),
})

export const TrailingStopConfigSchema = z.object({
  strategy: z.literal("trailing_stop"),
  trailing_distance_pct: z.number().gt(0).max(100),
})

export const OcoConfigSchema = z.object({
  strategy: z.literal("oco"),
  take_profit_pct: z.number().gt(0).max(1000),
  stop_loss_pct: z.number().gt(0).lt(100),
})

export const BacktestConfigSchema = z.discriminatedUnion("strategy", [
  SmaCrossoverConfigSchema,
  TrailingStopConfigSchema,
  OcoConfigSchema,
])
export type BacktestConfig = z.infer<typeof BacktestConfigSchema>

// --- Request ----------------------------------------------------------------

export const BacktestRequestSchema = z
  .object({
    symbol: z.string().min(1),
    interval: z.enum(SUPPORTED_INTERVALS),
    limit: z.number().int().min(10).max(1000),
    initial_capital: z.number().gt(0),
    config: BacktestConfigSchema,
  })
  .superRefine((value, ctx) => {
    if (
      value.config.strategy === "sma_crossover" &&
      value.config.fast_period >= value.config.slow_period
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "fast_period must be less than slow_period",
        path: ["config", "fast_period"],
      })
    }
  })
export type BacktestRequest = z.infer<typeof BacktestRequestSchema>

// --- Response ----------------------------------------------------------------

export const BacktestMetricsSchema = z.object({
  initial_capital: z.string(),
  final_equity: z.string(),
  total_return_pct: z.number(),
  num_trades: z.number(),
  win_rate_pct: z.number(),
  max_drawdown_pct: z.number(),
  best_trade_pct: z.number().nullable().optional(),
  worst_trade_pct: z.number().nullable().optional(),
})
export type BacktestMetrics = z.infer<typeof BacktestMetricsSchema>

export const BacktestTradeSchema = z.object({
  side: z.string(),
  entry_time: z.string(),
  entry_price: z.string(),
  exit_time: z.string(),
  exit_price: z.string(),
  quantity: z.string(),
  pnl: z.string(),
  pnl_pct: z.number(),
  exit_reason: z.string(),
})
export type BacktestTrade = z.infer<typeof BacktestTradeSchema>

export const EquityPointSchema = z.object({
  timestamp: z.string(),
  equity: z.string(),
})
export type EquityPoint = z.infer<typeof EquityPointSchema>

export const BacktestResultSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  symbol: z.string(),
  interval: z.string(),
  strategy_type: z.enum(BACKTEST_STRATEGIES),
  config: z.record(z.string(), z.unknown()),
  metrics: BacktestMetricsSchema,
  trades: z.array(BacktestTradeSchema),
  equity_curve: z.array(EquityPointSchema),
  candles_evaluated: z.number(),
  created_at: z.string(),
})
export type BacktestResult = z.infer<typeof BacktestResultSchema>

export const BacktestResultSummarySchema = z.object({
  id: z.string(),
  symbol: z.string(),
  interval: z.string(),
  strategy_type: z.enum(BACKTEST_STRATEGIES),
  metrics: BacktestMetricsSchema,
  candles_evaluated: z.number(),
  created_at: z.string(),
})
export type BacktestResultSummary = z.infer<typeof BacktestResultSummarySchema>

export const STRATEGY_LABELS: Record<BacktestStrategy, string> = {
  sma_crossover: "SMA Crossover",
  trailing_stop: "Trailing Stop",
  oco: "OCO (TP / SL)",
}
