/* eslint-disable react-refresh/only-export-components */
import { ChevronDown, Search } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { SymbolSearchItem } from "../types"

export const defaultSymbols: SymbolSearchItem[] = [
  {
    symbol: "BNBUSDT",
    baseAsset: "BNB",
    quoteAsset: "USDT",
    name: "BNB",
    market: "Binance",
    fundingState: "unsupported",
  },
  {
    symbol: "BTCUSDT",
    baseAsset: "BTC",
    quoteAsset: "USDT",
    name: "Bitcoin",
    market: "Binance",
    fundingState: "unsupported",
  },
  {
    symbol: "ETHUSDT",
    baseAsset: "ETH",
    quoteAsset: "USDT",
    name: "Ethereum",
    market: "Binance",
    fundingState: "unsupported",
  },
  {
    symbol: "LTCUSDT",
    baseAsset: "LTC",
    quoteAsset: "USDT",
    name: "Litecoin",
    market: "Binance",
    fundingState: "unsupported",
  },
  {
    symbol: "TRXUSDT",
    baseAsset: "TRX",
    quoteAsset: "USDT",
    name: "TRON",
    market: "Binance",
    fundingState: "unsupported",
  },
  {
    symbol: "XRPUSDT",
    baseAsset: "XRP",
    quoteAsset: "USDT",
    name: "Ripple",
    market: "Binance",
    fundingState: "unsupported",
  },
  {
    symbol: "ADAUSDT",
    baseAsset: "ADA",
    quoteAsset: "USDT",
    name: "Cardano",
    market: "Binance",
    fundingState: "unsupported",
  },
]

interface SymbolSearchProps {
  errorMessage?: string | null
  isLoading?: boolean
  onSelect: (symbol: string) => void
  selectedSymbol?: string
  symbols?: SymbolSearchItem[]
}

function formatPrice(value: number | null | undefined) {
  if (value === null || value === undefined) return "Waiting"
  return `$${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
}

function formatChange(value: number | null | undefined) {
  if (value === null || value === undefined) return "--"
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`
}

type AssetLogoImageState = "png-uc" | "svg-uc" | "png-lc" | "svg-lc" | "fallback"

export function AssetLogo({ symbol, className }: { symbol: string; className?: string }) {
  const asset = symbol.replace("USDT", "").toUpperCase()
  const [imgStateByAsset, setImgStateByAsset] = useState<{
    asset: string
    imgState: AssetLogoImageState
  }>({ asset, imgState: "png-uc" })
  const imgState = imgStateByAsset.asset === asset ? imgStateByAsset.imgState : "png-uc"

  const handleError = () => {
    setImgStateByAsset((prev) => {
      const current = prev.asset === asset ? prev.imgState : "png-uc"
      if (current === "png-uc") return { asset, imgState: "svg-uc" }
      if (current === "svg-uc") return { asset, imgState: "png-lc" }
      if (current === "png-lc") return { asset, imgState: "svg-lc" }
      return { asset, imgState: "fallback" }
    })
  }

  if (imgState !== "fallback") {
    let src = ""
    switch (imgState) {
      case "png-uc":
        src = `/icons/${asset}.png`
        break
      case "svg-uc":
        src = `/icons/${asset}.svg`
        break
      case "png-lc":
        src = `/icons/${asset.toLowerCase()}.png`
        break
      case "svg-lc":
        src = `/icons/${asset.toLowerCase()}.svg`
        break
    }

    return (
      <img
        src={src}
        alt={asset}
        className={cn("h-8 w-8 shrink-0 rounded-full object-cover", className)}
        onError={handleError}
      />
    )
  }

  if (asset === "BTC") {
    return (
      <svg className={cn("h-8 w-8 shrink-0 rounded-full", className)} viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="16" fill="#F7931A" />
        <path d="M22.5 14c.3-1.8-.7-2.8-2.3-3.4l.5-1.9-1.2-.3-.5 1.9c-.3-.1-.6-.2-.9-.2l.5-1.9-1.2-.3-.5 1.9c-.3-.1-.5-.1-.8-.2L16 6.5l-.9.2.4 1.7c-.3 0-.6.1-.9.1L13 6.8l-.9.2.5 1.9c-.1 0-.3 0-.4.1L10.3 8l-.3 1.2s1 .2 1 .3c.5.1.7.5.7.8l-1.6 6.3c0 .1-.2.4-.6.3 0 0-.9-.2-.9-.3l-.5 1.2c.4.1.8.2 1.3.3h.1c.3 0 .6.1.9.1l-.5 2 1.2.3.5-2c.3.1.6.1.9.2l-.5 2 1.2.3.5-2c.6 0 1.2.1 1.7.1 3.2.1 5.4-1 6-3.8.5-2.2-.4-3.5-2.1-4.2 1.3-.4 2.2-1.3 2.5-3.3zm-4.3 6.7c-.6 2.3-4.5 1.1-5.7.8l1-4.1c1.2.3 5.3.9 4.7 3.3zm.6-6.8c-.5 2.1-3.7 1-4.7.8l1-3.8c1 .3 4.2.8 3.7 3zm0 0" fill="#FFF" />
      </svg>
    )
  }
  
  if (asset === "ETH") {
    return (
      <svg className={cn("h-8 w-8 shrink-0 rounded-full", className)} viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="16" fill="#627EEA" />
        <path d="M16 3l-.2.7v18l.2.2 8.3-4.9L16 3z" fill="#FFF" fillOpacity="0.6" />
        <path d="M16 3L7.7 17l8.3 4.9V3z" fill="#FFF" />
        <path d="M16 23.3l-.1.1V29l.1.2 8.3-11.7-8.3 5.8z" fill="#FFF" fillOpacity="0.6" />
        <path d="M16 29.2v-5.9L7.7 17.5 16 29.2z" fill="#FFF" />
        <path d="M16 21.9l8.3-4.9-8.3-3.8v8.7z" fill="#FFF" fillOpacity="0.2" />
        <path d="M7.7 17l8.3 4.9v-8.7L7.7 17z" fill="#FFF" fillOpacity="0.6" />
      </svg>
    )
  }
  
  if (asset === "SOL") {
    return (
      <svg className={cn("h-8 w-8 shrink-0 rounded-full", className)} viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="16" fill="url(#solGrad)" />
        <defs>
          <linearGradient id="solGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#14F195" />
            <stop offset="100%" stopColor="#9945FF" />
          </linearGradient>
        </defs>
        <path d="M7.2 9.6h17.6l-3.2 3.2H4L7.2 9.6zm14.4 6.4H4l3.2-3.2h17.6l-3.2 3.2zm-14.4 6.4h17.6l-3.2 3.2H4l3.2-3.2z" fill="#FFF" />
      </svg>
    )
  }
  
  if (asset === "ADA") {
    return (
      <svg className={cn("h-8 w-8 shrink-0 rounded-full", className)} viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="16" fill="#0033AD" />
        <circle cx="16" cy="8" r="1" fill="#FFF" />
        <circle cx="16" cy="24" r="1" fill="#FFF" />
        <circle cx="8" cy="16" r="1" fill="#FFF" />
        <circle cx="24" cy="16" r="1" fill="#FFF" />
        <circle cx="12" cy="12" r="1" fill="#FFF" />
        <circle cx="20" cy="12" r="1" fill="#FFF" />
        <circle cx="12" cy="20" r="1" fill="#FFF" />
        <circle cx="20" cy="20" r="1" fill="#FFF" />
        <circle cx="16" cy="11" r="1.5" fill="#FFF" />
        <circle cx="16" cy="21" r="1.5" fill="#FFF" />
        <circle cx="11" cy="16" r="1.5" fill="#FFF" />
        <circle cx="21" cy="16" r="1.5" fill="#FFF" />
        <circle cx="13" cy="13" r="1.5" fill="#FFF" />
        <circle cx="19" cy="13" r="1.5" fill="#FFF" />
        <circle cx="13" cy="19" r="1.5" fill="#FFF" />
        <circle cx="19" cy="19" r="1.5" fill="#FFF" />
        <circle cx="16" cy="16" r="2.5" fill="none" stroke="#FFF" strokeWidth="1" />
      </svg>
    )
  }
  
  if (asset === "BNB") {
    return (
      <svg className={cn("h-8 w-8 shrink-0 rounded-full", className)} viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="16" fill="#F3BA2F" />
        <path d="M16 7l4.5 4.5L16 16l-4.5-4.5L16 7zm0 18l-4.5-4.5 4.5-4.5 4.5 4.5-4.5 4.5zM7.5 16l4.5-4.5.8.8L9.1 16l3.7 3.7-.8.8-4.5-4.5zm17 0l-4.5 4.5-.8-.8 3.7-3.7-3.7-3.7.8-.8 4.5 4.5z" fill="#FFF" />
      </svg>
    )
  }

  return (
    <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-xs font-semibold text-primary", className)}>
      {asset.slice(0, 3)}
    </span>
  )
}

function AssetMark({ item }: { item: SymbolSearchItem }) {
  return (
    <AssetLogo symbol={item.symbol} />
  )
}

export function SymbolSearch({
  errorMessage,
  isLoading = false,
  onSelect,
  selectedSymbol = "BTCUSDT",
  symbols = defaultSymbols,
}: SymbolSearchProps) {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const selected =
    symbols.find((item) => item.symbol.toUpperCase() === selectedSymbol.toUpperCase()) ??
    defaultSymbols.find((item) => item.symbol === selectedSymbol) ??
    symbols[0] ??
    defaultSymbols[0]

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return symbols.slice(0, 10)
    return symbols.filter(
      (item) =>
        item.symbol.toLowerCase().includes(normalized) ||
        (item.name ?? item.baseAsset).toLowerCase().includes(normalized) ||
        item.baseAsset.toLowerCase().includes(normalized),
    )
  }, [query, symbols])

  useEffect(() => {
    if (!open) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false)
      }
    }
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    document.addEventListener("pointerdown", handlePointerDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.removeEventListener("pointerdown", handlePointerDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative min-w-0">
      <Button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Open asset selector"
        className="h-auto w-full justify-between gap-3 rounded-lg border-white/10 bg-background/60 px-3 py-2 text-left hover:bg-muted/70 sm:min-w-[260px]"
        type="button"
        variant="outline"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="flex min-w-0 items-center gap-3">
          <AssetMark item={selected} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{selected.symbol}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {selected.name ?? selected.baseAsset} / {selected.quoteAsset}
            </span>
          </span>
        </span>
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </Button>

      {open ? (
        <div
          className="absolute right-0 z-30 mt-2 w-[min(92vw,460px)] rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-xl"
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
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          {isLoading ? (
            <div className="mt-3 rounded-lg border border-border bg-muted/30 px-3 py-4 text-sm text-muted-foreground">
              Loading supported assets...
            </div>
          ) : null}

          {errorMessage ? (
            <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errorMessage}
            </div>
          ) : null}

          <div className="mt-3 max-h-[360px] overflow-y-auto pr-1" role="listbox">
            {filtered.length === 0 ? (
              <div className="px-3 py-5 text-center text-sm text-muted-foreground">
                No symbols found.
              </div>
            ) : (
              filtered.map((item) => {
                const active = item.symbol.toUpperCase() === selectedSymbol.toUpperCase()
                const change = item.changePct ?? null
                return (
                  <button
                    key={item.symbol}
                    className={cn(
                      "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-muted/70 focus:outline-none focus:ring-2 focus:ring-ring",
                      active && "bg-primary/10",
                    )}
                    role="option"
                    aria-selected={active}
                    type="button"
                    onClick={() => {
                      onSelect(item.symbol)
                      setQuery("")
                      setOpen(false)
                    }}
                  >
                    <AssetMark item={item} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-foreground">{item.symbol}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.name ?? item.baseAsset}
                      </span>
                      <span className="mt-1 block text-[11px] text-muted-foreground">
                        Funding {item.fundingState ?? "unsupported"}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block text-sm font-medium tabular-nums text-foreground">
                        {formatPrice(item.lastPrice)}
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
                        {formatChange(change)}
                      </span>
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
