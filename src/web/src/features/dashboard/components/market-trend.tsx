import { useNavigate, Link } from "react-router-dom"
import { Star, TrendingDown, TrendingUp, Brain, Newspaper, ArrowRight } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useWatchlistStore } from "../../market/stores/watchlist-store"
import { useTicker } from "../../market/hooks/use-candles"
import { useDashboardMarketTrend } from "../hooks/use-dashboard-data"
import { useSandboxBalances } from "../../market/hooks/use-sandbox"
import type { SandboxBalance } from "../../market/types"
import { cn } from "@/lib/utils"

const ALL_SYSTEM_SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "ADAUSDT", "BNBUSDT"]

interface MarketTrendProps {
  className?: string
}

export function MarketTrend({ className }: MarketTrendProps) {
  const navigate = useNavigate()
  const pinnedSymbols = useWatchlistStore((state) => state.symbols)
  const { data: balances } = useSandboxBalances()

  // Enforce max 4 pinned, fill remainder randomly without duplicates
  const displaySymbols = useMemoSymbols(pinnedSymbols)

  return (
    <Card className={cn("h-full flex flex-col shadow-sm border-glass-border overflow-hidden", className)}>
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Brain className="h-4 w-4 text-primary" />
          Market Trend
        </CardTitle>
        <Link
          to="/market"
          className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
        >
          View Market
          <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-auto max-h-[200px] custom-scrollbar-fixed">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-glass-border text-muted-foreground font-medium uppercase tracking-wider bg-card sticky top-0 z-10">
              <th className="py-2.5 px-4">Asset</th>
              <th className="py-2.5 px-3">Price</th>
              <th className="py-2.5 px-3">Balance</th>
              <th className="py-2.5 px-3">Prediction</th>
              <th className="py-2.5 px-3">Signal</th>
              <th className="py-2.5 px-3">Chart</th>
              <th className="py-2.5 px-4 hidden md:table-cell">Latest News</th>
            </tr>
          </thead>
          <tbody>
            {displaySymbols.map((symbol) => {
              const isPinned = pinnedSymbols.includes(symbol)
              return (
                <MarketTrendRow
                  key={symbol}
                  symbol={symbol}
                  isPinned={isPinned}
                  balances={balances}
                  onClick={() => navigate(`/market/${symbol}`)}
                />
              )
            })}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}

function useMemoSymbols(pinned: string[]) {
  // Stably collect all pinned assets, and fill in the rest from ALL_SYSTEM_SYMBOLS
  const pinnedList = pinned.filter((s) => ALL_SYSTEM_SYMBOLS.includes(s) || s.endsWith("USDT"))
  const remaining = ALL_SYSTEM_SYMBOLS.filter((s) => !pinnedList.includes(s))
  return [...pinnedList, ...remaining]
}

interface MarketTrendRowProps {
  symbol: string
  isPinned: boolean
  balances?: SandboxBalance[]
  onClick: () => void
}

function MarketTrendRow({ symbol, isPinned, balances, onClick }: MarketTrendRowProps) {
  const { data: ticker } = useTicker(symbol)
  const { data: trendData } = useDashboardMarketTrend(symbol, "1h", 24)

  const price = ticker?.price ?? null
  const changePct = ticker?.changePct ?? null
  const isUp = (changePct ?? 0) >= 0

  const candles = trendData?.candles ?? []
  const points = candles.map((c) => ({
    label: c.timestamp,
    value: c.close,
  }))

  const baseAsset = symbol.replace(/USDT$/i, "")
  const assetBalanceItem = balances?.find((b) => b.asset === baseAsset)
  const balanceVal = assetBalanceItem ? Number(assetBalanceItem.free) + Number(assetBalanceItem.locked) : null
  const formattedBalance = balanceVal !== null ? balanceVal.toLocaleString("en-US", { maximumFractionDigits: 6 }) : "-"

  return (
    <tr
      onClick={onClick}
      className="border-b border-glass-border/50 hover:bg-muted/45 cursor-pointer transition-colors"
    >
      <td className="py-3 px-4 font-semibold text-foreground flex items-center gap-1.5">
        <Star
          className={cn(
            "h-3.5 w-3.5 shrink-0",
            isPinned ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"
          )}
        />
        {symbol}
      </td>
      <td className="py-3 px-3">
        <div className="font-semibold tabular-nums text-foreground">
          {price === null ? "Waiting" : `$${price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
        </div>
        <div className={cn("flex items-center gap-0.5 text-[10px] font-medium tabular-nums", changePct === null ? "text-muted-foreground" : isUp ? "text-emerald-400" : "text-rose-400")}>
          {changePct === null ? null : isUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {changePct === null ? "--" : `${isUp ? "+" : ""}${changePct.toFixed(2)}%`}
        </div>
      </td>
      <td className="py-3 px-3 font-semibold tabular-nums text-foreground">
        {formattedBalance}
      </td>
      <td className="py-3 px-3 font-medium text-muted-foreground">
        Unavailable
      </td>
      <td className="py-3 px-3">
        <Badge variant="secondary" className="px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-muted-foreground bg-muted">
          Unavailable
        </Badge>
      </td>
      <td className="py-3 px-3">
        <Sparkline points={points} />
      </td>
      <td className="py-3 px-4 text-muted-foreground max-w-[200px] truncate hidden md:table-cell" title="News is unavailable.">
        <span className="flex items-center gap-1">
          <Newspaper className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
          Unavailable
        </span>
      </td>
    </tr>
  )
}

function Sparkline({ points }: { points: { label: string; value: number }[] }) {
  if (!points || points.length < 2) {
    return <span className="text-muted-foreground text-[10px]">-</span>
  }
  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1

  const width = 80
  const height = 24

  const svgPoints = points
    .map((p, idx) => {
      const x = (idx / (points.length - 1)) * width
      const y = height - ((p.value - min) / range) * (height - 4) - 2
      return `${x},${y}`
    })
    .join(" ")

  const isPositive = (points.at(-1)?.value ?? 0) >= (points.at(0)?.value ?? 0)
  const strokeColor = isPositive ? "stroke-emerald-500" : "stroke-rose-500"

  return (
    <svg className="h-6 w-20 overflow-visible" viewBox={`0 0 ${width} ${height}`}>
      <polyline
        fill="none"
        strokeWidth="1.5"
        className={strokeColor}
        points={svgPoints}
      />
    </svg>
  )
}
