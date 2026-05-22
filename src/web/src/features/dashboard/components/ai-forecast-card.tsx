import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useForecast } from '../hooks/use-forecast'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { Brain } from 'lucide-react'
import { cn } from '@/lib/utils'

export function AiForecastCard() {
  const { data, isLoading } = useForecast()

  if (isLoading) return <Card className="p-6 flex justify-center"><LoadingSpinner /></Card>
  if (!data) return null

  const actionColor = {
    BUY: 'bg-green-500/15 text-green-400 border-green-500/30',
    SELL: 'bg-red-500/15 text-red-400 border-red-500/30',
    HOLD: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  }[data.action]

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Brain className="h-4 w-4 text-primary" />
          AI Forecast · {data.symbol}
        </CardTitle>
        <Badge className={cn('text-xs border', actionColor)}>{data.action}</Badge>
      </CardHeader>
      <CardContent>
        <div className="mb-3">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Confidence</span>
            <span>{Math.round(data.confidence * 100)}%</span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${data.confidence * 100}%` }}
            />
          </div>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">{data.summary}</p>
        {data.evidence.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {data.evidence.map((e) => (
              <span key={e} className="text-xs px-2 py-0.5 bg-muted rounded-full text-muted-foreground">
                {e}
              </span>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
