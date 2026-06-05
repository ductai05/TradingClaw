import { Link } from "react-router-dom"
import { RefreshCw } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useTicker } from "../hooks/use-candles"
import { useMarketStream } from "../hooks/use-market-stream"

interface PriceTickerBarProps {
  symbols: string[]
}

function statusLabel(status: string) {
  if (status === "open") return "live"
  if (status === "connecting") return "reconnecting"
  return status
}

function statusClass(status: string) {
  if (status === "open") return "border-emerald-500/30 text-emerald-600 dark:text-emerald-300"
  if (status === "stale") return "border-amber-500/30 text-amber-600 dark:text-amber-300"
  if (status === "error" || status === "unauthorized") return "border-rose-500/30 text-rose-600 dark:text-rose-300"
  return "border-border text-muted-foreground"
}

function retryableStatus(status: string) {
  return status === "closed" || status === "error" || status === "unauthorized"
}

function TickerItem({ symbol }: { symbol: string }) {
  const stream = useMarketStream(symbol)
  const { data: restTicker } = useTicker(symbol)
  const ticker = stream.ticker ?? restTicker ?? null
  const changePct = ticker?.changePct ?? 0
  const isUp = changePct >= 0

  return (
    <div className="interactive-lift flex min-w-[210px] items-center justify-between gap-3 rounded-lg border border-glass-border bg-card/70 px-3 py-2 text-sm transition hover:bg-muted/70">
      <Link className="min-w-0 flex-1" to={`/market/${symbol}`}>
        <span>
          <span className="block font-medium">{symbol}</span>
          <span className="block text-xs text-muted-foreground">
            {ticker ? `$${ticker.price.toLocaleString("en-US")}` : "Waiting for price"}
          </span>
          {stream.error ? (
            <span className="block truncate text-xs text-destructive">{stream.error}</span>
          ) : null}
        </span>
      </Link>
      <span className="flex flex-col items-end gap-1">
        <span className={cn("text-xs font-medium", isUp ? "text-emerald-600" : "text-rose-600")}>
          {ticker ? `${isUp ? "+" : ""}${changePct.toFixed(2)}%` : "--"}
        </span>
        <Badge variant="outline" className={cn("text-[10px]", statusClass(stream.status))}>
          {statusLabel(stream.status)}
        </Badge>
        {retryableStatus(stream.status) ? (
          <Button
            aria-label={`Retry ${symbol} stream`}
            size="icon-sm"
            type="button"
            variant="ghost"
            onClick={stream.retry}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : null}
      </span>
    </div>
  )
}

export function PriceTickerBar({ symbols }: PriceTickerBarProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
      {symbols.map((symbol) => (
        <TickerItem key={symbol} symbol={symbol} />
      ))}
    </div>
  )
}
