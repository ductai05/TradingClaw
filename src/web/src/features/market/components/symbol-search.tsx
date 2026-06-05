/* eslint-disable react-refresh/only-export-components */
import { Search } from "lucide-react"
import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { SymbolSearchItem } from "../types"

export const defaultSymbols: SymbolSearchItem[] = [
  { symbol: "BTCUSDT", baseAsset: "BTC", quoteAsset: "USDT", name: "Bitcoin", market: "Binance" },
  { symbol: "ETHUSDT", baseAsset: "ETH", quoteAsset: "USDT", name: "Ethereum", market: "Binance" },
  { symbol: "SOLUSDT", baseAsset: "SOL", quoteAsset: "USDT", name: "Solana", market: "Binance" },
  { symbol: "ADAUSDT", baseAsset: "ADA", quoteAsset: "USDT", name: "Cardano", market: "Binance" },
  { symbol: "BNBUSDT", baseAsset: "BNB", quoteAsset: "USDT", name: "BNB", market: "Binance" },
]

interface SymbolSearchProps {
  symbols?: SymbolSearchItem[]
  onSelect: (symbol: string) => void
}

export function SymbolSearch({ onSelect, symbols = defaultSymbols }: SymbolSearchProps) {
  const [query, setQuery] = useState("")
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return symbols.slice(0, 4)
    return symbols.filter(
      (item) =>
        item.symbol.toLowerCase().includes(normalized) ||
        (item.name ?? item.baseAsset).toLowerCase().includes(normalized),
    )
  }, [query, symbols])

  return (
    <div className="relative w-full max-w-sm">
      <Search
        className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        aria-label="Search symbols"
        className="pl-9"
        placeholder="Search symbol"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {query ? (
        <div className="absolute z-20 mt-1 w-full rounded-lg border border-border bg-popover p-1 shadow-lg">
          {filtered.length === 0 ? (
            <div className="px-3 py-2 text-sm text-muted-foreground">No symbols found.</div>
          ) : (
            filtered.slice(0, 5).map((item) => (
              <Button
                key={item.symbol}
                className="h-auto w-full justify-start px-3 py-2"
                type="button"
                variant="ghost"
                onClick={() => {
                  onSelect(item.symbol)
                  setQuery("")
                }}
              >
                <span className="grid text-left">
                  <span className="font-medium">{item.symbol}</span>
                  <span className="text-xs text-muted-foreground">
                    {item.name ?? item.baseAsset} - {item.market ?? `${item.baseAsset}/${item.quoteAsset}`}
                  </span>
                </span>
              </Button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}
