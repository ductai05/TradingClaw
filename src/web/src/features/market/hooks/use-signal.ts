import { useMemo } from "react"

import {
  buildIsolationFeaturesFromBars,
  buildKronosCandlesFromBars,
} from "@/features/ml/ml-api"
import {
  useIsolationForestAnomaly,
  useMlIsolationForestAnomalyHistory,
  useMlKronosForecastHistory,
  useKronosForecast,
} from "@/features/ml/hooks/use-ml"
import { useCandles } from "./use-candles"
import type { Timeframe } from "../types"

const SIGNAL_CANDLE_LIMIT = 120
const KRONOS_CANDLE_WINDOW = 96
const KRONOS_HORIZON = 12

export function useMlSignal(symbol: string, timeframe: Timeframe) {
  const candles = useCandles(symbol, "binance", timeframe, SIGNAL_CANDLE_LIMIT)
  const kronosCandles = useMemo(
    () => buildKronosCandlesFromBars(candles.data?.slice(-KRONOS_CANDLE_WINDOW) ?? []),
    [candles.data],
  )
  const anomalyFeatures = useMemo(
    () => buildIsolationFeaturesFromBars(candles.data ?? []),
    [candles.data],
  )

  const forecastRequest = useMemo(
    () =>
      kronosCandles.length > 0
        ? {
            symbol,
            interval: timeframe,
            horizon: KRONOS_HORIZON,
            candles: kronosCandles,
          }
        : null,
    [kronosCandles, symbol, timeframe],
  )
  const anomalyRequest = useMemo(
    () =>
      anomalyFeatures
        ? {
            symbol,
            interval: timeframe,
            features: anomalyFeatures,
          }
        : null,
    [anomalyFeatures, symbol, timeframe],
  )
  const historyParams = useMemo(
    () => ({
      includeExpired: true,
      limit: 1,
      symbol,
      timeframe,
    }),
    [symbol, timeframe],
  )

  const forecast = useKronosForecast(forecastRequest, {
    enabled: candles.isSuccess,
  })
  const anomaly = useIsolationForestAnomaly(anomalyRequest, {
    enabled: candles.isSuccess,
  })
  const forecastHistory = useMlKronosForecastHistory(historyParams, {
    enabled: Boolean(symbol && timeframe),
  })
  const anomalyHistory = useMlIsolationForestAnomalyHistory(historyParams, {
    enabled: Boolean(symbol && timeframe),
  })

  return {
    anomaly,
    anomalyHistory,
    candles,
    forecast,
    forecastHistory,
    hasSafeMarketWindow: kronosCandles.length > 0 && Boolean(anomalyFeatures),
    symbol,
    timeframe,
  }
}
