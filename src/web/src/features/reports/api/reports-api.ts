import { z } from "zod"

import {
  buildIsolationFeaturesFromBars,
  buildKronosCandlesFromBars,
  getIsolationForestAnomaly,
  getKronosForecast,
  mlStateMessage,
  type IsolationForestAnomaly,
  type KronosForecast,
} from "@/features/ml/ml-api"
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

function unavailablePanelData<T>(message: string): ReportPanelData<T> {
  return {
    data: [],
    status: {
      state: "unavailable",
      message,
    },
  }
}

export function mockPanelData<T>(data: T[], message = "Demo fallback data is enabled."): ReportPanelData<T> {
  return {
    data,
    status: {
      state: "success",
      message,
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

async function getReportCandleBars(symbol = REPORT_SYMBOL, period: ReportPeriodValue = "this-week") {
  const raw = await api.get<unknown>(`/market-data/binance/ohlcv/${symbol}`, {
    params: buildCandleQuery(period),
  })
  return mapCandlesToBars(raw)
}

export async function getReportKronosForecast(
  symbol = REPORT_SYMBOL,
  period: ReportPeriodValue = "this-week",
): Promise<ReportPanelData<PriceForecast>> {
  const selectedPeriod = getReportPeriod(period)
  const candles = await getReportCandleBars(symbol, period)
  const mlCandles = buildKronosCandlesFromBars(candles.slice(-96))
  if (!mlCandles.length) {
    return unavailablePanelData("Kronos requires a safe OHLCV candle window from the backend.")
  }
  const response = await getKronosForecast({
    symbol,
    interval: selectedPeriod.interval,
    horizon: 12,
    candles: mlCandles,
  })
  return mapKronosForecastToReportData(candles, response)
}

export async function getReportIsolationAnomaly(
  symbol = REPORT_SYMBOL,
  period: ReportPeriodValue = "this-week",
): Promise<ReportPanelData<AnomalyEvent>> {
  const selectedPeriod = getReportPeriod(period)
  const candles = await getReportCandleBars(symbol, period)
  const features = buildIsolationFeaturesFromBars(candles)
  if (!features) {
    return unavailablePanelData("Isolation Forest requires a safe market feature vector from backend candles.")
  }
  const response = await getIsolationForestAnomaly({
    symbol,
    interval: selectedPeriod.interval,
    features,
  })
  return mapIsolationAnomalyToReportData(candles, response)
}

export async function getReportAlerts(limit = 10) {
  const raw = await api.get<unknown>(API_ENDPOINTS.monitorAlerts, { params: { limit } })
  return mapAlertsToAnomalies(raw)
}

export async function getReportSignals() {
  const raw = await api.get<unknown>(API_ENDPOINTS.botSimulations)
  return mapSimulationsToSignals(raw)
}

export async function getReportSentiment(): Promise<ReportPanelData<SentimentPoint>> {
  return unavailablePanelData(
    "FinBERT requires backend-approved text or news input. No sanitized news source is available in Phase F1.",
  )
}
