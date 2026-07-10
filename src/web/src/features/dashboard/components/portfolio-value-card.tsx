import { Wallet } from "lucide-react"

import { ProtectedWorkflowState } from "@/components/shared/protected-workflow-state"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import type { NormalizedApiError } from "@/lib/api-errors"
import { mapDashboardErrorStatus } from "../dashboard-api"
import type { PortfolioValueSummary, PortfolioTrendPoint } from "../types"
import type { SandboxBalance } from "../../market/types"
import { cn } from "@/lib/utils"

import { AssetAllocationChart } from "./asset-allocation-chart"

interface PortfolioValueCardProps {
  error?: NormalizedApiError | Error | null
  loading?: boolean
  portfolioError?: NormalizedApiError | Error | null
  portfolioHistoryError?: NormalizedApiError | Error | null
  balancesError?: NormalizedApiError | Error | null
  portfolioLoading?: boolean
  portfolioHistoryLoading?: boolean
  balancesLoading?: boolean
  portfolioSummary?: PortfolioValueSummary | null
  portfolioHistory?: PortfolioValueSummary | null
  balances?: SandboxBalance[] | null
  summary?: PortfolioValueSummary | null
  onRetry?: () => void
}

function formatCurrency(value: number | null, decimals = 0) {
  if (value === null) return "-"
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: decimals,
  }).format(value)
}

function isCredentialNotFoundError(err: unknown): boolean {
  if (!err) return false
  const errorObj = err as Record<string, unknown>
  if ("status" in errorObj && errorObj.status === 404) return true
  const msg = String(errorObj.message || "").toLowerCase()
  return msg.includes("not found") || msg.includes("credential") || msg.includes("not configured")
}

function PortfolioSparkline({ trend }: { trend?: PortfolioTrendPoint[] }) {
  if (!trend || trend.length < 2) {
    return <span className="text-muted-foreground text-[10px]">-</span>
  }
  const values = trend.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1

  const width = 80
  const height = 24

  const svgPoints = trend
    .map((p, idx) => {
      const x = (idx / (trend.length - 1)) * width
      const y = height - ((p.value - min) / range) * (height - 4) - 2
      return `${x},${y}`
    })
    .join(" ")

  const isPositive = (trend.at(-1)?.value ?? 0) >= (trend.at(0)?.value ?? 0)
  const strokeColor = isPositive ? "stroke-emerald-500" : "stroke-rose-500"

  return (
    <svg className="h-6 w-[80px] overflow-visible" viewBox={`0 0 ${width} ${height}`}>
      <polyline
        fill="none"
        strokeWidth="1.5"
        className={strokeColor}
        points={svgPoints}
      />
    </svg>
  )
}

export function PortfolioValueCard({
  error: legacyError,
  loading: legacyLoading,
  portfolioError,
  portfolioHistoryError,
  balancesError,
  portfolioLoading,
  portfolioHistoryLoading,
  balancesLoading,
  portfolioSummary,
  portfolioHistory,
  balances,
  summary: legacySummary,
  onRetry,
}: PortfolioValueCardProps) {
  const loading = legacyLoading || portfolioLoading || portfolioHistoryLoading || balancesLoading
  
  const msg = (portfolioSummary?.message || portfolioSummary?.unavailableReason || "").toLowerCase()
  const isNoCredential =
    isCredentialNotFoundError(portfolioError) ||
    isCredentialNotFoundError(balancesError) ||
    isCredentialNotFoundError(legacyError) ||
    (!portfolioSummary?.items?.length &&
      (msg.includes("credential") || msg.includes("configured")))

  const error = isNoCredential
    ? null
    : (legacyError || portfolioError || portfolioHistoryError || balancesError)

  if (loading) {
    return (
      <Card className="min-h-full">
        <CardHeader>
          <Skeleton className="h-4 w-36" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-16 w-full" />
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
        title="Portfolio value unavailable"
      />
    )
  }

  const items = portfolioSummary?.items ?? legacySummary?.items ?? []
  const itemsWithValues = items.filter(
    (item) => item.totalValue !== null
  )
  const totalValue = itemsWithValues.reduce((sum, item) => sum + (item.totalValue ?? 0), 0)

  let overallChangePercent: number | null = null
  let totalAbsoluteChange: number | null = null
  if (itemsWithValues.length > 0) {
    let prevTotalValue = 0
    let hasValidPrev = false
    totalAbsoluteChange = 0
    for (const item of itemsWithValues) {
      const val = item.totalValue ?? 0
      const pct = item.changePercent ?? 0
      const prev = pct === -100 ? 0 : val / (1 + pct / 100)
      prevTotalValue += prev
      if (item.changePercent !== null) {
        hasValidPrev = true
      }
      if (item.absoluteChange !== null && item.absoluteChange !== undefined) {
        totalAbsoluteChange += item.absoluteChange
      }
    }
    if (hasValidPrev && prevTotalValue > 0) {
      overallChangePercent = ((totalValue - prevTotalValue) / prevTotalValue) * 100
    }
  }

  const usdtBalanceItem = balances?.find((b) => b.asset === "USDT")
  const usdtFree = usdtBalanceItem ? Number(usdtBalanceItem.free) : 0
  const usdtLocked = usdtBalanceItem ? Number(usdtBalanceItem.locked) : 0
  const usdtTotal = usdtFree + usdtLocked

  const unavailable = !isNoCredential && itemsWithValues.length === 0
  const portfolioState = portfolioSummary?.state ?? legacySummary?.state

  return (
    <Card className="h-full border-glass-border bg-card/60 backdrop-blur-md">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-300 uppercase tracking-wider">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-primary" />
            Portfolio Value
          </div>
          {portfolioState && portfolioState !== "available" && (
            <Badge variant="outline" className="capitalize border-amber-500/30 bg-amber-500/10 text-amber-500">
              {portfolioState}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {unavailable ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground space-y-1">
            <p className="text-sm font-medium text-foreground">Portfolio value unavailable</p>
            <p>
              {portfolioSummary?.unavailableReason ?? legacySummary?.unavailableReason ?? "Portfolio value is unavailable."}
            </p>
          </div>
        ) : (
          <>
            {/* Top Row: Total Assets Value + Pie Chart */}
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Total Assets Value</span>
                <div className="text-3xl font-extrabold tracking-tight text-foreground tabular-nums leading-none">
                  {formatCurrency(totalValue, 2)}
                </div>
              </div>
              {balances && balances.length > 0 && (
                <AssetAllocationChart balances={balances} />
              )}
            </div>

            {/* Bottom Row: USDT Balance Only + 24h Change & Sparkline */}
            <div className="grid grid-cols-2 gap-4 border-t border-glass-border/30 pt-3">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">USDT Balance Only</span>
                <div className="text-lg font-bold text-slate-100 tabular-nums">
                  {usdtTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs text-muted-foreground font-medium">USDT</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">24h Change</span>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col">
                    {totalAbsoluteChange !== null ? (
                      <span className={cn(
                        "text-base font-bold tabular-nums leading-none",
                        totalAbsoluteChange >= 0 ? "text-emerald-400" : "text-rose-400"
                      )}>
                        {totalAbsoluteChange >= 0 ? "+" : ""}{formatCurrency(totalAbsoluteChange, 2)}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-muted-foreground">-</span>
                    )}
                    {overallChangePercent !== null ? (
                      <span className={cn(
                        "text-[10px] font-semibold tabular-nums mt-0.5",
                        overallChangePercent >= 0 ? "text-emerald-400" : "text-rose-400"
                      )}>
                        ({overallChangePercent >= 0 ? "+" : ""}{overallChangePercent.toFixed(2)}%)
                      </span>
                    ) : null}
                  </div>
                  <div className="shrink-0">
                    <PortfolioSparkline trend={portfolioHistory?.trend} />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
