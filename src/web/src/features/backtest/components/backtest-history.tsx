import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/shared/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { STRATEGY_LABELS, type BacktestResultSummary } from "../types"

interface BacktestHistoryProps {
  results: BacktestResultSummary[]
  isLoading?: boolean
  selectedId?: string | null
  onSelect: (id: string) => void
}

export function BacktestHistory({ results, isLoading, selectedId, onSelect }: BacktestHistoryProps) {
  return (
    <Card className="border-glass-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Run History</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          <>
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </>
        ) : results.length === 0 ? (
          <EmptyState title="No runs yet" description="Your backtests will appear here." />
        ) : (
          results.map((run) => {
            const positive = run.metrics.total_return_pct >= 0
            return (
              <button
                key={run.id}
                type="button"
                onClick={() => onSelect(run.id)}
                className={cn(
                  "w-full rounded-md border border-glass-border px-3 py-2 text-left transition-colors hover:bg-muted/60",
                  selectedId === run.id && "border-primary/40 bg-primary/5",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{run.symbol}</span>
                  <span className={cn("text-sm font-semibold tabular-nums", positive ? "text-emerald-500" : "text-red-500")}>
                    {positive ? "+" : ""}
                    {run.metrics.total_return_pct.toFixed(2)}%
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline" className="text-[10px]">
                    {STRATEGY_LABELS[run.strategy_type]}
                  </Badge>
                  <span>{run.interval}</span>
                  <span>· {run.metrics.num_trades} trades</span>
                </div>
              </button>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
