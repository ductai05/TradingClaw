import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorState } from '@/components/shared/error-state'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { useQuery } from '@tanstack/react-query'
import { BrainCircuit, HelpCircle, ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { getSignalExplanation, getSignals, type TradingSignal } from '../signals-api'
import { SignalExplanationPanel } from './signal-explanation-panel'
import { SignalOrderDialog } from './signal-order-dialog'

export function AiForecastCard() {
  const [selectedSignal, setSelectedSignal] = useState<TradingSignal | undefined>()
  const [explanationOpen, setExplanationOpen] = useState(false)
  const [orderOpen, setOrderOpen] = useState(false)
  const { data, error, isError, isLoading, refetch } = useQuery({
    queryKey: ['dashboard', 'signals', 'BTCUSDT', 3],
    queryFn: () => getSignals('BTCUSDT', 3),
    retry: false,
    staleTime: 30_000,
  })
  const explanation = useQuery({
    enabled: explanationOpen && Boolean(selectedSignal),
    queryKey: ['dashboard', 'signal-explanation', selectedSignal?.id],
    queryFn: () => getSignalExplanation(selectedSignal?.id ?? ''),
    retry: false,
  })

  if (isLoading) {
    return <Card className="p-6 flex justify-center"><LoadingSpinner /></Card>
  }
  if (isError) {
    return <ErrorState error={error} title="AI signals unavailable" onRetry={() => void refetch()} />
  }
  const primary = data?.items[0]

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <BrainCircuit className="h-4 w-4 text-primary" />
          AI Signal
        </CardTitle>
        {primary ? (
          <Badge className={primary.direction === 'BUY' ? 'border bg-emerald-500/15 text-emerald-600 border-emerald-500/30' : 'border bg-rose-500/15 text-rose-600 border-rose-500/30'}>
            {primary.direction}
          </Badge>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {primary ? (
          <>
            <div>
              <p className="text-3xl font-bold">{primary.asset_symbol}</p>
              <p className="text-sm text-muted-foreground">
                Confidence {Math.round(Number(primary.confidence_score) * 100)}% · {new Date(primary.forecasted_at).toLocaleString()}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setSelectedSignal(primary); setExplanationOpen(true) }}>
                <HelpCircle className="mr-2 h-4 w-4" />
                Why?
              </Button>
              <Button onClick={() => { setSelectedSignal(primary); setOrderOpen(true) }}>
                <ShoppingCart className="mr-2 h-4 w-4" />
                Đặt lệnh
              </Button>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No active BUY/SELL signal for BTCUSDT.</p>
        )}
      </CardContent>
      <SignalExplanationPanel
        explanation={explanation.data}
        loading={explanation.isLoading}
        error={explanation.error}
        onOpenChange={setExplanationOpen}
        onRetry={() => void explanation.refetch()}
        open={explanationOpen}
        signal={selectedSignal}
      />
      <SignalOrderDialog open={orderOpen} onOpenChange={setOrderOpen} signal={selectedSignal} />
    </Card>
  )
}
