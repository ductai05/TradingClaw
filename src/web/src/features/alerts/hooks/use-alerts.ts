import { useQuery } from '@tanstack/react-query'
import { fetchAlerts } from '../api'

export function useAlerts(limit: number) {
  return useQuery({
    queryKey: ['alerts', limit],
    queryFn: () => fetchAlerts(limit),
    staleTime: 30_000,
  })
}
