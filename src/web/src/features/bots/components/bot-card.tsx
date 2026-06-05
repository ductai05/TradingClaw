import { Card, CardContent } from '@/components/ui/card'
import { type Bot } from '@/types/bot'
import { cn } from '@/lib/utils'
import { StatusBadge } from '@/components/shared/status-badge'

interface BotCardProps {
  bot: Bot
  onClick?: () => void
}

function formatPnl(bot: Bot) {
  const entryPrice = Number(bot.simulation.config.entry_price ?? 0)
  const peakPrice = Number(bot.simulation.runtime_state.peak_price ?? bot.simulation.config.entry_price ?? 0)
  if (!Number.isFinite(entryPrice) || !Number.isFinite(peakPrice) || entryPrice <= 0) return "PnL --"

  const percentage = ((peakPrice - entryPrice) / entryPrice) * 100
  const sign = percentage >= 0 ? "+" : ""
  return `PnL ${sign}${percentage.toFixed(2)}%`
}

export function BotCard({ bot, onClick }: BotCardProps) {
  const pnl = formatPnl(bot)
  const pnlPositive = pnl.includes("+")

  return (
    <Card
      className="interactive-lift cursor-pointer border border-glass-border bg-card/80 shadow-[0_18px_60px_hsl(var(--primary)/0.08)] transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-card/90 focus-within:border-primary/40"
      onClick={onClick}
      role="button"
      tabIndex={0}
    >
      <CardContent className="pt-1">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium">{bot.name}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{bot.strategy}</p>
          </div>
          <StatusBadge status={bot.status} />
        </div>

        <div className="grid gap-3">
          <div className="flex items-end justify-between gap-3 rounded-lg border border-border/70 bg-background/55 px-3 py-2">
            <span className="text-xs text-muted-foreground">Symbol</span>
            <span className="font-medium">{bot.symbol}</span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <span className={cn("text-sm font-semibold", pnlPositive ? "text-emerald-600 dark:text-emerald-300" : "text-muted-foreground")}>
              {pnl}
            </span>
            <span className="text-xs text-muted-foreground">{bot.alertCount} alerts</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
