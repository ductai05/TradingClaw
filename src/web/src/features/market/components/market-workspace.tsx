import { useState } from "react"
import { useNavigate } from "react-router-dom"

import { AiSignalPanel } from "./ai-signal-panel"
import { CandlestickChart } from "./candlestick-chart"
import { PriceTickerBar } from "./price-ticker-bar"
import { SymbolInfoBar } from "./symbol-info-bar"
import { SymbolSearch } from "./symbol-search"
import { TimeframeSelector } from "./timeframe-selector"
import { WatchlistSidebar } from "./watchlist-sidebar"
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

  function handleSymbolSelect(nextSymbol: string) {
    addSymbol(nextSymbol)
    navigate(`/market/${nextSymbol}`)
  }

  return (
    <div className="grid min-w-0 gap-4 overflow-hidden">
      <PriceTickerBar symbols={symbols} />
      <div className="grid min-w-0 gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <WatchlistSidebar selectedSymbol={symbol} />
        <section className="grid min-w-0 gap-4">
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-semibold">{symbol}</h1>
              <SymbolInfoBar symbol={symbol} />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <SymbolSearch onSelect={handleSymbolSelect} />
              <TimeframeSelector value={timeframe} onChange={setTimeframe} />
            </div>
          </div>
          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <CandlestickChart symbol={symbol} timeframe={timeframe} />
            <AiSignalPanel symbol={symbol} />
          </div>
        </section>
      </div>
    </div>
  )
}
