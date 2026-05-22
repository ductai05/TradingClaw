import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { type Bot } from '@/types/bot'
import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown } from 'lucide-react'

interface BotCardProps {
  bot: Bot
  onClick?: () => void
}

const statusStyle: Record<string, string> = {
  active: 'bg-green-500/15 text-green-400 border-green-500/30',
  paused: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  error: 'bg-red-500/15 text-red-400 border-red-500/30',
  stopped: 'bg-muted text-muted-foreground border-border',
}

export function BotCard({ bot, onClick }: BotCardProps) {
  const isUp = bot.pnl >= 0
  const TrendIcon = isUp ? TrendingUp : TrendingDown

  return (
    <Card
      className="cursor-pointer transition-colors hover:bg-card/80"
      onClick={onClick}
    >
      <CardContent className="pt-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="font-medium">{bot.name}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{bot.symbol} · {bot.strategy}</p>
          </div>
          <Badge className={cn('text-xs border capitalize', statusStyle[bot.status])}>
            {bot.status}
          </Badge>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-1.5">
            <TrendIcon className={cn('h-3.5 w-3.5', isUp ? 'text-green-400' : 'text-red-400')} />
            <span className={cn('font-medium tabular-nums', isUp ? 'text-green-400' : 'text-red-400')}>
              {isUp ? '+' : ''}{bot.pnlPct.toFixed(2)}%
            </span>
          </div>
          <span className="text-muted-foreground text-xs">{bot.trades} trades</span>
        </div>
      </CardContent>
    </Card>
  )
}
