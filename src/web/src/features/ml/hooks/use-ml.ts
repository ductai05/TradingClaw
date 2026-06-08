import { useQuery } from "@tanstack/react-query"

import {
  getFinBertSentiment,
  getIsolationForestAnomaly,
  getKronosForecast,
  getMlStatus,
  type FinBertSentimentRequest,
  type IsolationForestAnomalyRequest,
  type KronosForecastRequest,
} from "../ml-api"

export const ML_STATUS_QUERY_KEY = ["ml", "status"] as const
export const ML_KRONOS_QUERY_KEY = ["ml", "kronos", "forecast"] as const
export const ML_FINBERT_QUERY_KEY = ["ml", "finbert", "sentiment"] as const
export const ML_ISOLATION_FOREST_QUERY_KEY = ["ml", "isolation-forest", "anomaly"] as const

interface MlQueryOptions {
  enabled?: boolean
}

export function useMlStatus(options: MlQueryOptions = {}) {
  return useQuery({
    queryFn: getMlStatus,
    queryKey: ML_STATUS_QUERY_KEY,
    retry: false,
    staleTime: 30_000,
    enabled: options.enabled ?? true,
  })
}

export function useKronosForecast(
  request: KronosForecastRequest | null,
  options: MlQueryOptions = {},
) {
  return useQuery({
    queryFn: () => getKronosForecast(request as KronosForecastRequest),
    queryKey: [
      ...ML_KRONOS_QUERY_KEY,
      request?.symbol,
      request?.interval,
      request?.horizon,
      request?.candles.at(-1)?.timestamp,
      request?.candles.length,
    ],
    retry: false,
    staleTime: 30_000,
    enabled: Boolean(request && request.candles.length > 0 && (options.enabled ?? true)),
  })
}

export function useFinBertSentiment(
  request: FinBertSentimentRequest | null,
  options: MlQueryOptions = {},
) {
  return useQuery({
    queryFn: () => getFinBertSentiment(request as FinBertSentimentRequest),
    queryKey: [...ML_FINBERT_QUERY_KEY, request?.source_ref, request?.text.length],
    retry: false,
    staleTime: 30_000,
    enabled: Boolean(request?.text && (options.enabled ?? true)),
  })
}

export function useIsolationForestAnomaly(
  request: IsolationForestAnomalyRequest | null,
  options: MlQueryOptions = {},
) {
  return useQuery({
    queryFn: () => getIsolationForestAnomaly(request as IsolationForestAnomalyRequest),
    queryKey: [
      ...ML_ISOLATION_FOREST_QUERY_KEY,
      request?.symbol,
      request?.interval,
      request?.features.join(","),
    ],
    retry: false,
    staleTime: 30_000,
    enabled: Boolean(request && request.features.length > 0 && (options.enabled ?? true)),
  })
}
