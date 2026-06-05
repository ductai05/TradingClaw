import { RefreshCw, WalletCards } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { getUtilizationTone, type LLMUsageSummary } from "../llm-api"

interface LLMUsageDashboardProps {
  onRefresh: () => Promise<void> | void
  refreshing?: boolean
  summary: LLMUsageSummary
}

const toneClassName = {
  green: "bg-emerald-500",
  red: "bg-red-500",
  yellow: "bg-yellow-400",
}

function currency(value: number) {
  return new Intl.NumberFormat("en-US", { currency: "USD", style: "currency" }).format(value)
}

function compact(value: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact" }).format(value)
}

export function LLMUsageDashboard({ onRefresh, refreshing = false, summary }: LLMUsageDashboardProps) {
  const utilization = Math.max(0, Math.min(100, summary.budgetUtilizationPercent))
  const tone = getUtilizationTone(utilization)

  return (
    <GlassSurface className="grid gap-4 p-4" variant="strong">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <WalletCards className="h-4 w-4 text-primary" aria-hidden="true" />
            Usage Dashboard
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Mock usage data from the planned `llm_token_logs` source until a read API exists.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => void onRefresh()} disabled={refreshing}>
          <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} aria-hidden="true" />
          Refresh usage
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Spent" value={currency(summary.totalSpentUsd)} />
        <MetricCard label="Remaining Budget" value={currency(summary.remainingBudgetUsd)} />
        <MetricCard label="Total Requests" value={compact(summary.totalRequests)} />
        <MetricCard label="Total Tokens" value={compact(summary.totalTokens)} />
      </div>

      <div className="grid gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-3">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-medium">Budget utilization</span>
          <span className="tabular-nums text-muted-foreground">{utilization}%</span>
        </div>
        <div
          aria-label="Budget utilization"
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={utilization}
          className="h-2 overflow-hidden rounded-full bg-muted"
          data-testid="llm-budget-utilization"
          data-utilization-tone={tone}
          role="progressbar"
        >
          <div className={cn("h-full rounded-full transition-all", toneClassName[tone])} style={{ width: `${utilization}%` }} />
        </div>
        <Badge variant="outline" className="w-fit capitalize">
          {summary.source} data
        </Badge>
      </div>
    </GlassSurface>
  )
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-2 text-lg font-semibold tabular-nums">{value}</div>
    </div>
  )
}
