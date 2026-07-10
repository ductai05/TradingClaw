import { cn } from "@/lib/utils"
import { TrendingDown, TrendingUp } from "lucide-react"
import { useAssetSummaries } from "../../market/hooks/use-market-data"
import { useMemo } from "react"

const SUPPORTED_ASSETS = ["BNBUSDT", "BTCUSDT", "ETHUSDT", "LTCUSDT", "TRXUSDT", "XRPUSDT", "ADAUSDT"]

export function MarketMarquee() {
  const { data, isLoading, isError } = useAssetSummaries()

  const assets = useMemo(() => {
    if (!data?.assets) return []
    return data.assets
      .filter((a) => SUPPORTED_ASSETS.includes(a.symbol))
      .sort((a, b) => SUPPORTED_ASSETS.indexOf(a.symbol) - SUPPORTED_ASSETS.indexOf(b.symbol))
  }, [data])

  if (isLoading || isError || assets.length === 0) {
    // Distinguish genuine loading from an unreachable/empty backend so it doesn't spin forever.
    const message = isLoading ? "Loading market ticker..." : "Market ticker unavailable"
    return (
      <div className="flex h-10 w-full items-center overflow-hidden border-y border-glass-border/40 bg-card/40 backdrop-blur-md px-4">
        <div className="text-xs text-muted-foreground">{message}</div>
      </div>
    )
  }

  return (
    <div className="relative flex h-10 w-full overflow-hidden border-y border-glass-border/40 bg-card/40 backdrop-blur-md">
      <div className="animate-marquee flex whitespace-nowrap items-center hover:[animation-play-state:paused]">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex shrink-0">
            {assets.map((asset) => {
              const price = asset.lastPrice ?? 0
              const change = asset.changePct ?? 0
              const isPositive = change >= 0
              return (
                <div
                  key={asset.symbol}
                  className="mx-6 flex items-center gap-2 text-sm font-medium"
                >
                  <span className="text-foreground/90 font-semibold">{asset.baseAsset}</span>
                  <span className="text-muted-foreground">${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}</span>
                  <div
                    className={cn(
                      "flex items-center gap-1 text-xs",
                      isPositive ? "text-emerald-500" : "text-rose-500"
                    )}
                  >
                    {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {Math.abs(change).toFixed(2)}%
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
