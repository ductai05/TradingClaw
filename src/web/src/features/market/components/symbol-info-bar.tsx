import { useTicker } from '../hooks/use-candles'
import { cn } from '@/lib/utils'

export function SymbolInfoBar({ symbol }: { symbol: string }) {
  const { data } = useTicker(symbol)

  if (!data) return <div className="h-8 animate-pulse bg-muted rounded" />

  const isUp = data.changePct >= 0

  return (
    <div className="flex items-center gap-6 text-sm">
      <span className="text-2xl font-bold tabular-nums">
        ${data.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
      </span>
      <span className={cn('font-medium tabular-nums', isUp ? 'text-green-400' : 'text-red-400')}>
        {isUp ? '+' : ''}{data.changePct.toFixed(2)}%
      </span>
      <span className="text-muted-foreground hidden sm:block">
        Vol: {(data.volume / 1000).toFixed(1)}K
      </span>
    </div>
  )
}
