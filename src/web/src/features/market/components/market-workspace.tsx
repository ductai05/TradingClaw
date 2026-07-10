import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { AlertTriangle, ChevronDown, Circle, Search, Star } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { notifyWarning } from "@/components/shared/toast-events"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { AiSignalPanel } from "./ai-signal-panel"
import { CandlestickChart } from "./candlestick-chart"
import { defaultSymbols, AssetLogo } from "./symbol-search"
import { TimeframeSelector } from "./timeframe-selector"
import { useMarketDataStatus, useMarketStream } from "../hooks/use-market-stream"
import {
  useOrderBook,
  useRecentTrades,
  useSelectedAssetSummary,
} from "../hooks/use-market-data"
import { useWatchlistStore } from "../stores/watchlist-store"
import { useMlSignal } from "../hooks/use-signal"
import { BotCreationWizard } from "../../bots/components/bot-creation-wizard"
import { MarketBotsPanel } from "./market-bots-panel"
import type {
  MarketAssetSummary,
  OrderBookLevel,
  RecentTrade,
  SymbolSearchItem,
  Timeframe,
} from "../types"

interface MarketWorkspaceProps {
  symbol: string
}

function formatPrice(value: number | null | undefined) {
  if (value === null || value === undefined) return "--"
  return `$${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
}

function formatDecimal(value: string | number | null | undefined, digits = 4) {
  const parsed = Number(value ?? 0)
  if (!Number.isFinite(parsed)) return "--"
  return parsed.toLocaleString("en-US", { maximumFractionDigits: digits })
}

function formatCompact(value: number | null | undefined) {
  if (value === null || value === undefined) return "--"
  return Intl.NumberFormat("en-US", {
    compactDisplay: "short",
    maximumFractionDigits: 2,
    notation: "compact",
  }).format(value)
}

function changeClass(value: number | null | undefined) {
  if (value === null || value === undefined) return "text-muted-foreground"
  return value >= 0 ? "text-emerald-400" : "text-rose-400"
}

function statusClass(status: string) {
  if (status === "open") return "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
  if (status === "connecting" || status === "stale") {
    return "bg-amber-500/10 text-amber-300 border-amber-500/30"
  }
  if (status === "error" || status === "closed" || status === "unauthorized") {
    return "bg-destructive/10 text-destructive border-destructive/30"
  }
  return "bg-muted/40 text-muted-foreground border-border"
}


function toSelectorItems(assets: MarketAssetSummary[] | undefined): SymbolSearchItem[] {
  const ALLOWED_SYSTEM_SYMBOLS = ["BNBUSDT", "BTCUSDT", "ETHUSDT", "LTCUSDT", "TRXUSDT", "XRPUSDT", "ADAUSDT"]
  if (!assets?.length) return defaultSymbols
  return assets
    .filter((asset) => ALLOWED_SYSTEM_SYMBOLS.includes(asset.symbol.toUpperCase()))
    .map((asset) => ({
      symbol: asset.symbol,
      baseAsset: asset.baseAsset,
      quoteAsset: asset.quoteAsset,
      name: asset.displayName,
      market: asset.provider,
      iconKey: asset.iconKey,
      lastPrice: asset.lastPrice,
      changePct: asset.changePct,
      volume24h: asset.volume24h,
      status: asset.status,
      fundingState: asset.funding.state,
    }))
}

function SelectedAssetHeader({
  asset,
  assetError,
  isFavorite,
  onSelect,
  onToggleFavorite,
  selectorItems,
  stream,
  symbol,
}: {
  asset: MarketAssetSummary | null
  assetError?: string | null
  isFavorite: boolean
  onSelect: (symbol: string) => void
  onToggleFavorite: () => void
  selectorItems: SymbolSearchItem[]
  stream: ReturnType<typeof useMarketStream>
  symbol: string
}) {
  const latestPrice = stream.ticker?.price ?? asset?.lastPrice ?? null
  const changePct = stream.ticker?.changePct ?? asset?.changePct ?? null
  const volume = stream.ticker?.volume ?? asset?.volume24h ?? null
  const fundingState = asset?.funding.state ?? "unsupported"

  const watchlistSymbols = useWatchlistStore((state) => state.symbols)
  const addSymbol = useWatchlistStore((state) => state.addSymbol)
  const removeSymbol = useWatchlistStore((state) => state.removeSymbol)

  const [leftOpen, setLeftOpen] = useState(false)
  const [leftQuery, setLeftQuery] = useState("")
  const leftDropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!leftOpen) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLeftOpen(false)
      }
    }
    function handlePointerDown(event: PointerEvent) {
      if (!leftDropdownRef.current?.contains(event.target as Node)) {
        const trigger = document.getElementById("left-symbol-trigger")
        if (!trigger?.contains(event.target as Node)) {
          setLeftOpen(false)
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    document.addEventListener("pointerdown", handlePointerDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.removeEventListener("pointerdown", handlePointerDown)
    }
  }, [leftOpen])

  const filteredItems = useMemo(() => {
    const normalized = leftQuery.trim().toLowerCase()
    if (!normalized) return selectorItems.slice(0, 10)
    return selectorItems.filter(
      (item) =>
        item.symbol.toLowerCase().includes(normalized) ||
        (item.name ?? item.baseAsset).toLowerCase().includes(normalized) ||
        item.baseAsset.toLowerCase().includes(normalized),
    )
  }, [leftQuery, selectorItems])

  return (
    <section className="relative z-20 grid gap-4 border-b border-border/70 bg-background/70 px-4 py-4 backdrop-blur md:px-5 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
      <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex min-w-0 items-start gap-3">
          {/* Clickable Left Asset Display */}
          <div
            id="left-symbol-trigger"
            className="group/trigger flex items-start gap-3 cursor-pointer rounded-lg p-1 hover:bg-white/[0.04] transition-colors"
            onClick={() => setLeftOpen((value) => !value)}
            role="button"
            aria-haspopup="dialog"
            aria-expanded={leftOpen}
            aria-label="Open asset selector"
          >
            <AssetLogo symbol={symbol} className="mt-1 h-11 w-11 border border-primary/25 bg-primary/10 text-sm font-semibold transition group-hover/trigger:border-primary/50 group-hover/trigger:bg-primary/20" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-xl font-semibold tracking-tight text-foreground transition group-hover/trigger:text-primary">{symbol}</h1>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover/trigger:text-foreground" />
              </div>
              <div className="mt-1">
                <Badge variant="outline" className={cn("capitalize text-[10px]", statusClass(stream.status))}>
                  <Circle className="h-1.5 w-1.5 fill-current mr-1" aria-hidden="true" />
                  stream {stream.status}
                </Badge>
              </div>
            </div>
          </div>

          {/* Favorite Star Button */}
          <div className="flex items-center mt-1">
            <Button
              aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
              className="h-8 w-8"
              type="button"
              variant="ghost"
              onClick={onToggleFavorite}
            >
              <Star
                className={cn(
                  "h-4 w-4",
                  isFavorite
                    ? "fill-amber-400 text-amber-400"
                    : "text-muted-foreground hover:text-amber-400",
                )}
                aria-hidden="true"
              />
            </Button>
          </div>

          {assetError && !leftOpen ? (
            <p className="absolute top-full left-0 mt-1 flex items-center gap-1 text-xs text-amber-300">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              {assetError}
            </p>
          ) : null}

          {/* Left Dropdown Popover */}
          {leftOpen && (
            <div
              ref={leftDropdownRef}
              className="absolute left-0 top-full z-30 mt-2 w-[min(92vw,460px)] rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-xl"
              role="dialog"
              aria-label="Asset selector"
            >
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  aria-label="Search symbols"
                  autoFocus
                  className="pl-9"
                  placeholder="Search supported assets"
                  value={leftQuery}
                  onChange={(event) => setLeftQuery(event.target.value)}
                />
              </div>

              {assetError ? (
                <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {assetError}
                </div>
              ) : null}

              <div className="mt-3 max-h-[360px] overflow-y-auto pr-1" role="listbox">
                {filteredItems.length === 0 ? (
                  <div className="px-3 py-5 text-center text-sm text-muted-foreground">
                    No symbols found.
                  </div>
                ) : (
                  filteredItems.map((item) => {
                    const active = item.symbol.toUpperCase() === symbol.toUpperCase()
                    const change = item.changePct ?? null
                    const isPinned = watchlistSymbols.includes(item.symbol)
                    return (
                      <div
                        key={item.symbol}
                        className={cn(
                          "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-muted/70 focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer",
                          active && "bg-primary/10",
                        )}
                        role="option"
                        aria-selected={active}
                        tabIndex={0}
                        onClick={() => {
                          onSelect(item.symbol)
                          setLeftQuery("")
                          setLeftOpen(false)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            onSelect(item.symbol)
                            setLeftQuery("")
                            setLeftOpen(false)
                          }
                        }}
                      >
                        <AssetLogo symbol={item.symbol} />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5">
                            <span className="block truncate text-sm font-medium text-foreground">{item.symbol}</span>
                            <Button
                              aria-label={isPinned ? "Remove from favorites" : "Add to favorites"}
                              className="h-5 w-5 p-0 hover:bg-white/10"
                              type="button"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation()
                                if (isPinned) {
                                  removeSymbol(item.symbol)
                                } else if (watchlistSymbols.length >= 4) {
                                  notifyWarning("Limit reached", "You can only pin up to 4 assets to favorites.")
                                } else {
                                  addSymbol(item.symbol)
                                }
                              }}
                            >
                              <Star
                                className={cn(
                                  "h-3.5 w-3.5",
                                  isPinned
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-muted-foreground hover:text-amber-400",
                                )}
                                aria-hidden="true"
                              />
                            </Button>
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {item.name ?? item.baseAsset}
                          </span>
                          <span className="mt-1 block text-[11px] text-muted-foreground">
                            Funding {item.fundingState ?? "unsupported"}
                          </span>
                        </span>
                        <span className="text-right">
                          <span className="block text-sm font-medium tabular-nums text-foreground">
                            {item.lastPrice !== null && item.lastPrice !== undefined ? `$${item.lastPrice.toLocaleString("en-US", { maximumFractionDigits: 2 })}` : "Waiting"}
                          </span>
                          <span
                            className={cn(
                              "block text-xs font-medium tabular-nums",
                              change === null
                                ? "text-muted-foreground"
                                : change >= 0
                                  ? "text-emerald-400"
                                  : "text-rose-400",
                            )}
                          >
                            {change !== null ? `${change >= 0 ? "+" : ""}${change.toFixed(2)}%` : "--"}
                          </span>
                        </span>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-3 text-sm sm:grid-cols-4 lg:flex lg:flex-wrap lg:items-center">
          <Metric label="Last price" value={formatPrice(latestPrice)} />
          <Metric
            label="24h change"
            value={`${changePct && changePct > 0 ? "+" : ""}${changePct?.toFixed(2) ?? "--"}%`}
            valueClassName={changeClass(changePct)}
          />
          <Metric label="24h volume" value={formatCompact(volume)} />
          <Metric
            label="Funding"
            value={fundingState}
            valueClassName={fundingState === "unsupported" ? "text-muted-foreground" : "text-amber-300"}
          />
        </div>
      </div>

    </section>
  )
}

function Metric({
  label,
  value,
  valueClassName,
}: {
  label: string
  value: string
  valueClassName?: string
}) {
  return (
    <span className="rounded-lg border border-border/60 bg-card/40 px-3 py-2">
      <span className="block text-[11px] uppercase text-muted-foreground">{label}</span>
      <span className={cn("mt-1 block text-sm font-semibold tabular-nums", valueClassName)}>
        {value}
      </span>
    </span>
  )
}

function OrderBookPanel({
  asks,
  bids,
  error,
  isLoading,
}: {
  asks: OrderBookLevel[]
  bids: OrderBookLevel[]
  error?: string | null
  isLoading?: boolean
}) {
  return (
    <section className="min-h-[260px] rounded-lg border border-border/70 bg-card/50 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Order book</h2>
        <Badge variant="outline" className="text-[10px] uppercase text-muted-foreground">
          read only
        </Badge>
      </div>
      {isLoading ? <ContextState text="Loading order book..." /> : null}
      {error ? <ContextState text={error} tone="error" /> : null}
      {!isLoading && !error ? (
        <div className="grid gap-2">
          <OrderBookSide levels={asks.slice(0, 6).reverse()} side="ask" />
          <div className="h-px bg-border/70" />
          <OrderBookSide levels={bids.slice(0, 6)} side="bid" />
        </div>
      ) : null}
    </section>
  )
}

function OrderBookSide({ levels, side }: { levels: OrderBookLevel[]; side: "ask" | "bid" }) {
  if (!levels.length) return <ContextState text="No depth available." />
  return (
    <div className="grid gap-1">
      {levels.map((level) => (
        <div
          key={`${side}-${level.price}-${level.quantity}`}
          className="grid grid-cols-2 gap-3 text-xs tabular-nums"
        >
          <span className={side === "ask" ? "text-rose-400" : "text-emerald-400"}>
            {formatDecimal(level.price, 2)}
          </span>
          <span className="text-right text-muted-foreground">
            {formatDecimal(level.quantity, 6)}
          </span>
        </div>
      ))}
    </div>
  )
}

function RecentTradesPanel({
  error,
  isLoading,
  trades,
}: {
  error?: string | null
  isLoading?: boolean
  trades: RecentTrade[]
}) {
  return (
    <section className="min-h-[260px] rounded-lg border border-border/70 bg-card/50 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Recent trades</h2>
        <Badge variant="outline" className="text-[10px] uppercase text-muted-foreground">
          read only
        </Badge>
      </div>
      {isLoading ? <ContextState text="Loading recent trades..." /> : null}
      {error ? <ContextState text={error} tone="error" /> : null}
      {!isLoading && !error ? (
        <div className="grid gap-1">
          {trades.length ? (
            trades.slice(0, 12).map((trade, index) => (
              <div
                key={`${trade.tradeId ?? index}-${trade.timestamp}`}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-3 text-xs tabular-nums"
              >
                <span
                  className={cn(
                    trade.side === "buy"
                      ? "text-emerald-400"
                      : trade.side === "sell"
                        ? "text-rose-400"
                        : "text-muted-foreground",
                  )}
                >
                  {formatDecimal(trade.price, 2)}
                </span>
                <span className="text-muted-foreground">{formatDecimal(trade.quantity, 6)}</span>
                <span className="capitalize text-muted-foreground">{trade.side}</span>
              </div>
            ))
          ) : (
            <ContextState text="No trades available." />
          )}
        </div>
      ) : null}
    </section>
  )
}

function ContextState({ text, tone = "muted" }: { text: string; tone?: "error" | "muted" }) {
  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-4 text-sm",
        tone === "error"
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : "border-border bg-muted/30 text-muted-foreground",
      )}
    >
      {text}
    </div>
  )
}

export function MarketWorkspace({ symbol }: MarketWorkspaceProps) {
  const navigate = useNavigate()
  const [timeframe, setTimeframe] = useState<Timeframe>("1h")
  const [botWizardPrice, setBotWizardPrice] = useState<number | null>(null)
  const [isBotWizardOpen, setIsBotWizardOpen] = useState(false)
  const addSymbol = useWatchlistStore((state) => state.addSymbol)
  const removeSymbol = useWatchlistStore((state) => state.removeSymbol)
  const symbols = useWatchlistStore((state) => state.symbols)
  const selectedStream = useMarketStream(symbol)
  const marketDataStatus = useMarketDataStatus(selectedStream.status)
  const assetQuery = useSelectedAssetSummary(symbol)
  const orderBook = useOrderBook(symbol, "binance", 20)
  const recentTrades = useRecentTrades(symbol, "binance", 30)
  const signal = useMlSignal(symbol, timeframe)

  const isFavorite = symbols.includes(symbol)
  const selectorItems = useMemo(
    () => toSelectorItems(assetQuery.data?.assets),
    [assetQuery.data?.assets],
  )
  const assetError = assetQuery.isError
    ? "Asset summaries unavailable. Showing safe fallback symbols."
    : assetQuery.data?.unavailable.find((item) => item.symbol === symbol)?.message ?? null

  const handleToggleFavorite = () => {
    if (isFavorite) {
      removeSymbol(symbol)
    } else if (symbols.length >= 4) {
      notifyWarning("Limit reached", "You can only pin up to 4 assets to favorites.")
    } else {
      addSymbol(symbol)
    }
  }

  function handleSymbolSelect(nextSymbol: string) {
    navigate(`/market/${nextSymbol.toUpperCase()}`)
  }

  function handleCreateBot(price?: number) {
    setBotWizardPrice(price ?? null)
    setIsBotWizardOpen(true)
  }

  return (
    <div className="min-w-0 bg-background text-foreground">
      <div className="grid min-w-0 overflow-hidden rounded-lg border border-border/70 bg-card/30">
        <SelectedAssetHeader
          asset={assetQuery.selectedAsset}
          assetError={assetError}
          isFavorite={isFavorite}
          onSelect={handleSymbolSelect}
          onToggleFavorite={handleToggleFavorite}
          selectorItems={selectorItems}
          stream={selectedStream}
          symbol={symbol}
        />

        <div className="grid min-w-0 gap-4 p-3 lg:p-4 xl:grid-cols-[minmax(0,1fr)_380px]">
          <main className="grid min-w-0 gap-4">
            <div className="rounded-lg border border-border/70 bg-card/50 p-2">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-2 pt-1">
                <TimeframeSelector value={timeframe} onChange={setTimeframe} />
                <Badge variant="outline" className={cn("capitalize", statusClass(selectedStream.status))}>
                  {marketDataStatus}
                </Badge>
              </div>
              <CandlestickChart
                forecastConfidence={signal.forecast.data?.confidence}
                forecastHorizon={signal.forecast.data?.horizon}
                forecastPoints={signal.forecast.data?.uiState === 'success' ? signal.forecast.data.points : undefined}
                onCreateBot={handleCreateBot}
                onStreamRetry={selectedStream.retry}
                streamStatus={selectedStream.status}
                symbol={symbol}
                timeframe={timeframe}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <OrderBookPanel
                asks={orderBook.data?.asks ?? []}
                bids={orderBook.data?.bids ?? []}
                error={orderBook.isError ? "Order book unavailable from backend." : null}
                isLoading={orderBook.isLoading}
              />
              <div className="grid gap-4">
                <RecentTradesPanel
                  error={recentTrades.isError ? "Recent trades unavailable from backend." : null}
                  isLoading={recentTrades.isLoading}
                  trades={recentTrades.data?.trades ?? []}
                />
                <MarketBotsPanel symbol={symbol} onCreateBot={() => handleCreateBot()} />
              </div>
            </div>
          </main>

          <aside className="min-w-0">
            <div className="sticky top-3 grid gap-3">
              <AiSignalPanel symbol={symbol} timeframe={timeframe} />
            </div>
          </aside>
        </div>
      </div>
      
      {isBotWizardOpen && (
        <BotCreationWizard
          open={isBotWizardOpen}
          onOpenChange={setIsBotWizardOpen}
          initialDraft={{ symbol, entryPrice: botWizardPrice ? String(botWizardPrice) : undefined }}
          onCreated={() => setIsBotWizardOpen(false)}
        />
      )}
    </div>
  )
}
