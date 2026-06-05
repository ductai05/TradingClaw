import { ArrowDownRight, ArrowUpRight, CandlestickChart } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { MarketOverview } from "../types"

interface MarketOverviewCardProps {
  market?: MarketOverview
  loading?: boolean
}

function sparklinePath(points: number[]) {
  if (points.length === 0) return ""
  const min = Math.min(...points)
  const max = Math.max(...points)
  const spread = max - min || 1
  return points
    .map((point, index) => {
      const x = (index / Math.max(1, points.length - 1)) * 100
      const y = 36 - ((point - min) / spread) * 32
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`
    })
    .join(" ")
}

export function MarketOverviewCard({ loading, market }: MarketOverviewCardProps) {
  if (loading) {
    return (
      <Card className="min-h-full">
        <CardHeader>
          <Skeleton className="h-4 w-36" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (!market || market.state !== "ready") {
    return (
      <Card className="min-h-full">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <CandlestickChart className="h-4 w-4 text-primary" />
            Market Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Market overview is waiting for alert data.</p>
        </CardContent>
      </Card>
    )
  }

  const positive = (market.changePercent ?? 0) >= 0
  const TrendIcon = positive ? ArrowUpRight : ArrowDownRight

  return (
    <Card className="min-h-full">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <CandlestickChart className="h-4 w-4 text-primary" />
          {market.symbol}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div className="text-2xl font-semibold tabular-nums">{market.price}</div>
          <div
            className={
              positive
                ? "flex items-center gap-1 text-sm text-emerald-600 dark:text-emerald-300"
                : "flex items-center gap-1 text-sm text-rose-600 dark:text-rose-300"
            }
          >
            <TrendIcon className="h-4 w-4" aria-hidden="true" />
            {market.changePercent?.toFixed(1)}%
          </div>
        </div>
        <svg className="h-16 w-full overflow-visible" viewBox="0 0 100 40" aria-hidden="true">
          <path
            d={sparklinePath(market.points)}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            className={positive ? "text-emerald-500" : "text-rose-500"}
          />
        </svg>
      </CardContent>
    </Card>
  )
}
