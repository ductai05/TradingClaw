import { useQuery } from "@tanstack/react-query"

import {
  getDashboardAlerts,
  getDashboardBotStatus,
  getDashboardMarketTrend,
  getDashboardPortfolio,
  getDashboardPortfolioHistory,
  getDashboardRecentActivity,
  getDashboardStatus,
} from "../dashboard-api"

export const DASHBOARD_PORTFOLIO_QUERY_KEY = ["dashboard", "portfolio"] as const
export const DASHBOARD_PORTFOLIO_HISTORY_QUERY_KEY = ["dashboard", "portfolio-history"] as const
export const DASHBOARD_MARKET_TREND_QUERY_KEY = ["dashboard", "market-trend"] as const
export const DASHBOARD_BOT_STATUS_QUERY_KEY = ["dashboard", "bot-status"] as const
export const DASHBOARD_ALERTS_QUERY_KEY = ["dashboard", "alerts"] as const
export const DASHBOARD_RECENT_ACTIVITY_QUERY_KEY = ["dashboard", "recent-activity"] as const
export const DASHBOARD_STATUS_QUERY_KEY = ["dashboard", "status"] as const

export function useDashboardPortfolio() {
  return useQuery({
    queryFn: getDashboardPortfolio,
    queryKey: DASHBOARD_PORTFOLIO_QUERY_KEY,
    retry: false,
    staleTime: 30_000,
  })
}

export function useDashboardPortfolioHistory(limit = 30) {
  return useQuery({
    queryFn: () => getDashboardPortfolioHistory(limit),
    queryKey: [...DASHBOARD_PORTFOLIO_HISTORY_QUERY_KEY, limit],
    retry: false,
    staleTime: 30_000,
  })
}

export function useDashboardMarketTrend(symbol = "BTCUSDT", interval = "1h", limit = 48) {
  return useQuery({
    queryFn: () => getDashboardMarketTrend(symbol, interval, limit),
    queryKey: [...DASHBOARD_MARKET_TREND_QUERY_KEY, symbol, interval, limit],
    retry: false,
    staleTime: 30_000,
  })
}

export function useDashboardBotStatus() {
  return useQuery({
    queryFn: getDashboardBotStatus,
    queryKey: DASHBOARD_BOT_STATUS_QUERY_KEY,
    retry: false,
    staleTime: 30_000,
  })
}

export function useDashboardAlerts(limit = 5) {
  return useQuery({
    queryFn: () => getDashboardAlerts(limit),
    queryKey: [...DASHBOARD_ALERTS_QUERY_KEY, limit],
    retry: false,
    staleTime: 30_000,
  })
}

export function useDashboardRecentActivity(limit = 8) {
  return useQuery({
    queryFn: () => getDashboardRecentActivity(limit),
    queryKey: [...DASHBOARD_RECENT_ACTIVITY_QUERY_KEY, limit],
    retry: false,
    staleTime: 30_000,
  })
}

export function useDashboardStatus() {
  return useQuery({
    queryFn: getDashboardStatus,
    queryKey: DASHBOARD_STATUS_QUERY_KEY,
    retry: false,
    staleTime: 30_000,
  })
}
