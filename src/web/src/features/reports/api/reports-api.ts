import { z } from "zod"

import {
  getMlIsolationForestAnomalyHistory,
  getMlKronosForecastHistory,
  mlStateMessage,
  mlUiStateFromHistory,
  type MlAnomalyHistoryRecord,
  type MlAnomalyHistoryResponse,
  type MlForecastHistoryRecord,
  type MlForecastHistoryResponse,
  type MlSentimentHistoryRecord,
  type MlSentimentHistoryResponse,
  type IsolationForestAnomaly,
  type KronosForecast,
} from "@/features/ml/ml-api"
import { getDashboardNews } from "@/features/dashboard/dashboard-api"
import { api } from "@/lib/api-client"
import { mapBackendCandle } from "@/lib/api-mappers"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { AlertListSchema } from "@/types/alerts"
import { BotSimulationSchema } from "@/types/bot"
import { BackendCandleSchema, CandleBarSchema, type CandleBar } from "@/types/market"
import type {
  AnomalyEvent,
  PriceForecast,
  ReportPanelData,
  ReportPanelStatus,
  ReportPeriod,
  ReportPeriodValue,
  SentimentPoint,
  SignalRecord,
} from "../types"

export const REPORT_SYMBOL = "BTCUSDT"

export const REPORT_PERIODS: ReportPeriod[] = [
  {
    value: "this-week",
    label: "This Week",
    rangeLabel: "Current week",
    interval: "1h",
    limit: 168,
  },
  {
    value: "last-week",
    label: "Last Week",
    rangeLabel: "Previous week",
    interval: "1h",
    limit: 168,
  },
  {
    value: "this-month",
    label: "This Month",
    rangeLabel: "Current month",
    interval: "4h",
    limit: 180,
  },
  {
    value: "custom",
    label: "Custom",
    rangeLabel: "Custom range",
    interval: "1h",
    limit: 168,
  },
]

export function isReportsMockDataEnabled() {
  return import.meta.env.VITE_USE_MOCK_DATA === "true"
}

export function getReportPeriod(value: ReportPeriodValue) {
  return REPORT_PERIODS.find((period) => period.value === value) ?? REPORT_PERIODS[0]
}

export function buildCandleQuery(value: ReportPeriodValue) {
  const period = getReportPeriod(value)
  return {
    interval: period.interval,
    limit: period.limit,
  }
}

export function mockPanelData<T>(data: T[], message = "Demo fallback data is enabled."): ReportPanelData<T> {
  return {
    data,
    status: {
      state: "success",
      message,
      isMock: true,
      source: "mock_fixture",
    },
  }
}

function toNumber(value: string | number | null | undefined) {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

function words(value: string) {
  return value.replaceAll("_", " ")
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function timestampSeconds(value: string) {
  const parsed = new Date(value).getTime()
  return Number.isFinite(parsed) ? Math.floor(parsed / 1000) : 0
}

function metadataString(metadata: Record<string, unknown>, key: string) {
  const value = metadata[key]
  return typeof value === "string" && value.trim() ? value : null
}

function metadataNumber(metadata: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = metadata[key]
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

function statusFromHistory(
  state: "available" | "empty" | "unavailable",
  message: string | null | undefined,
  emptyMessage: string,
  unavailableMessage: string,
): ReportPanelStatus {
  const uiState = mlUiStateFromHistory(state)
  return {
    state: uiState,
    message: message ?? (state === "empty" ? emptyMessage : mlStateMessage(uiState, null, unavailableMessage)),
    source: "ml_result_persistence",
  }
}

function statusFromForecastHistory(
  state: "available" | "empty" | "unavailable",
  message: string | null | undefined,
  record?: MlForecastHistoryRecord,
): ReportPanelStatus {
  return {
    ...statusFromHistory(
      state,
      message,
      "No persisted Kronos forecast history is available for this symbol and period.",
      "Kronos forecast history is unavailable from ML result persistence.",
    ),
    modelName: metadataString(record?.metadata ?? {}, "model_name") ?? "Kronos",
    modelVersion: metadataString(record?.metadata ?? {}, "model_version"),
    generatedAt: record?.generatedAt ?? null,
    expiresAt: record?.expiresAt ?? null,
    isStale: record?.isStale ?? false,
    advisory: record?.advisory ?? "not_trading_advice",
  }
}

function statusFromSentimentHistory(
  state: "available" | "empty" | "unavailable",
  message: string | null | undefined,
  record?: MlSentimentHistoryRecord,
): ReportPanelStatus {
  return {
    ...statusFromHistory(
      state,
      message,
      "No persisted FinBERT sentiment history is available for this symbol.",
      "FinBERT sentiment history is unavailable from ML result persistence.",
    ),
    modelName: metadataString(record?.metadata ?? {}, "model_name") ?? "FinBERT",
    modelVersion: metadataString(record?.metadata ?? {}, "model_version"),
    generatedAt: record?.generatedAt ?? null,
    expiresAt: record?.expiresAt ?? null,
    isStale: record?.isStale ?? false,
    advisory: "not_trading_advice",
  }
}

function statusFromAnomalyHistory(
  state: "available" | "empty" | "unavailable",
  message: string | null | undefined,
  record?: MlAnomalyHistoryRecord,
): ReportPanelStatus {
  return {
    ...statusFromHistory(
      state,
      message,
      "No persisted Isolation Forest anomaly history is available for this symbol and period.",
      "Isolation Forest anomaly history is unavailable from ML result persistence.",
    ),
    modelName: metadataString(record?.metadata ?? {}, "model_name") ?? "Isolation Forest",
    modelVersion: metadataString(record?.metadata ?? {}, "model_version"),
    generatedAt: record?.generatedAt ?? null,
    expiresAt: record?.expiresAt ?? null,
    isStale: record?.isStale ?? false,
    advisory: "not_trading_advice",
  }
}

function severityForAlert(alertType: string): AnomalyEvent["severity"] {
  const normalized = alertType.toLowerCase()
  if (normalized.includes("stop_loss") || normalized.includes("risk")) return "high"
  if (normalized.includes("trigger") || normalized.includes("take") || normalized.includes("trailing")) {
    return "medium"
  }
  return "low"
}

function signalTypeForSimulation(simulationType: string, alertType?: string): SignalRecord["type"] {
  const source = `${simulationType} ${alertType ?? ""}`.toLowerCase()
  if (source.includes("buy")) return "BUY"
  return "SELL"
}

function confidenceForStatus(status: string) {
  if (status === "TRIGGERED") return 0.8
  if (status === "RUNNING") return 0.6
  return 0.4
}

function mapCandlesToBars(raw: unknown): CandleBar[] {
  const candles = z.array(BackendCandleSchema).parse(raw)
  return z.array(CandleBarSchema).parse(candles.map(mapBackendCandle))
}

export function mapCandlesToForecast(raw: unknown): PriceForecast[] {
  return mapCandlesToBars(raw).map((candle) => ({
    time: candle.time,
    price: candle.close,
    predictedPrice: candle.close,
    upperBand: candle.high,
    lowerBand: candle.low,
  }))
}

function statusFromKronos(response: KronosForecast): ReportPanelStatus {
  return {
    state: response.uiState,
    message: mlStateMessage(response.uiState, response.message, "Kronos forecast is unavailable from the ML gateway."),
    modelName: response.modelName,
    modelVersion: response.modelVersion,
    generatedAt: response.generatedAt,
    advisory: response.advisory,
  }
}

function statusFromAnomaly(response: IsolationForestAnomaly): ReportPanelStatus {
  return {
    state: response.uiState,
    message: mlStateMessage(response.uiState, response.message, "Isolation Forest anomaly result is unavailable from the ML gateway."),
    modelName: response.modelName,
    modelVersion: response.modelVersion,
    generatedAt: response.generatedAt,
  }
}

export function mapKronosForecastToReportData(
  candles: CandleBar[],
  response: KronosForecast,
): ReportPanelData<PriceForecast> {
  const status = statusFromKronos(response)
  if (response.uiState !== "success") {
    return { data: [], status }
  }

  const historical: PriceForecast[] = candles.map((candle) => ({
    time: candle.time,
    price: candle.close,
    predictedPrice: candle.close,
    upperBand: candle.high,
    lowerBand: candle.low,
  }))
  const future: PriceForecast[] = response.points
    .map((point) => {
      const predictedPrice = point.close
      if (predictedPrice === null) return null
      return {
        time: Math.floor(new Date(point.timestamp).getTime() / 1000),
        price: 0,
        predictedPrice,
        upperBand: point.high ?? predictedPrice,
        lowerBand: point.low ?? predictedPrice,
      }
    })
    .filter((point): point is PriceForecast => Boolean(point))

  return {
    data: [...historical, ...future],
    status,
  }
}

export function mapIsolationAnomalyToReportData(
  candles: CandleBar[],
  response: IsolationForestAnomaly,
): ReportPanelData<AnomalyEvent> {
  const status = statusFromAnomaly(response)
  if (response.uiState !== "success") {
    return { data: [], status }
  }

  const latest = candles.at(-1)
  if (!response.isAnomaly || !latest) {
    return {
      data: [],
      status: {
        ...status,
        message: response.message ?? "No anomaly detected by Isolation Forest for the latest report candle.",
      },
    }
  }

  return {
    data: [
      {
        id: `${response.symbol ?? REPORT_SYMBOL}-${response.generatedAt}`,
        time: Math.floor(new Date(response.generatedAt).getTime() / 1000),
        price: latest.close,
        severity: response.severity === "unknown" || !response.severity ? "low" : response.severity,
        description: `${response.symbol ?? REPORT_SYMBOL} Isolation Forest anomaly score ${response.anomalyScore ?? "unavailable"}`,
      },
    ],
    status,
  }
}

export function mapKronosHistoryToReportData(
  response: MlForecastHistoryResponse,
): ReportPanelData<PriceForecast> {
  const record = response.forecasts[0]
  const status = statusFromForecastHistory(response.state, response.message, record)
  if (response.uiState !== "success" || !record) {
    return { data: [], status }
  }

  const data = record.forecastPoints
    .map((point) => {
      if (point.close === null) return null
      return {
        time: timestampSeconds(point.timestamp),
        price: 0,
        predictedPrice: point.close,
        upperBand: point.high ?? point.close,
        lowerBand: point.low ?? point.close,
      }
    })
    .filter((point): point is PriceForecast => Boolean(point))
    .sort((a, b) => a.time - b.time)

  return {
    data,
    status: {
      ...status,
      message: data.length
        ? status.message
        : "Persisted Kronos forecast history exists, but no displayable forecast points were returned.",
    },
  }
}

export function mapFinBertHistoryToReportData(
  response: MlSentimentHistoryResponse,
): ReportPanelData<SentimentPoint> {
  const latest = response.sentiment[0]
  const status = statusFromSentimentHistory(response.state, response.message, latest)
  if (response.uiState !== "success" || response.sentiment.length === 0) {
    return { data: [], status }
  }

  const data = response.sentiment
    .map((item) => {
      const confidence = item.confidence ?? item.score ?? 0
      const signedScore =
        item.label === "positive"
          ? confidence
          : item.label === "negative"
            ? -confidence
            : 0
      const label: SentimentPoint["label"] =
        item.label === "positive" ? "Bullish" : item.label === "negative" ? "Bearish" : "Neutral"
      return {
        time: timestampSeconds(item.generatedAt),
        score: clamp(signedScore, -1, 1),
        label,
        fearGreedIndex: Math.round(clamp(50 + signedScore * 50, 0, 100)),
        isStale: item.isStale,
        sourceLabel: item.sanitizedTitle ?? item.sourceReference,
      }
    })
    .sort((a, b) => a.time - b.time)

  return { data, status }
}

export function mapIsolationHistoryToReportData(
  response: MlAnomalyHistoryResponse,
): ReportPanelData<AnomalyEvent> {
  const latest = response.anomalies[0]
  const status = statusFromAnomalyHistory(response.state, response.message, latest)
  if (response.uiState !== "success" || response.anomalies.length === 0) {
    return { data: [], status }
  }

  return {
    data: response.anomalies.map((anomaly) => {
      const displayPrice = metadataNumber(anomaly.sourceFeatureWindow, [
        "latest_close",
        "last_close",
        "close",
        "price",
      ])
      const scoreText = anomaly.anomalyScore === null ? "unavailable" : anomaly.anomalyScore.toFixed(4)
      return {
        id: anomaly.id,
        time: timestampSeconds(anomaly.generatedAt),
        price: displayPrice,
        severity: anomaly.severity === "unknown" ? "low" : anomaly.severity,
        description: `${anomaly.symbol} Isolation Forest ${anomaly.isAnomaly ? "anomaly" : "score"} ${scoreText}`,
        isStale: anomaly.isStale,
      }
    }),
    status,
  }
}

export function mapAlertsToAnomalies(raw: unknown): AnomalyEvent[] {
  const parsed = AlertListSchema.parse(raw)
  return parsed.alerts.map((alert) => ({
    id: alert.alert_id,
    time: Math.floor(new Date(alert.created_at).getTime() / 1000),
    price: toNumber(alert.trigger_price || alert.tick.price),
    severity: severityForAlert(alert.alert_type),
    description: `${alert.tick.symbol} ${words(alert.alert_type)}`,
  }))
}

export function mapSimulationsToSignals(raw: unknown): SignalRecord[] {
  const simulations = z.array(BotSimulationSchema).parse(raw)
  return simulations.map((simulation) => {
    const latestAlert = simulation.alerts.at(-1)
    const sourceLabel = words(simulation.simulation_type)
    const statusLabel = words(simulation.status.toLowerCase())
    return {
      id: simulation.simulation_id,
      time: simulation.last_tick_at ?? simulation.updated_at ?? simulation.created_at,
      symbol: simulation.symbol,
      type: signalTypeForSimulation(simulation.simulation_type, latestAlert?.alert_type),
      confidence: confidenceForStatus(simulation.status),
      model: "Bot simulation",
      explanation: `Simulation ${statusLabel}: ${simulation.symbol} ${sourceLabel}${latestAlert ? ` at ${latestAlert.trigger_price}` : ""}.`,
      status: simulation.status,
    }
  })
}

export async function getReportCandles(symbol = REPORT_SYMBOL, period: ReportPeriodValue = "this-week") {
  const raw = await api.get<unknown>(`/market-data/binance/ohlcv/${symbol}`, {
    params: buildCandleQuery(period),
  })
  return mapCandlesToForecast(raw)
}

export async function getReportKronosForecast(
  symbol = REPORT_SYMBOL,
  period: ReportPeriodValue = "this-week",
): Promise<ReportPanelData<PriceForecast>> {
  const selectedPeriod = getReportPeriod(period)
  const response = await getMlKronosForecastHistory({
    includeExpired: true,
    limit: 1,
    symbol,
    timeframe: selectedPeriod.interval,
  })
  const forecast = mapKronosHistoryToReportData(response)

  // Without a forecast there is nothing to overlay history against.
  if (forecast.data.length === 0) {
    return forecast
  }

  // Prepend the actual (ground-truth) price history so the chart shows the
  // realized price leading up to the forecast, not just the predicted path.
  let history: PriceForecast[] = []
  try {
    history = await getReportCandles(symbol, period)
  } catch {
    history = []
  }

  const firstForecastTime = forecast.data[0]?.time ?? Number.POSITIVE_INFINITY
  const historyBeforeForecast = history
    .filter((point) => point.time < firstForecastTime)
    .map((point) => ({
      ...point,
      // Actual price is known; keep the predicted line flush with reality over
      // the historical window so divergence is only visible in the forecast zone.
      predictedPrice: point.price,
    }))

  return {
    data: [...historyBeforeForecast, ...forecast.data],
    status: forecast.status,
  }
}

export async function getReportIsolationAnomaly(
  symbol = REPORT_SYMBOL,
  period: ReportPeriodValue = "this-week",
): Promise<ReportPanelData<AnomalyEvent>> {
  const selectedPeriod = getReportPeriod(period)
  const response = await getMlIsolationForestAnomalyHistory({
    includeExpired: true,
    limit: 10,
    symbol,
    timeframe: selectedPeriod.interval,
  })
  return mapIsolationHistoryToReportData(response)
}

export async function getReportAlerts(limit = 10) {
  const raw = await api.get<unknown>(API_ENDPOINTS.monitorAlerts, { params: { limit } })
  return mapAlertsToAnomalies(raw)
}

export async function getReportSignals() {
  const raw = await api.get<unknown>(API_ENDPOINTS.botSimulations)
  return mapSimulationsToSignals(raw)
}

const SENTIMENT_TIMELINE_LIMIT = 14

/**
 * Market sentiment for the report symbol, derived from the FinBERT-scored news
 * feed (the same source the dashboard uses). The user-private ML sentiment
 * history is not populated by the background news pipeline, so the report reads
 * the shared news sentiment instead of that empty table.
 */
export async function getReportSentiment(symbol = REPORT_SYMBOL): Promise<ReportPanelData<SentimentPoint>> {
  const news = await getDashboardNews(50)

  const unavailableStatus = (state: ReportPanelStatus["state"], message: string): ReportPanelData<SentimentPoint> => ({
    data: [],
    status: {
      state,
      message,
      modelName: "FinBERT (news)",
      source: "dashboard_news",
      advisory: "not_trading_advice",
    },
  })

  if (news.state === "unavailable") {
    return unavailableStatus("unavailable", news.message ?? "News-derived sentiment is unavailable.")
  }

  const target = symbol.toUpperCase()
  const baseAsset = target.replace(/USDT$/i, "")
  const relevant = news.articles.filter((article) => {
    const assets = article.mentionedAssets.map((asset) => asset.toUpperCase())
    return assets.includes(target) || assets.includes(baseAsset)
  })

  const data: SentimentPoint[] = relevant
    .filter((article) => article.sentiment !== "unknown")
    .map((article) => {
      const confidence = article.confidence ?? 0.6
      const signedScore =
        article.sentiment === "positive"
          ? confidence
          : article.sentiment === "negative"
            ? -confidence
            : 0
      const label: SentimentPoint["label"] =
        article.sentiment === "positive" ? "Bullish" : article.sentiment === "negative" ? "Bearish" : "Neutral"
      return {
        time: timestampSeconds(article.publishedAt),
        score: clamp(signedScore, -1, 1),
        label,
        fearGreedIndex: Math.round(clamp(50 + signedScore * 50, 0, 100)),
        sourceLabel: article.title || article.source,
      }
    })
    .filter((point) => point.time > 0)
    .sort((a, b) => a.time - b.time)
    .slice(-SENTIMENT_TIMELINE_LIMIT)

  if (data.length === 0) {
    return unavailableStatus("empty", `No scored ${symbol} news sentiment is available yet.`)
  }

  return {
    data,
    status: {
      state: "success",
      modelName: "FinBERT (news)",
      source: "dashboard_news",
      generatedAt: new Date(data[data.length - 1].time * 1000).toISOString(),
      advisory: "not_trading_advice",
    },
  }
}
