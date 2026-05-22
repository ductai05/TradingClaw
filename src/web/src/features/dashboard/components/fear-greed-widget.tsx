import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useFearGreed } from '../hooks/use-forecast'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { Activity } from 'lucide-react'
import { cn } from '@/lib/utils'

function getColor(value: number) {
  if (value <= 25) return 'text-red-400'
  if (value <= 45) return 'text-orange-400'
  if (value <= 55) return 'text-yellow-400'
  if (value <= 75) return 'text-lime-400'
  return 'text-green-400'
}

export function FearGreedWidget() {
  const { data, isLoading } = useFearGreed()

  if (isLoading) return <Card className="p-6 flex justify-center"><LoadingSpinner /></Card>
  if (!data) return null

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Activity className="h-4 w-4 text-primary" />
          Fear &amp; Greed Index
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-end gap-4">
          <span className={cn('text-5xl font-bold tabular-nums', getColor(data.value))}>
            {data.value}
          </span>
          <div className="mb-1">
            <p className={cn('text-sm font-medium', getColor(data.value))}>{data.label}</p>
            <p className="text-xs text-muted-foreground">Market sentiment</p>
          </div>
        </div>
        <div className="mt-4 h-2 rounded-full overflow-hidden" style={{
          background: 'linear-gradient(to right, #ef4444, #f97316, #eab308, #84cc16, #22c55e)'
        }}>
          <div
            className="h-full w-0.5 bg-white rounded-full shadow"
            style={{ marginLeft: `calc(${data.value}% - 1px)` }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground mt-1">
          <span>Fear</span>
          <span>Greed</span>
        </div>
      </CardContent>
    </Card>
  )
}
