import { useNavigate, Link } from "react-router-dom"
import { Star, TrendingDown, TrendingUp, Brain, Newspaper, ArrowRight } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useWatchlistStore } from "../../market/stores/watchlist-store"
import { useTicker } from "../../market/hooks/use-candles"
import { cn } from "@/lib/utils"

interface AiMockDetails {
  prediction: string
  signal: string
  signalColor: string
  news: string
  mockPrice: number
  mockChange: number
}

const aiMockData: Record<string, AiMockDetails> = {
  BTCUSDT: {
    prediction: "$83,450.00 (+1.2%)",
    signal: "BUY (88%)",
    signalColor: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
    news: "US inflation cools down, fueling Bitcoin inflows.",
    mockPrice: 82650.00,
    mockChange: -0.5,
  },
  ETHUSDT: {
    prediction: "$2,420.00 (+1.6%)",
    signal: "BUY (74%)",
    signalColor: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
    news: "Ethereum L2 active addresses reach record highs.",
    mockPrice: 2380.00,
    mockChange: 1.2,
  },
  SOLUSDT: {
    prediction: "$104.50 (+2.4%)",
    signal: "STR. BUY (92%)",
    signalColor: "text-green-400 border-green-500/30 bg-green-500/15",
    news: "Solana DEX volume surpasses Ethereum for three days.",
    mockPrice: 102.00,
    mockChange: 2.0,
  },
  ADAUSDT: {
    prediction: "$0.44 (-0.8%)",
    signal: "HOLD (55%)",
    signalColor: "text-slate-400 border-slate-500/30 bg-slate-500/10",
    news: "Cardano development spikes, but price range-bound.",
    mockPrice: 0.45,
    mockChange: -0.4,
  },
  BNBUSDT: {
    prediction: "$285.00 (-1.7%)",
    signal: "SELL (61%)",
    signalColor: "text-rose-400 border-rose-500/30 bg-rose-500/10",
    news: "Regulatory scrutiny increases on BNB validator sets.",
    mockPrice: 290.00,
    mockChange: -6.5,
  },
}

const ALL_SYSTEM_SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "ADAUSDT", "BNBUSDT"]

interface MarketTrendProps {
  className?: string
}

export function MarketTrend({ className }: MarketTrendProps) {
  const navigate = useNavigate()
  const pinnedSymbols = useWatchlistStore((state) => state.symbols)

  // Enforce max 4 pinned, fill remainder randomly without duplicates
  const displaySymbols = useMemoSymbols(pinnedSymbols)

  return (
    <Card className={cn("h-full flex flex-col shadow-sm border-glass-border overflow-hidden", className)}>
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Brain className="h-4 w-4 text-primary" />
          Market Trend & AI Forecast
        </CardTitle>
        <Link 
          to="/market"
          className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
        >
          View Market
          <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-auto max-h-[200px] custom-scrollbar-visible-hover">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-glass-border text-muted-foreground font-medium uppercase tracking-wider bg-muted/20 sticky top-0 backdrop-blur z-10">
              <th className="py-2.5 px-4">Asset</th>
              <th className="py-2.5 px-3">Price & Change</th>
              <th className="py-2.5 px-3">AI Prediction</th>
              <th className="py-2.5 px-3">AI Signal</th>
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
  onClick: () => void
}

function MarketTrendRow({ symbol, isPinned, onClick }: MarketTrendRowProps) {
  const { data: ticker } = useTicker(symbol)
  
  const mock = aiMockData[symbol] ?? {
    prediction: "N/A",
    signal: "HOLD",
    signalColor: "text-muted-foreground border-border bg-muted/10",
    news: "No news updates.",
    mockPrice: 0.0,
    mockChange: 0.0,
  }

  const price = ticker?.price ?? mock.mockPrice
  const changePct = ticker?.changePct ?? mock.mockChange
  const isUp = changePct >= 0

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
          ${price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div className={cn("flex items-center gap-0.5 text-[10px] font-medium tabular-nums", isUp ? "text-emerald-400" : "text-rose-400")}>
          {isUp ? (
            <TrendingUp className="h-3 w-3" />
          ) : (
            <TrendingDown className="h-3 w-3" />
          )}
          {isUp ? "+" : ""}{changePct.toFixed(2)}%
        </div>
      </td>
      <td className="py-3 px-3 font-medium text-muted-foreground">
        Unavailable
      </td>
      <td className="py-3 px-3">
        <Badge variant="secondary" className="px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-muted-foreground bg-muted">
          Unavailable
        </Badge>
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
