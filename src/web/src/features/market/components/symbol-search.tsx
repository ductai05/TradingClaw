/* eslint-disable react-refresh/only-export-components */
import { ChevronDown, Search } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { SymbolSearchItem } from "../types"

export const defaultSymbols: SymbolSearchItem[] = [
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
    symbol: "SOLUSDT",
    baseAsset: "SOL",
    quoteAsset: "USDT",
    name: "Solana",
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
  {
    symbol: "BNBUSDT",
    baseAsset: "BNB",
    quoteAsset: "USDT",
    name: "BNB",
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

function AssetMark({ item }: { item: SymbolSearchItem }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-xs font-semibold text-primary">
      {(item.iconKey ?? item.baseAsset).slice(0, 3).toUpperCase()}
    </span>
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
                      <span className="block truncate text-sm font-medium">{item.symbol}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.name ?? item.baseAsset} - {item.market ?? `${item.baseAsset}/${item.quoteAsset}`}
                      </span>
                      <span className="mt-1 block text-[11px] text-muted-foreground">
                        Funding {item.fundingState ?? "unsupported"}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block text-sm font-medium tabular-nums">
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
