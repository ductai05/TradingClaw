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
    <svg className="h-8 w-full max-w-[100px] md:max-w-[120px] overflow-visible" viewBox={`0 0 ${width} ${height}`}>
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

/** Humanize an exchange_name slug, e.g. "binance_testnet" → "Binance Testnet" */
function humanizeExchange(exchangeName: string): string {
  return exchangeName
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
}

/** Format a credential as "[Exchange] Key Label" or fall back to humanized exchange name */
function formatCredentialName(exchange: string, keyLabel?: string | null): string {
  const humanized = humanizeExchange(exchange)
  if (keyLabel) {
    return `[${humanized}] ${keyLabel}`
  }
  return humanized
}

function isCredentialNotFoundError(err: unknown): boolean {
  if (!err) return false
  const errorObj = err as Record<string, unknown>
  if ("status" in errorObj && errorObj.status === 404) return true
  const msg = String(errorObj.message || "").toLowerCase()
  return msg.includes("not found") || msg.includes("credential") || msg.includes("not configured")
}

export function PortfolioSummaryBar({
  error: rawError,
  loading,
  onRetry,
  summary,
  updatedAt,
}: PortfolioSummaryBarProps) {
  const msg = (summary?.message || summary?.unavailableReason || "").toLowerCase()
  const isNoCredential =
    isCredentialNotFoundError(rawError) ||
    (!summary?.items?.length &&
      (msg.includes("credential") || msg.includes("configured")))

  const error = isNoCredential ? null : rawError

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
  if (items.length === 0 && !isNoCredential) {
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

  // Calculate totals and overall percentage change using any item that has a total value
  const itemsWithValues = items.filter(
    (item) => item.totalValue !== null
  )
  const totalValue = itemsWithValues.reduce((sum, item) => sum + (item.totalValue ?? 0), 0)

  let overallChangePercent: number | null = null
  if (itemsWithValues.length > 0) {
    let prevTotalValue = 0
    let hasValidPrev = false
    for (const item of itemsWithValues) {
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

  // Pad the items list so that we always display at least 3 rows
  const paddedItems = [...items]
  while (paddedItems.length < 3) {
    paddedItems.push({
      exchange: "-",
      state: "unavailable",
      keyLabel: null,
      baseCurrency: "",
      totalValue: null,
      absoluteChange: null,
      changePercent: null,
      trend: [],
    })
  }

  return (
    <Card className="glass-surface-strong shadow-md overflow-hidden border-glass-border py-0 gap-0">
      <CardHeader className="pt-4 pb-3 border-b border-glass-border/30">
        <CardTitle className="flex items-center justify-between text-sm font-semibold text-slate-300 uppercase tracking-wider">
          <span className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-primary" />
            Portfolio Summary
          </span>
          <div className="flex items-center gap-2">
            {summary?.state && (
              <Badge variant={summary.state === "stale" ? "secondary" : "outline"} className="capitalize text-[10px]">
                {summary.state}
              </Badge>
            )}
            <span className="text-[10px] text-muted-foreground lowercase normal-case tracking-normal">
              {formatUpdatedAt(updatedAt)}
            </span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0 grid grid-cols-1 lg:grid-cols-[calc(25%_+_0.25rem)_1fr] items-stretch">
        {/* Left Side: Overall Total & Trend */}
        <div className="border-b lg:border-b-0 lg:border-r border-glass-border/40 p-6 flex flex-col justify-center">
          <span className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Total Value</span>
          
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

          {overallChangePercent !== null ? (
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
          ) : (
            <div className="flex items-center gap-1.5 mt-2">
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold px-2 py-0.5 rounded border text-muted-foreground bg-muted/10 border-border/20">
                Change unavailable
              </span>
            </div>
          )}
        </div>

        {/* Right Side: Scrollable Table List, fixed height to show exactly 3 rows of 48px each + 32px header = 176px */}
        <div className="min-w-0 overflow-y-auto h-[176px] custom-scrollbar-visible-hover">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-glass-border text-muted-foreground font-medium uppercase tracking-wider bg-card sticky top-0 z-10">
                <th className="py-2.5 px-3 w-[25%]">Credential</th>
                <th className="py-2.5 px-3 text-center w-[12%]">State</th>
                <th className="py-2.5 px-3 w-[18%]">Balance</th>
                <th className="py-2.5 px-3 w-[20%]">24h Change</th>
                <th className="py-2.5 px-3 w-[25%]">Chart</th>
              </tr>
            </thead>
            <tbody>
              {paddedItems.map((item, index) => {
                const isDummy = !item.exchange || item.exchange === "-"
                const isPositive = (item.changePercent ?? 0) >= 0
                const state = item.state
                const absoluteChange = item.absoluteChange ?? null

                return (
                  <tr
                    key={isDummy ? `dummy-${index}` : item.exchange}
                    className="border-b border-glass-border/15 hover:bg-muted/30 transition-colors h-[48px]"
                  >
                    <td className="py-2 px-3">
                      {isDummy ? (
                        <span className="text-muted-foreground">-</span>
                      ) : (
                        <span className="font-bold text-foreground block">{formatCredentialName(item.exchange, item.keyLabel)}</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-center">
                      {isDummy ? (
                        <span className="text-muted-foreground">-</span>
                      ) : (
                        <Badge
                          variant="outline"
                          className={cn(
                            "capitalize text-[10px]",
                            state === "available"
                              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                              : ""
                          )}
                        >
                          {state === "available" ? "connected" : state}
                        </Badge>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      {isDummy ? (
                        <span className="text-muted-foreground">-</span>
                      ) : item.totalValue !== null ? (
                        <>
                          <span className={cn(
                            "font-semibold tabular-nums block",
                            state === "unavailable" ? "text-muted-foreground/70" : "text-foreground"
                          )}>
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
                              -
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      {isDummy ? (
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
                    <td className="py-2 px-3">
                      {isDummy ? (
                        <span className="text-muted-foreground">-</span>
                      ) : item.trend && item.trend.length >= 2 ? (
                        <Sparkline points={item.trend} baseCurrency={item.baseCurrency} />
                      ) : (
                        <span className="text-muted-foreground">-</span>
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
