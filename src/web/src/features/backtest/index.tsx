import { useState } from "react"
import { PageHeader } from "@/components/shared/page-header"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/shared/empty-state"
import { FlaskConical } from "lucide-react"
import { BacktestForm } from "./components/backtest-form"
import { BacktestMetricsPanel } from "./components/backtest-metrics"
import { EquityCurveChart } from "./components/equity-curve-chart"
import { TradeLogTable } from "./components/trade-log-table"
import { BacktestHistory } from "./components/backtest-history"
import { useBacktestResult, useBacktestResults, useRunBacktest } from "./use-backtest"
import { STRATEGY_LABELS, type BacktestResult } from "./types"

export default function Backtest() {
  const runBacktest = useRunBacktest()
  const history = useBacktestResults()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selectedResult = useBacktestResult(selectedId)

  // Prefer the just-run result; otherwise show the selected history run.
  const active: BacktestResult | undefined = runBacktest.data ?? selectedResult.data

  return (
    <div className="space-y-6 pb-4">
      <PageHeader
        title="Backtest"
        subtitle="Replay a strategy over historical market data to validate signals without real money."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <BacktestForm
            onRun={(request) =>
              runBacktest.mutate(request, {
                onSuccess: (result) => setSelectedId(result.id),
              })
            }
            isRunning={runBacktest.isPending}
          />
          <BacktestHistory
            results={history.data ?? []}
            isLoading={history.isLoading}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>

        <div className="space-y-6 lg:col-span-2">
          {active ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">{active.symbol}</h2>
                <Badge variant="outline">{STRATEGY_LABELS[active.strategy_type]}</Badge>
                <Badge variant="secondary">{active.interval}</Badge>
                <span className="text-xs text-muted-foreground">
                  {active.candles_evaluated} candles evaluated
                </span>
              </div>
              <BacktestMetricsPanel metrics={active.metrics} />
              <EquityCurveChart data={active.equity_curve} />
              <TradeLogTable trades={active.trades} />
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-glass-border">
              <EmptyState
                icon={FlaskConical}
                title="No backtest selected"
                description="Configure a strategy and run a backtest, or pick a past run from the history."
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
