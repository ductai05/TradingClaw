import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Star } from "lucide-react"

import { notifyWarning } from "@/components/shared/toast-events"
import { cn } from "@/lib/utils"
import { AiSignalPanel } from "./ai-signal-panel"
import { CandlestickChart } from "./candlestick-chart"
import { PriceTickerBar } from "./price-ticker-bar"
import { SymbolInfoBar } from "./symbol-info-bar"
import { SymbolSearch } from "./symbol-search"
import { TimeframeSelector } from "./timeframe-selector"
import { useMarketStream } from "../hooks/use-market-stream"
import { useWatchlistStore } from "../stores/watchlist-store"
import type { Timeframe } from "../types"

const ALL_SYSTEM_SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "ADAUSDT", "BNBUSDT"]

interface MarketWorkspaceProps {
  symbol: string
}

export function MarketWorkspace({ symbol }: MarketWorkspaceProps) {
  const navigate = useNavigate()
  const [timeframe, setTimeframe] = useState<Timeframe>("1h")
  const addSymbol = useWatchlistStore((state) => state.addSymbol)
  const removeSymbol = useWatchlistStore((state) => state.removeSymbol)
  const symbols = useWatchlistStore((state) => state.symbols)
  const selectedStream = useMarketStream(symbol)

  const isFavorite = symbols.includes(symbol)

  const handleToggleFavorite = () => {
    if (isFavorite) {
      removeSymbol(symbol)
    } else {
      if (symbols.length >= 4) {
        notifyWarning("Limit reached", "You can only pin up to 4 assets to favorites.")
      } else {
        addSymbol(symbol)
      }
    }
  }

  function handleSymbolSelect(nextSymbol: string) {
    navigate(`/market/${nextSymbol}`)
  }

  return (
    <div className="glass-surface-subtle grid min-w-0 gap-4 overflow-hidden p-4 md:p-6">
      <PriceTickerBar symbols={ALL_SYSTEM_SYMBOLS} />
      <section className="grid min-w-0 gap-4">
        <div className="glass-surface flex flex-col gap-3 rounded-lg border-glass-border bg-card/70 p-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold">{symbol}</h1>
              <button
                onClick={handleToggleFavorite}
                className="focus:outline-none transition-transform active:scale-90"
                aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                type="button"
              >
                <Star
                  className={cn(
                    "size-5 transition-colors",
                    isFavorite
                      ? "fill-amber-400 text-amber-400"
                      : "text-muted-foreground hover:text-amber-400"
                  )}
                />
              </button>
            </div>
            <SymbolInfoBar symbol={symbol} />
            <p className="mt-1 text-xs text-muted-foreground">
              Selected stream {selectedStream.status}
            </p>
          </div>
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
            <SymbolSearch onSelect={handleSymbolSelect} />
            <TimeframeSelector value={timeframe} onChange={setTimeframe} />
          </div>
        </div>
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <CandlestickChart
            onStreamRetry={selectedStream.retry}
            streamStatus={selectedStream.status}
            symbol={symbol}
            timeframe={timeframe}
          />
          <AiSignalPanel symbol={symbol} />
        </div>
      </section>
    </div>
  )
}
