import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { type Bot } from '@/types/bot'
import { cn } from '@/lib/utils'
import { AlertCircle, CircleStop, Play } from 'lucide-react'

interface BotCardProps {
  bot: Bot
  onClick?: () => void
}

const statusStyle: Record<Bot['status'], string> = {
  active: 'bg-green-500/15 text-green-400 border-green-500/30',
  triggered: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  stopped: 'bg-muted text-muted-foreground border-border',
}

const statusIcon = {
  active: Play,
  triggered: AlertCircle,
  stopped: CircleStop,
}

export function BotCard({ bot, onClick }: BotCardProps) {
  const StatusIcon = statusIcon[bot.status]

  return (
    <Card
      className="cursor-pointer transition-colors hover:bg-card/80"
      onClick={onClick}
    >
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <p className="font-medium">{bot.name}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{bot.strategy}</p>
          </div>
          <Badge className={cn('text-xs border capitalize', statusStyle[bot.status])}>
            <StatusIcon className="h-3 w-3" />
            {bot.status}
          </Badge>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">{bot.symbol}</span>
          <span className="text-muted-foreground text-xs">{bot.alertCount} alerts</span>
        </div>
      </CardContent>
    </Card>
  )
}
