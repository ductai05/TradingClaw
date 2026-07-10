import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useTicker } from '../hooks/use-candles'
import { useMarketStream } from '../hooks/use-market-stream'

export function SymbolInfoBar({ symbol }: { symbol: string }) {
  const { data: restTicker, error, isError } = useTicker(symbol)
  const stream = useMarketStream(symbol)
  const data = stream.ticker ?? restTicker

  if (!data && isError) {
    return <div className="text-sm text-destructive">{error instanceof Error ? error.message : 'Ticker unavailable'}</div>
  }
  if (!data) return <div className="h-8 w-64 animate-pulse rounded bg-muted" />

  const isUp = data.changePct >= 0

  return (
    <div className="flex flex-wrap items-center gap-4 text-sm">
      <span className="text-2xl font-bold tabular-nums">
        ${data.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
      </span>
      <span className={cn('font-medium tabular-nums', isUp ? 'text-green-400' : 'text-red-400')}>
        {isUp ? '+' : ''}{data.changePct.toFixed(2)}%
      </span>
      <span className="text-muted-foreground">
        Vol: {(data.volume / 1000).toFixed(1)}K
      </span>
      <Badge variant="outline" className="capitalize">
        stream {stream.status}
      </Badge>
      {stream.error && <span className="text-xs text-muted-foreground">{stream.error}</span>}
    </div>
  )
}
