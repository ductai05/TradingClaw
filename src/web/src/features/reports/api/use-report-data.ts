import { useQuery } from "@tanstack/react-query"

import {
  MOCK_ANOMALIES,
  MOCK_FORECAST,
  MOCK_SENTIMENT,
  MOCK_SIGNALS,
} from "../reports-mock-data"
import type { ReportPeriodValue } from "../types"
import {
  getReportIsolationAnomaly,
  getReportKronosForecast,
  getReportSentiment,
  getReportSignals,
  isReportsMockDataEnabled,
  mockPanelData,
} from "./reports-api"

export function useReportForecast(symbol: string, period: ReportPeriodValue) {
  const useMock = isReportsMockDataEnabled()
  return useQuery({
    queryKey: ["reports", "forecast", symbol, period, useMock],
    queryFn: () => (useMock ? Promise.resolve(mockPanelData(MOCK_FORECAST)) : getReportKronosForecast(symbol, period)),
    staleTime: 60_000,
    enabled: Boolean(symbol),
  })
}

export function useReportAnomalies(symbol: string, period: ReportPeriodValue) {
  const useMock = isReportsMockDataEnabled()
  return useQuery({
    queryKey: ["reports", "anomalies", symbol, period, useMock],
    queryFn: () => (useMock ? Promise.resolve(mockPanelData(MOCK_ANOMALIES)) : getReportIsolationAnomaly(symbol, period)),
    staleTime: 30_000,
    enabled: Boolean(symbol),
  })
}

export function useReportSignals() {
  const useMock = isReportsMockDataEnabled()
  return useQuery({
    queryKey: ["reports", "signals", useMock],
    queryFn: () => (useMock ? Promise.resolve(MOCK_SIGNALS) : getReportSignals()),
    staleTime: 30_000,
  })
}

export function useReportSentiment() {
  const useMock = isReportsMockDataEnabled()
  return useQuery({
    queryKey: ["reports", "sentiment", useMock],
    queryFn: () => (useMock ? Promise.resolve(mockPanelData(MOCK_SENTIMENT)) : getReportSentiment()),
    staleTime: 30_000,
  })
}
