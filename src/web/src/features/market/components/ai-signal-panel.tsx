import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useSignal } from '../hooks/use-signal'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { Brain, Target } from 'lucide-react'
import { cn } from '@/lib/utils'

export function AiSignalPanel({ symbol }: { symbol: string }) {
  const { data, isLoading } = useSignal(symbol)

  if (isLoading) return <Card className="p-6 flex justify-center"><LoadingSpinner /></Card>
  if (!data) return null

  const color = {
    BUY: { badge: 'bg-green-500/15 text-green-400 border-green-500/30', bar: 'bg-green-500' },
    SELL: { badge: 'bg-red-500/15 text-red-400 border-red-500/30', bar: 'bg-red-500' },
    HOLD: { badge: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30', bar: 'bg-yellow-500' },
  }[data.action]

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Brain className="h-4 w-4 text-primary" />
          AI Signal
        </CardTitle>
        <Badge className={cn('text-xs border', color.badge)}>{data.action}</Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Confidence bar */}
        <div>
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Confidence</span>
            <span>{Math.round(data.confidence * 100)}%</span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div className={cn('h-full rounded-full', color.bar)} style={{ width: `${data.confidence * 100}%` }} />
          </div>
        </div>

        {/* Target price */}
        {data.targetPrice && (
          <div className="flex items-center gap-2 text-sm">
            <Target className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-muted-foreground">Target:</span>
            <span className="font-medium">${data.targetPrice.toLocaleString()}</span>
          </div>
        )}

        {/* Reasoning */}
        <p className="text-sm text-muted-foreground leading-relaxed">{data.reasoning}</p>
      </CardContent>
    </Card>
  )
}
