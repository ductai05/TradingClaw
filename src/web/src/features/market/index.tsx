import { useParams } from 'react-router-dom'
import { MarketWorkspace } from './components/market-workspace'

export default function Market() {
  const { symbol = 'BTCUSDT' } = useParams<{ symbol: string }>()

  return <MarketWorkspace symbol={symbol} />
}
