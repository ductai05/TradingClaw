import { useState } from "react"
import { useNavigate } from "react-router-dom"

import { AiSignalPanel } from "./ai-signal-panel"
import { CandlestickChart } from "./candlestick-chart"
import { PriceTickerBar } from "./price-ticker-bar"
import { SymbolInfoBar } from "./symbol-info-bar"
import { SymbolSearch } from "./symbol-search"
import { TimeframeSelector } from "./timeframe-selector"
import { WatchlistSidebar } from "./watchlist-sidebar"
import { useMarketStream } from "../hooks/use-market-stream"
import { useWatchlistStore } from "../stores/watchlist-store"
import type { Timeframe } from "../types"

interface MarketWorkspaceProps {
  symbol: string
}

export function MarketWorkspace({ symbol }: MarketWorkspaceProps) {
  const navigate = useNavigate()
  const [timeframe, setTimeframe] = useState<Timeframe>("1h")
  const addSymbol = useWatchlistStore((state) => state.addSymbol)
  const symbols = useWatchlistStore((state) => state.symbols)
  const selectedStream = useMarketStream(symbol)

  function handleSymbolSelect(nextSymbol: string) {
    addSymbol(nextSymbol)
    navigate(`/market/${nextSymbol}`)
  }

  return (
    <div className="glass-surface-subtle grid min-w-0 gap-4 overflow-hidden p-4 md:p-6">
      <PriceTickerBar symbols={symbols} />
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
        <WatchlistSidebar selectedSymbol={symbol} />
        <section className="grid min-w-0 gap-4">
          <div className="glass-surface flex flex-col gap-3 rounded-lg border-glass-border bg-card/70 p-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-semibold">{symbol}</h1>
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
          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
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
    </div>
  )
}
