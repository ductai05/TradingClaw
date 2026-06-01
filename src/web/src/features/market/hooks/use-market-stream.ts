import { useEffect, useState } from 'react'
import { mapBackendTicker } from '@/lib/api-mappers'
import { createMarketStreamClient, type MarketStreamStatus } from '@/lib/ws-client'
import type { Ticker } from '@/types/market'

export function useMarketStream(symbol: string) {
  const [status, setStatus] = useState<MarketStreamStatus>('idle')
  const [ticker, setTicker] = useState<Ticker | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!symbol) return
    const client = createMarketStreamClient({
      symbol,
      onStatus: setStatus,
      onTicker: (frame) => {
        setTicker(mapBackendTicker(frame))
        setError(null)
      },
      onError: setError,
    })
    client.connect()
    return () => client.close()
  }, [symbol])

  return { status, ticker, error }
}
