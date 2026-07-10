import { TrendingDown, TrendingUp, Wallet } from "lucide-react"

import { ProtectedWorkflowState } from "@/components/shared/protected-workflow-state"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import type { NormalizedApiError } from "@/lib/api-errors"
import { mapDashboardErrorStatus } from "../dashboard-api"
import type { PortfolioValueSummary } from "../types"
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
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Total Assets Value</span>
              <div className="text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
                {formatCurrency(totalValue, 2)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-glass-border/30 pt-3">
              <div className="space-y-0.5">
                <span className="text-[9px] uppercase font-semibold text-muted-foreground block">24h Change (%)</span>
                {overallChangePercent !== null ? (
                  <span className={cn(
                    "inline-flex items-center gap-0.5 text-xs font-bold px-1.5 py-0.5 rounded border",
                    overallChangePercent >= 0
                      ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/20"
                      : "text-rose-500 bg-rose-500/10 border-rose-500/20"
                  )}>
                    {overallChangePercent >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {overallChangePercent >= 0 ? "+" : ""}{overallChangePercent.toFixed(2)}%
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-muted-foreground">Change unavailable</span>
                )}
              </div>

              <div className="space-y-0.5">
                <span className="text-[9px] uppercase font-semibold text-muted-foreground block">24h Change (USDT)</span>
                {totalAbsoluteChange !== null ? (
                  <span className={cn(
                    "text-xs font-bold",
                    totalAbsoluteChange >= 0 ? "text-emerald-400" : "text-rose-400"
                  )}>
                    {totalAbsoluteChange >= 0 ? "+" : ""}{formatCurrency(totalAbsoluteChange, 2)}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-muted-foreground">Change unavailable</span>
                )}
              </div>
            </div>

            <div className="border-t border-glass-border/30 pt-3 space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">USDT Balance Only</span>
              <div className="text-lg font-bold text-slate-100 tabular-nums">
                {usdtTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs text-muted-foreground font-medium">USDT</span>
              </div>
            </div>

            {balances && balances.length > 0 && (
              <AssetAllocationChart balances={balances} />
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
