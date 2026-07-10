import { useQuery } from '@tanstack/react-query'
import { fetchCandles, fetchTicker } from '../api'

export function useCandles(symbol: string, provider = 'binance', interval = '1h', limit = 1000) {
  return useQuery({
    queryKey: ['candles', provider, symbol, interval, limit],
    queryFn: () => fetchCandles(symbol, provider, interval, limit),
    staleTime: 60_000,
    enabled: !!symbol,
  })
}

export function useTicker(symbol: string, provider = 'binance') {
  return useQuery({
    queryKey: ['ticker', provider, symbol],
    queryFn: () => fetchTicker(symbol, provider),
    staleTime: 15_000,
    enabled: !!symbol,
  })
}
