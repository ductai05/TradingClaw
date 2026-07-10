import { useMemo } from "react"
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

import { useProfile } from "../../profile/use-profile"
import { useNewsFeed } from "../hooks/use-news-feed"
import {
  useMlKronosForecastHistory,
  useMlIsolationForestAnomalyHistory,
} from "../../ml/hooks/use-ml"

import { useAssetSummaries } from "../../market/hooks/use-market-data"

const RISK_WEIGHTS: Record<string, [number, number, number]> = {
  low: [0.2, 0.5, 0.3],
  medium: [0.4, 0.3, 0.3],
  high: [0.6, 0.1, 0.3],
}

const ALL_SYSTEM_SYMBOLS = ["BNBUSDT", "BTCUSDT", "ETHUSDT", "LTCUSDT", "TRXUSDT", "XRPUSDT", "ADAUSDT"]

interface MarketTrendProps {
  className?: string
}

export function MarketTrend({ className }: MarketTrendProps) {
  const navigate = useNavigate()
  const pinnedSymbols = useWatchlistStore((state) => state.symbols)
  const { data: balances } = useSandboxBalances()
  const { data: assetQuery } = useAssetSummaries()

  // Dynamic system supported symbols, placing pinned ones first
  const displaySymbols = useMemo(() => {
    const backendSymbols = assetQuery?.assets && assetQuery.assets.length > 0
      ? assetQuery.assets.map((a) => a.symbol)
      : ALL_SYSTEM_SYMBOLS

    // Filter to only include allowed system symbols
    const supportedSymbols = backendSymbols.filter((symbol) =>
      ALL_SYSTEM_SYMBOLS.includes(symbol.toUpperCase())
    )

    const pinnedList = supportedSymbols.filter((s) => pinnedSymbols.includes(s))
    const remaining = supportedSymbols.filter((s) => !pinnedSymbols.includes(s))
    return [...pinnedList, ...remaining]
  }, [assetQuery, pinnedSymbols])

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
      <CardContent className="h-[185px] p-0 overflow-auto custom-scrollbar-fixed">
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


interface MarketTrendRowProps {
  symbol: string
  isPinned: boolean
  balances?: SandboxBalance[]
  onClick: () => void
}

function MarketTrendRow({ symbol, isPinned, balances, onClick }: MarketTrendRowProps) {
  const { data: ticker } = useTicker(symbol)
  const { data: trendData } = useDashboardMarketTrend(symbol, "1h", 24)
  const { data: profile } = useProfile()
  const articles = useNewsFeed()

  const { data: forecastHistory } = useMlKronosForecastHistory({ symbol, timeframe: "1h", limit: 1 })
  const { data: anomalyHistory } = useMlIsolationForestAnomalyHistory({ symbol, timeframe: "1h", limit: 1 })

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

  // 1. Prediction calculations (Kronos latest forecast close)
  const latestPersistedForecast = forecastHistory?.forecasts[0]?.forecastPoints?.filter(
    (p: { close: number | string | null }) => p.close !== null
  ).at(-1)
  const forecastClose = latestPersistedForecast ? Number(latestPersistedForecast.close) : null

  // 2. News sentiment calculation (FinBERT)
  const relevantNews = articles.filter((art) => art.mentionedAssets.includes(symbol))
  const latestArticle = relevantNews[0] || null

  let sentimentScore = 0
  if (latestArticle) {
    if (latestArticle.sentiment === "positive") sentimentScore = 1
    else if (latestArticle.sentiment === "negative") sentimentScore = -1
  }

  // 3. Composite Signal calculations
  const riskLevel = profile?.riskLevel ?? "medium"
  const [wK, wI, wF] = RISK_WEIGHTS[riskLevel] || RISK_WEIGHTS.medium

  let kronosScore = 0
  if (forecastClose !== null && price !== null) {
    kronosScore = forecastClose > price ? 1 : -1
  }

  const latestPersistedAnomaly = anomalyHistory?.anomalies[0]
  const anomalyScore = latestPersistedAnomaly ? (latestPersistedAnomaly.isAnomaly ? -1 : 1) : 1

  // Fallback: when FinBERT is unavailable, redistribute its weight proportionally
  const hasFinbert = latestArticle !== null && sentimentScore !== 0
  let effectiveWK = wK
  let effectiveWI = wI
  let effectiveWF = wF

  if (!hasFinbert) {
    const totalKI = wK + wI
    effectiveWK = totalKI > 0 ? wK / totalKI : 0.5
    effectiveWI = totalKI > 0 ? wI / totalKI : 0.5
    effectiveWF = 0
  }

  const compositeScore = (effectiveWK * kronosScore) + (effectiveWI * anomalyScore) + (effectiveWF * sentimentScore)

  let signalText = "Neutral"
  let signalColor = "text-muted-foreground bg-muted/40 border-muted-foreground/30"

  if (compositeScore > 0) {
    signalText = "Bullish"
    signalColor = "text-emerald-500 bg-emerald-500/10 border-emerald-500/30 dark:bg-emerald-500/5"
  } else if (compositeScore < 0) {
    signalText = "Bearish"
    signalColor = "text-rose-500 bg-rose-500/10 border-rose-500/30 dark:bg-rose-500/5"
  }

  const confidencePct = Math.round(Math.abs(compositeScore) * 100)
  const signalDisplay = `${signalText} (${confidencePct}%)`

  const hasData = forecastClose !== null || latestPersistedAnomaly !== undefined || latestArticle !== null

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
      <td className="py-3 px-3 font-semibold tabular-nums text-foreground">
        {forecastClose !== null ? `$${forecastClose.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "Unavailable"}
      </td>
      <td className="py-3 px-3">
        {hasData ? (
          <Badge variant="outline" className={cn("px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase shrink-0", signalColor)}>
            {signalDisplay}
          </Badge>
        ) : (
          <Badge variant="secondary" className="px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-muted-foreground bg-muted">
            Unavailable
          </Badge>
        )}
      </td>
      <td className="py-3 px-3">
        <Sparkline points={points} />
      </td>
      <td className="py-3 px-4 text-muted-foreground max-w-[280px] truncate hidden md:table-cell" title={latestArticle ? latestArticle.title : "News is unavailable."}>
        {latestArticle ? (
          <a
            href={latestArticle.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 hover:text-primary transition-colors text-xs text-foreground font-medium"
          >
            <Newspaper className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="truncate">{latestArticle.title}</span>
            <span className="text-[9px] text-muted-foreground shrink-0">({latestArticle.source})</span>
          </a>
        ) : (
          <span className="flex items-center gap-1.5 text-muted-foreground/50">
            <Newspaper className="h-3.5 w-3.5 shrink-0 text-muted-foreground/30" />
            Unavailable
          </span>
        )}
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
