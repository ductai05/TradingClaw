import { useEffect, useState } from 'react'
import {
  createMarketStreamClient,
  marketStreamStatusLabel,
  type MarketStreamStatus,
} from '../market-stream'
import type { Ticker } from '@/types/market'
import { useWatchlistStore } from '../stores/watchlist-store'

export function useMarketStream(symbol: string) {
  const [status, setStatus] = useState<MarketStreamStatus>('idle')
  const [ticker, setTicker] = useState<Ticker | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [retryNonce, setRetryNonce] = useState(0)
  const updateStream = useWatchlistStore((state) => state.updateStream)

  useEffect(() => {
    if (!symbol) return
    const client = createMarketStreamClient({
      symbol,
      onStatus: (nextStatus) => {
        setStatus(nextStatus)
        updateStream(symbol, { status: nextStatus })
      },
      onFrame: (frame) => {
        if (frame.type !== 'ticker') return
        setTicker(frame.ticker)
        updateStream(symbol, {
          lastPrice: frame.ticker.price,
          lastUpdatedAt: frame.ticker.timestamp,
          status: 'open',
        })
        setError(null)
      },
      onError: (message) => {
        setError(message)
        updateStream(symbol, { error: message })
      },
    })
    client.connect()
    return () => client.close()
  }, [retryNonce, symbol, updateStream])

  return {
    error,
    retry: () => {
      setError(null)
      setStatus('connecting')
      setRetryNonce((value) => value + 1)
    },
    status,
    ticker,
  }
}

export function useMarketDataStatus(status: MarketStreamStatus) {
  return marketStreamStatusLabel(status)
}
