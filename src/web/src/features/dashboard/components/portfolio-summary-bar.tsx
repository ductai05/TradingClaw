import { AlertTriangle, TrendingUp, Wallet } from "lucide-react"

import { ProtectedWorkflowState } from "@/components/shared/protected-workflow-state"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { NormalizedApiError } from "@/lib/api-errors"
import { mapDashboardErrorStatus } from "../dashboard-api"
import type { PortfolioValueSummary } from "../types"

interface PortfolioSummaryBarProps {
  error?: NormalizedApiError | Error | null
  loading?: boolean
  onRetry?: () => void
  summary?: PortfolioValueSummary | null
  updatedAt?: string | null
}

function formatCurrency(value: number, baseCurrency?: string) {
  if (baseCurrency && baseCurrency !== "USD") {
    return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value)} ${baseCurrency}`
  }
  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

function formatUpdatedAt(updatedAt?: string | null) {
  if (!updatedAt) return "Updated when backend data is available"
  return `Updated ${new Date(updatedAt).toLocaleString()}`
}

export function PortfolioSummaryBar({
  error,
  loading,
  onRetry,
  summary,
  updatedAt,
}: PortfolioSummaryBarProps) {
  if (loading) {
    return (
      <Card className="glass-surface-strong">
        <CardHeader>
          <Skeleton className="h-4 w-40" />
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-[1fr_220px]">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (error) {
    const status = mapDashboardErrorStatus(error)
    return (
      <ProtectedWorkflowState
        description={error.message}
        onRetry={status === "network-error" ? onRetry : undefined}
        status={status === "loading" || status === "ready" ? "error" : status}
        title={
          status === "unauthorized"
            ? "Dashboard requires authentication"
            : "Portfolio summary unavailable"
        }
      />
    )
  }

  const portfolioValue = summary?.value ?? null
  if (portfolioValue === null) {
    return (
      <Card className="glass-surface-strong">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Wallet className="h-4 w-4 text-primary" />
            Portfolio Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
          <div className="flex items-start gap-3 rounded-md border border-dashed border-border bg-muted/30 p-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium">Portfolio value unavailable</p>
              <p className="text-sm text-muted-foreground">
                {summary?.unavailableReason ??
                  "Portfolio snapshots are unavailable until the backend writer produces user-owned values."}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="w-fit justify-self-start md:justify-self-end">
            {summary?.state ?? "unavailable"}
          </Badge>
        </CardContent>
      </Card>
    )
  }

  const positive = (summary?.changePercent ?? 0) >= 0
  const state = summary?.state ?? "available"

  return (
    <Card className="glass-surface-strong">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Wallet className="h-4 w-4 text-primary" />
          Portfolio Summary
        </CardTitle>
        <Badge variant={state === "stale" ? "secondary" : "outline"}>{state}</Badge>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <div className="space-y-1">
          <div className="text-3xl font-semibold tabular-nums sm:text-4xl">
            {formatCurrency(portfolioValue, summary?.baseCurrency)}
          </div>
          <p className="text-xs text-muted-foreground">
            {formatUpdatedAt(updatedAt ?? summary?.lastUpdatedAt)}
          </p>
        </div>
        <div
          className={
            positive
              ? "flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-300"
              : "flex items-center gap-2 text-sm font-medium text-rose-600 dark:text-rose-300"
          }
        >
          <TrendingUp className="h-4 w-4" aria-hidden="true" />
          {summary?.changePercent === null ? "Change unavailable" : `${summary?.changePercent?.toFixed(1)}%`}
        </div>
      </CardContent>
    </Card>
  )
}
