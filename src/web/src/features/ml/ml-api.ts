import { z } from "zod"

import { api } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import type { CandleBar } from "@/types/market"

export type MlAvailabilityState = "available" | "degraded" | "unavailable" | "timeout"
export type MlErrorCode =
  | "unavailable"
  | "timeout"
  | "invalid_request"
  | "model_error"
  | "upstream_error"
  | "ml_service_not_configured"
export type MlUiState =
  | "idle"
  | "loading"
  | "success"
  | "unavailable"
  | "timeout"
  | "invalid_request"
  | "model_error"
  | "upstream_error"
  | "degraded"

export interface MlModelAvailability {
  state: MlAvailabilityState
  modelName: string | null
  modelVersion: string | null
  reason: MlErrorCode | null
  message: string | null
  uiState: MlUiState
}

export interface MlStatus {
  state: MlAvailabilityState
  gatewayStatus: MlAvailabilityState
  kronos: MlModelAvailability
  finbert: MlModelAvailability
  isolationForest: MlModelAvailability
  checkedAt: string
  unavailableReason: MlErrorCode | null
  message: string | null
  uiState: MlUiState
}

export interface KronosCandleInput {
  timestamp: string
  open: string
  high: string
  low: string
  close: string
  volume: string
}

export interface KronosForecastRequest {
  symbol: string
  interval: string
  horizon: number
  candles: KronosCandleInput[]
}

export interface KronosForecastPoint {
  timestamp: string
  open: number | null
  high: number | null
  low: number | null
  close: number | null
  volume: number | null
}

export interface KronosForecast {
  state: MlAvailabilityState
  symbol: string
  interval: string
  horizon: number
  points: KronosForecastPoint[]
  confidence: number | null
  modelName: string | null
  modelVersion: string | null
  generatedAt: string
  unavailableReason: MlErrorCode | null
  message: string | null
  advisory: "not_trading_advice"
  uiState: MlUiState
}

export interface FinBertSentimentRequest {
  text: string
  source_ref?: string | null
}

export interface FinBertSentiment {
  state: MlAvailabilityState
  label: "positive" | "negative" | "neutral" | "unknown" | null
  score: number | null
  confidence: number | null
  probabilities: Record<string, number>
  modelName: string | null
  modelVersion: string | null
  generatedAt: string
  unavailableReason: MlErrorCode | null
  message: string | null
  uiState: MlUiState
}

export interface IsolationForestAnomalyRequest {
  features: number[]
  symbol?: string | null
  interval?: string | null
}

export interface IsolationForestAnomaly {
  state: MlAvailabilityState
  symbol: string | null
  interval: string | null
  isAnomaly: boolean | null
  anomalyScore: number | null
  threshold: number | null
  severity: "low" | "medium" | "high" | "unknown" | null
  modelName: string | null
  modelVersion: string | null
  generatedAt: string
  unavailableReason: MlErrorCode | null
  message: string | null
  uiState: MlUiState
}

const availabilityStateSchema = z.enum(["available", "degraded", "unavailable", "timeout"])
const mlErrorCodeSchema = z.enum([
  "unavailable",
  "timeout",
  "invalid_request",
  "model_error",
  "upstream_error",
  "ml_service_not_configured",
])
const nullableStringSchema = z.string().nullable().optional()
const decimalValueSchema = z.union([z.string(), z.number()]).nullable().optional()

const modelAvailabilitySchema = z.object({
  state: availabilityStateSchema,
  model_name: nullableStringSchema,
  model_version: nullableStringSchema,
  reason: mlErrorCodeSchema.nullable().optional(),
  message: nullableStringSchema,
})

const mlStatusSchema = z.object({
  state: availabilityStateSchema,
  gateway_status: availabilityStateSchema,
  kronos: modelAvailabilitySchema,
  finbert: modelAvailabilitySchema,
  isolation_forest: modelAvailabilitySchema,
  checked_at: z.string(),
  unavailable_reason: mlErrorCodeSchema.nullable().optional(),
  message: nullableStringSchema,
})

const ML_GATEWAY_CLIENT_TIMEOUT_MS = 15_000

const kronosForecastPointSchema = z.object({
  timestamp: z.string(),
  open: decimalValueSchema,
  high: decimalValueSchema,
  low: decimalValueSchema,
  close: decimalValueSchema,
  volume: decimalValueSchema,
})

const kronosForecastSchema = z.object({
  state: availabilityStateSchema,
  symbol: z.string(),
  interval: z.string(),
  horizon: z.number(),
  points: z.array(kronosForecastPointSchema).default([]),
  confidence: decimalValueSchema,
  model_name: nullableStringSchema,
  model_version: nullableStringSchema,
  generated_at: z.string(),
  unavailable_reason: mlErrorCodeSchema.nullable().optional(),
  message: nullableStringSchema,
  advisory: z.literal("not_trading_advice").default("not_trading_advice"),
})

const finbertSentimentSchema = z.object({
  state: availabilityStateSchema,
  label: z.enum(["positive", "negative", "neutral", "unknown"]).nullable().optional(),
  score: decimalValueSchema,
  confidence: decimalValueSchema,
  probabilities: z.record(z.string(), z.union([z.string(), z.number()])).default({}),
  model_name: nullableStringSchema,
  model_version: nullableStringSchema,
  generated_at: z.string(),
  unavailable_reason: mlErrorCodeSchema.nullable().optional(),
  message: nullableStringSchema,
})

const isolationForestAnomalySchema = z.object({
  state: availabilityStateSchema,
  symbol: nullableStringSchema,
  interval: nullableStringSchema,
  is_anomaly: z.boolean().nullable().optional(),
  anomaly_score: decimalValueSchema,
  threshold: decimalValueSchema,
  severity: z.enum(["low", "medium", "high", "unknown"]).nullable().optional(),
  model_name: nullableStringSchema,
  model_version: nullableStringSchema,
  generated_at: z.string(),
  unavailable_reason: mlErrorCodeSchema.nullable().optional(),
  message: nullableStringSchema,
})

function numberOrNull(value: unknown) {
  if (value === null || value === undefined || value === "") return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function finiteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

function decimalString(value: number) {
  return Number.isFinite(value) ? String(value) : "0"
}

export function mlUiStateFrom(state: MlAvailabilityState, reason?: MlErrorCode | null): MlUiState {
  if (reason === "timeout" || state === "timeout") return "timeout"
  if (reason === "invalid_request") return "invalid_request"
  if (reason === "model_error") return "model_error"
  if (reason === "upstream_error") return "upstream_error"
  if (state === "available") return "success"
  if (state === "degraded") return "degraded"
  return "unavailable"
}

export function mlStateLabel(state: MlUiState) {
  const labels: Record<MlUiState, string> = {
    idle: "Idle",
    loading: "Loading",
    success: "Available",
    unavailable: "Unavailable",
    timeout: "Timeout",
    invalid_request: "Invalid request",
    model_error: "Model error",
    upstream_error: "Upstream error",
    degraded: "Degraded",
  }
  return labels[state]
}

export function mlStateMessage(
  state: MlUiState,
  message?: string | null,
  fallback = "ML gateway data is unavailable from the backend.",
) {
  if (message) return message
  if (state === "timeout") return "The ML gateway request timed out."
  if (state === "invalid_request") return "The ML gateway rejected the request values."
  if (state === "model_error") return "The upstream model could not produce a safe result."
  if (state === "upstream_error") return "The upstream ML service returned an error."
  if (state === "degraded") return "The ML gateway is degraded."
  return fallback
}

function mapModelAvailability(raw: z.infer<typeof modelAvailabilitySchema>): MlModelAvailability {
  const reason = raw.reason ?? null
  const state = raw.state
  return {
    state,
    modelName: raw.model_name ?? null,
    modelVersion: raw.model_version ?? null,
    reason,
    message: raw.message ?? null,
    uiState: mlUiStateFrom(state, reason),
  }
}

export function mapMlStatusDto(raw: unknown): MlStatus {
  const parsed = mlStatusSchema.parse(raw)
  const reason = parsed.unavailable_reason ?? null
  return {
    state: parsed.state,
    gatewayStatus: parsed.gateway_status,
    kronos: mapModelAvailability(parsed.kronos),
    finbert: mapModelAvailability(parsed.finbert),
    isolationForest: mapModelAvailability(parsed.isolation_forest),
    checkedAt: parsed.checked_at,
    unavailableReason: reason,
    message: parsed.message ?? null,
    uiState: mlUiStateFrom(parsed.state, reason),
  }
}

export function mapKronosForecastDto(raw: unknown): KronosForecast {
  const parsed = kronosForecastSchema.parse(raw)
  const reason = parsed.unavailable_reason ?? null
  return {
    state: parsed.state,
    symbol: parsed.symbol,
    interval: parsed.interval,
    horizon: parsed.horizon,
    points: parsed.points.map((point) => ({
      timestamp: point.timestamp,
      open: numberOrNull(point.open),
      high: numberOrNull(point.high),
      low: numberOrNull(point.low),
      close: numberOrNull(point.close),
      volume: numberOrNull(point.volume),
    })),
    confidence: numberOrNull(parsed.confidence),
    modelName: parsed.model_name ?? null,
    modelVersion: parsed.model_version ?? null,
    generatedAt: parsed.generated_at,
    unavailableReason: reason,
    message: parsed.message ?? null,
    advisory: parsed.advisory,
    uiState: mlUiStateFrom(parsed.state, reason),
  }
}

export function mapFinBertSentimentDto(raw: unknown): FinBertSentiment {
  const parsed = finbertSentimentSchema.parse(raw)
  const reason = parsed.unavailable_reason ?? null
  return {
    state: parsed.state,
    label: parsed.label ?? null,
    score: numberOrNull(parsed.score),
    confidence: numberOrNull(parsed.confidence),
    probabilities: Object.fromEntries(
      Object.entries(parsed.probabilities).map(([key, value]) => [key, numberOrNull(value) ?? 0]),
    ),
    modelName: parsed.model_name ?? null,
    modelVersion: parsed.model_version ?? null,
    generatedAt: parsed.generated_at,
    unavailableReason: reason,
    message: parsed.message ?? null,
    uiState: mlUiStateFrom(parsed.state, reason),
  }
}

export function mapIsolationForestAnomalyDto(raw: unknown): IsolationForestAnomaly {
  const parsed = isolationForestAnomalySchema.parse(raw)
  const reason = parsed.unavailable_reason ?? null
  return {
    state: parsed.state,
    symbol: parsed.symbol ?? null,
    interval: parsed.interval ?? null,
    isAnomaly: parsed.is_anomaly ?? null,
    anomalyScore: numberOrNull(parsed.anomaly_score),
    threshold: numberOrNull(parsed.threshold),
    severity: parsed.severity ?? null,
    modelName: parsed.model_name ?? null,
    modelVersion: parsed.model_version ?? null,
    generatedAt: parsed.generated_at,
    unavailableReason: reason,
    message: parsed.message ?? null,
    uiState: mlUiStateFrom(parsed.state, reason),
  }
}

export function buildKronosCandlesFromBars(candles: CandleBar[]): KronosCandleInput[] {
  return candles
    .filter(
      (candle) =>
        finiteNumber(candle.time) &&
        finiteNumber(candle.open) &&
        finiteNumber(candle.high) &&
        finiteNumber(candle.low) &&
        finiteNumber(candle.close) &&
        finiteNumber(candle.volume) &&
        candle.open > 0 &&
        candle.high > 0 &&
        candle.low > 0 &&
        candle.close > 0 &&
        candle.volume >= 0,
    )
    .map((candle) => ({
      timestamp: new Date(candle.time * 1000).toISOString(),
      open: decimalString(candle.open),
      high: decimalString(candle.high),
      low: decimalString(candle.low),
      close: decimalString(candle.close),
      volume: decimalString(candle.volume),
    }))
}

export function buildIsolationFeaturesFromBars(candles: CandleBar[]) {
  const validCandles = candles.filter(
    (candle) =>
      finiteNumber(candle.close) &&
      finiteNumber(candle.high) &&
      finiteNumber(candle.low) &&
      finiteNumber(candle.volume) &&
      candle.close > 0 &&
      candle.high > 0 &&
      candle.low > 0 &&
      candle.volume >= 0,
  )
  const latest = validCandles.at(-1)
  if (!latest) return null

  const previous = validCandles.at(-2)
  const changePercent = previous?.close ? ((latest.close - previous.close) / previous.close) * 100 : 0
  const rangePercent = ((latest.high - latest.low) / latest.close) * 100
  const features = [latest.close, latest.volume, changePercent, rangePercent]
  return features.every(Number.isFinite) ? features : null
}

export async function getMlStatus() {
  const raw = await api.get<unknown>(API_ENDPOINTS.mlStatus, {
    timeout: ML_GATEWAY_CLIENT_TIMEOUT_MS,
  })
  return mapMlStatusDto(raw)
}

export async function getKronosForecast(input: KronosForecastRequest) {
  const raw = await api.post<unknown>(API_ENDPOINTS.mlKronosForecast, input, {
    timeout: ML_GATEWAY_CLIENT_TIMEOUT_MS,
  })
  return mapKronosForecastDto(raw)
}

export async function getFinBertSentiment(input: FinBertSentimentRequest) {
  const raw = await api.post<unknown>(API_ENDPOINTS.mlFinbertSentiment, input, {
    timeout: ML_GATEWAY_CLIENT_TIMEOUT_MS,
  })
  return mapFinBertSentimentDto(raw)
}

export async function getIsolationForestAnomaly(input: IsolationForestAnomalyRequest) {
  const raw = await api.post<unknown>(API_ENDPOINTS.mlIsolationForestAnomaly, input, {
    timeout: ML_GATEWAY_CLIENT_TIMEOUT_MS,
  })
  return mapIsolationForestAnomalyDto(raw)
}
