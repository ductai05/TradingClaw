import { z } from "zod"

import { api } from "@/lib/api-client"
import { mapBackendCandle } from "@/lib/api-mappers"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { AlertListSchema } from "@/types/alerts"
import { BotSimulationSchema } from "@/types/bot"
import { BackendCandleSchema, CandleBarSchema } from "@/types/market"
import type {
  AnomalyEvent,
  PriceForecast,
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

export function mapCandlesToForecast(raw: unknown): PriceForecast[] {
  const candles = z.array(BackendCandleSchema).parse(raw)
  return z.array(CandleBarSchema).parse(candles.map(mapBackendCandle)).map((candle) => ({
    time: candle.time,
    price: candle.close,
    predictedPrice: candle.close,
    upperBand: candle.high,
    lowerBand: candle.low,
  }))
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

export async function getReportAlerts(limit = 10) {
  const raw = await api.get<unknown>(API_ENDPOINTS.monitorAlerts, { params: { limit } })
  return mapAlertsToAnomalies(raw)
}

export async function getReportSignals() {
  const raw = await api.get<unknown>(API_ENDPOINTS.botSimulations)
  return mapSimulationsToSignals(raw)
}

export async function getReportSentiment(): Promise<SentimentPoint[]> {
  return []
}
