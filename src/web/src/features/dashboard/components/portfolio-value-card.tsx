import { TrendingUp, Wallet } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { PortfolioValueSummary } from "../types"

interface PortfolioValueCardProps {
  summary?: PortfolioValueSummary
  loading?: boolean
}

export function PortfolioValueCard({ loading, summary }: PortfolioValueCardProps) {
  if (loading) {
    return (
      <Card>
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

  const portfolioValue = summary?.value ?? null
  const unavailable = portfolioValue === null
  const availableSummary = unavailable ? null : summary

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Wallet className="h-4 w-4 text-primary" />
          Portfolio Value
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {unavailable ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
            {summary?.unavailableReason ?? "Portfolio value is unavailable."}
          </div>
        ) : (
          <>
            <div className="flex items-end justify-between gap-3">
              <div className="text-3xl font-semibold tabular-nums">
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                }).format(portfolioValue)}
              </div>
              <div className="flex items-center gap-1 text-sm text-emerald-600">
                <TrendingUp className="h-4 w-4" />
                {availableSummary?.changePercent?.toFixed(1)}%
              </div>
            </div>
            <div className="flex h-12 items-end gap-1">
              {availableSummary?.trend.map((point) => (
                <div
                  key={point.label}
                  className="min-h-2 flex-1 rounded-sm bg-emerald-500/70"
                  style={{ height: `${Math.max(12, point.value)}%` }}
                />
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
