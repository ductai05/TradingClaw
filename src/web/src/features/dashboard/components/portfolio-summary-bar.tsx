import { AlertTriangle, TrendingDown, TrendingUp, Wallet } from "lucide-react"

import { ProtectedWorkflowState } from "@/components/shared/protected-workflow-state"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import type { NormalizedApiError } from "@/lib/api-errors"
import { cn } from "@/lib/utils"
import { mapDashboardErrorStatus } from "../dashboard-api"
import type { PortfolioValueSummary } from "../types"

interface PortfolioSummaryBarProps {
  error?: NormalizedApiError | Error | null
  loading?: boolean
  onRetry?: () => void
  summary?: PortfolioValueSummary | null
  updatedAt?: string | null
}

function formatCurrency(value: number | null, baseCurrency?: string) {
  if (value === null) return "-"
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

function Sparkline({ points, baseCurrency }: { points: { label: string; value: number }[]; baseCurrency?: string }) {
  if (!points || points.length < 2) return null
  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1

  const width = 120
  const height = 30
  
  const svgPoints = points
    .map((p, idx) => {
      const x = (idx / (points.length - 1)) * width
      const y = height - ((p.value - min) / range) * (height - 6) - 3
      return `${x},${y}`
    })
    .join(" ")

  const isPositive = (points.at(-1)?.value ?? 0) >= (points.at(0)?.value ?? 0)
  const strokeColor = isPositive ? "stroke-emerald-500" : "stroke-rose-500"

  return (
    <svg className="h-8 w-28 overflow-visible" viewBox={`0 0 ${width} ${height}`}>
      <polyline
        fill="none"
        strokeWidth="1.5"
        className={strokeColor}
        points={svgPoints}
      />
      {points.map((p, idx) => {
        const x = (idx / (points.length - 1)) * width
        const y = height - ((p.value - min) / range) * (height - 6) - 3
        return (
          <circle
            key={idx}
            cx={x}
            cy={y}
            r="3"
            className="fill-primary stroke-background opacity-0 hover:opacity-100 cursor-pointer transition-opacity"
          >
            <title>{`Value: ${formatCurrency(p.value, baseCurrency)} at ${new Date(p.label).toLocaleString()}`}</title>
          </circle>
        )
      })}
    </svg>
  )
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
        <CardContent className="p-6 flex flex-col md:flex-row gap-6">
          <div className="w-full md:w-[220px] lg:w-[260px] shrink-0 space-y-2 border-r border-glass-border/30 pr-6">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex-1 space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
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

  const items = summary?.items ?? []
  if (items.length === 0) {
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

  // Calculate totals and overall percentage change
  const availableItems = items.filter(
    (item) => item.state === "available" && item.totalValue !== null
  )
  const totalValue = availableItems.reduce((sum, item) => sum + (item.totalValue ?? 0), 0)

  let overallChangePercent: number | null = null
  if (availableItems.length > 0) {
    let prevTotalValue = 0
    let hasValidPrev = false
    for (const item of availableItems) {
      const val = item.totalValue ?? 0
      const pct = item.changePercent ?? 0
      const prev = pct === -100 ? 0 : val / (1 + pct / 100)
      prevTotalValue += prev
      if (item.changePercent !== null) {
        hasValidPrev = true
      }
    }
    if (hasValidPrev && prevTotalValue > 0) {
      overallChangePercent = ((totalValue - prevTotalValue) / prevTotalValue) * 100
    }
  }

  return (
    <Card className="glass-surface-strong shadow-md overflow-hidden border-glass-border">
      <CardHeader className="pb-3 border-b border-glass-border/30">
        <CardTitle className="flex items-center justify-between text-sm font-semibold text-slate-300 uppercase tracking-wider">
          <span className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-primary" />
            Portfolio Summary
          </span>
          <span className="text-[10px] text-muted-foreground lowercase normal-case tracking-normal">
            {formatUpdatedAt(updatedAt)}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 md:p-6 flex flex-col md:flex-row gap-6 items-stretch">
        {/* Left Side: Overall Total & Trend */}
        <div className="w-full md:w-[220px] lg:w-[260px] shrink-0 flex flex-col justify-center border-b md:border-b-0 md:border-r border-glass-border/40 pb-4 md:pb-0 pr-0 md:pr-6">
          <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Total Value</span>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger
                aria-label="Combined value of all active credentials"
                className="mt-0.5 cursor-help text-left text-3xl font-extrabold tracking-tight text-foreground tabular-nums"
                type="button"
              >
                {formatCurrency(totalValue, "USD")}
              </TooltipTrigger>
              <TooltipContent className="bg-popover text-popover-foreground border border-border">
                Combined value of all active credentials
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {overallChangePercent !== null && (
            <div className="flex items-center gap-1.5 mt-2">
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 text-xs font-semibold px-2 py-0.5 rounded border",
                  overallChangePercent >= 0
                    ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/20"
                    : "text-rose-500 bg-rose-500/10 border-rose-500/20"
                )}
              >
                {overallChangePercent >= 0 ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {overallChangePercent >= 0 ? "+" : ""}
                {overallChangePercent.toFixed(2)}%
              </span>
              <span className="text-[10px] text-muted-foreground">Overall 24h PnL</span>
            </div>
          )}
        </div>

        {/* Right Side: Scrollable Table List */}
        <div className="flex-1 min-w-0 overflow-y-auto max-h-[160px] pr-1 custom-scrollbar-visible-hover">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-glass-border/30 text-muted-foreground/85 font-semibold uppercase tracking-wider sticky top-0 bg-background/90 backdrop-blur z-10">
                <th className="py-2 px-3 font-semibold text-[10px]">Credential</th>
                <th className="py-2 px-3 font-semibold text-[10px] text-center">State</th>
                <th className="py-2 px-3 font-semibold text-[10px]">Balance / Trend</th>
                <th className="py-2 px-3 font-semibold text-[10px]">24h Change</th>
                <th className="py-2 px-3 font-semibold text-[10px]">Chart</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const isPositive = (item.changePercent ?? 0) >= 0
                const state = item.state
                const absoluteChange = item.absoluteChange ?? null

                return (
                  <tr
                    key={item.exchange}
                    className="border-b border-glass-border/15 hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-2.5 px-3">
                      <span className="font-bold text-foreground block">{item.exchange}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {item.baseCurrency || "USD"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <Badge
                        variant={state === "available" ? "outline" : "secondary"}
                        className="capitalize text-[10px]"
                      >
                        {state}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3">
                      {state === "unavailable" ? (
                        <span className="text-muted-foreground">-</span>
                      ) : (
                        <>
                          <span className="font-semibold tabular-nums text-foreground block">
                            {formatCurrency(item.totalValue, item.baseCurrency)}
                          </span>
                          {item.changePercent !== null ? (
                            <span
                              className={cn(
                                "text-[10px] font-medium tabular-nums",
                                isPositive ? "text-emerald-500" : "text-rose-500"
                              )}
                            >
                              {isPositive ? "+" : ""}
                              {item.changePercent.toFixed(2)}%
                            </span>
                          ) : (
                            <span className="text-[10px] text-muted-foreground block">
                              Change unavailable
                            </span>
                          )}
                        </>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {state === "unavailable" ? (
                        <span className="text-muted-foreground">-</span>
                      ) : absoluteChange !== null ? (
                        <span
                          className={cn(
                            "font-medium tabular-nums",
                            isPositive ? "text-emerald-500" : "text-rose-500"
                          )}
                        >
                          {isPositive ? "+" : ""}
                          {formatCurrency(absoluteChange, item.baseCurrency)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {state === "unavailable" || !item.trend || item.trend.length < 2 ? (
                        <span className="text-muted-foreground text-[10px] italic">Unavailable</span>
                      ) : (
                        <Sparkline points={item.trend} baseCurrency={item.baseCurrency} />
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
