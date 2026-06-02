import { useParams } from 'react-router-dom'
import { MarketWorkspace } from './components/market-workspace'

export default function Market() {
  const { symbol = 'BTCUSDT' } = useParams<{ symbol: string }>()

  return (
    <div className="-mx-4 -my-4 min-w-0 md:-mx-6 md:-my-6">
      <MarketWorkspace symbol={symbol} />
    </div>
  )
}
