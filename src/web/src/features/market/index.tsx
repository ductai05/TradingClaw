import { useParams } from 'react-router-dom'
import { CandlestickChart } from './components/candlestick-chart'
import { AiSignalPanel } from './components/ai-signal-panel'
import { SymbolInfoBar } from './components/symbol-info-bar'

export default function Market() {
  const { symbol = 'BTCUSDT' } = useParams<{ symbol: string }>()

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-4 flex-wrap">
        <h1 className="text-xl font-semibold">{symbol}</h1>
        <SymbolInfoBar symbol={symbol} />
      </div>

      {/* Chart + Signal panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <CandlestickChart symbol={symbol} />
        </div>
        <AiSignalPanel symbol={symbol} />
      </div>
    </div>
  )
}
