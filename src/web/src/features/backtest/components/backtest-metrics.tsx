import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { BacktestMetrics } from "../types"

interface BacktestMetricsPanelProps {
  metrics: BacktestMetrics
}

function Tile({
  label,
  value,
  tone = "neutral",
}: {
  label: string
  value: string
  tone?: "neutral" | "positive" | "negative"
}) {
  return (
    <Card className="border-glass-border shadow-sm">
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p
          className={cn(
            "mt-1 text-lg font-semibold tabular-nums",
            tone === "positive" && "text-emerald-500",
            tone === "negative" && "text-red-500",
          )}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  )
}

function pct(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`
}

function money(value: string): string {
  const n = Number(value)
  return Number.isFinite(n) ? `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : value
}

export function BacktestMetricsPanel({ metrics }: BacktestMetricsPanelProps) {
  const returnTone = metrics.total_return_pct >= 0 ? "positive" : "negative"
  return (
    <div
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      data-testid="backtest-metrics"
    >
      <Tile label="Total Return" value={pct(metrics.total_return_pct)} tone={returnTone} />
      <Tile label="Final Equity" value={money(metrics.final_equity)} />
      <Tile label="Trades" value={String(metrics.num_trades)} />
      <Tile label="Win Rate" value={`${metrics.win_rate_pct.toFixed(1)}%`} />
      <Tile label="Max Drawdown" value={`-${metrics.max_drawdown_pct.toFixed(2)}%`} tone="negative" />
      <Tile
        label="Best / Worst"
        value={
          metrics.best_trade_pct != null && metrics.worst_trade_pct != null
            ? `${pct(metrics.best_trade_pct)} / ${pct(metrics.worst_trade_pct)}`
            : "—"
        }
      />
    </div>
  )
}
