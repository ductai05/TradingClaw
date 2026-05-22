import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { type Bot } from '@/types/bot'
import { cn } from '@/lib/utils'

interface BotDetailDrawerProps {
  bot: Bot | null
  onClose: () => void
}

const statusStyle: Record<string, string> = {
  active: 'bg-green-500/15 text-green-400 border-green-500/30',
  paused: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  error: 'bg-red-500/15 text-red-400 border-red-500/30',
  stopped: 'bg-muted text-muted-foreground border-border',
}

export function BotDetailDrawer({ bot, onClose }: BotDetailDrawerProps) {
  return (
    <Sheet open={!!bot} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-80">
        {bot && (
          <>
            <SheetHeader className="mb-6">
              <SheetTitle>{bot.name}</SheetTitle>
              <SheetDescription>{bot.strategy}</SheetDescription>
            </SheetHeader>

            <div className="space-y-4 text-sm">
              <Row label="Status">
                <Badge className={cn('text-xs border capitalize', statusStyle[bot.status])}>
                  {bot.status}
                </Badge>
              </Row>
              <Row label="Symbol">{bot.symbol}</Row>
              <Row label="Total P&L">
                <span className={cn(bot.pnl >= 0 ? 'text-green-400' : 'text-red-400')}>
                  {bot.pnl >= 0 ? '+' : ''}${bot.pnl.toFixed(2)} ({bot.pnlPct.toFixed(2)}%)
                </span>
              </Row>
              <Row label="Total Trades">{bot.trades}</Row>
              <Row label="Created">{new Date(bot.createdAt).toLocaleDateString()}</Row>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>{children}</span>
    </div>
  )
}
