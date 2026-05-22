import { useQuery } from '@tanstack/react-query'
import { fetchCandles, fetchTicker } from '../api'

export function useCandles(symbol: string) {
  return useQuery({
    queryKey: ['candles', symbol],
    queryFn: () => fetchCandles(symbol),
    staleTime: 60_000,
    enabled: !!symbol,
  })
}

export function useTicker(symbol: string) {
  return useQuery({
    queryKey: ['ticker', symbol],
    queryFn: () => fetchTicker(symbol),
    staleTime: 15_000,
    enabled: !!symbol,
  })
}
