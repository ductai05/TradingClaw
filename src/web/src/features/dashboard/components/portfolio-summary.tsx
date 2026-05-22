import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { usePortfolio } from '../hooks/use-portfolio'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { Wallet, TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

export function PortfolioSummary() {
  const { data, isLoading } = usePortfolio()

  if (isLoading) return <Card className="p-6 flex justify-center"><LoadingSpinner /></Card>
  if (!data) return null

  const isUp = data.dayChange >= 0
  const TrendIcon = isUp ? TrendingUp : TrendingDown

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Wallet className="h-4 w-4 text-primary" />
          Portfolio
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-bold tabular-nums">{fmt(data.totalValue)}</p>
        <div className={cn('flex items-center gap-1 mt-1 text-sm', isUp ? 'text-green-400' : 'text-red-400')}>
          <TrendIcon className="h-4 w-4" />
          <span>{isUp ? '+' : ''}{fmt(data.dayChange)} ({data.dayChangePct > 0 ? '+' : ''}{data.dayChangePct.toFixed(2)}%) today</span>
        </div>

        <div className="mt-4 space-y-2">
          {data.positions.slice(0, 4).map((pos) => (
            <div key={pos.symbol} className="flex items-center justify-between text-sm">
              <span className="font-medium">{pos.symbol.replace('USDT', '')}</span>
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground">{fmt(pos.currentPrice * pos.quantity)}</span>
                <span className={cn('text-xs tabular-nums', pos.pnl >= 0 ? 'text-green-400' : 'text-red-400')}>
                  {pos.pnlPct >= 0 ? '+' : ''}{pos.pnlPct.toFixed(1)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
