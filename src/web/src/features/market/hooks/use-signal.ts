import { useQuery } from '@tanstack/react-query'
import { fetchSignal } from '../api'

export function useSignal(symbol: string) {
  return useQuery({
    queryKey: ['signal', symbol],
    queryFn: () => fetchSignal(symbol),
    staleTime: 30_000,
    enabled: !!symbol,
  })
}
