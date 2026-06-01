import { useQuery } from '@tanstack/react-query'
import { fetchMonitorAlerts, fetchMonitorStatus } from '../api'

export function useMonitorStatus() {
  return useQuery({
    queryKey: ['monitor-status'],
    queryFn: fetchMonitorStatus,
    staleTime: 30_000,
  })
}

export function useRecentMonitorAlerts(limit = 5) {
  return useQuery({
    queryKey: ['monitor-alerts', limit],
    queryFn: () => fetchMonitorAlerts(limit),
    staleTime: 30_000,
  })
}
