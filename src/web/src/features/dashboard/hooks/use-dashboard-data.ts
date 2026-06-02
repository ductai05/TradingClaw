import { useQuery } from "@tanstack/react-query"

import { getMonitorAlerts, getMonitorStatus } from "../dashboard-api"

export const DASHBOARD_STATUS_QUERY_KEY = ["dashboard", "monitor-status"] as const
export const DASHBOARD_ALERTS_QUERY_KEY = ["dashboard", "monitor-alerts"] as const

export function useMonitorStatus() {
  return useQuery({
    queryFn: getMonitorStatus,
    queryKey: DASHBOARD_STATUS_QUERY_KEY,
    retry: false,
    staleTime: 30_000,
  })
}

export function useRecentMonitorAlerts(limit = 5) {
  return useQuery({
    queryFn: () => getMonitorAlerts(limit),
    queryKey: [...DASHBOARD_ALERTS_QUERY_KEY, limit],
    retry: false,
    staleTime: 30_000,
  })
}
