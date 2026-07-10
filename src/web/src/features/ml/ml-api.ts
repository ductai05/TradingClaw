import { z } from "zod"

import { api } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import type { CandleBar } from "@/types/market"

export type MlAvailabilityState = "available" | "degraded" | "unavailable" | "timeout"
export type MlHistoryState = "available" | "empty" | "unavailable"
export type MlVisibility = "public_market" | "user_private"
export type MlHistoryModelFamily = "kronos" | "finbert" | "isolation_forest"
export type MlHistoryStatus =
  | "success"
  | "unavailable"
  | "timeout"
  | "invalid_request"
  | "model_error"
  | "upstream_error"
  | "degraded"
export type MlHistoryTimeframe =
  | "1m"
  | "3m"
  | "5m"
  | "15m"
  | "30m"
  | "1h"
  | "2h"
  | "4h"
  | "6h"
  | "8h"
  | "12h"
  | "1d"
  | "3d"
  | "1w"
  | "1M"
export type MlSentimentSourceType =
  | "news_article"
  | "market_update"
  | "operator_seed"
  | "user_private_note"
  | "external_reference"
export type MlSentimentLabel = "positive" | "negative" | "neutral" | "unknown"
export type MlAnomalySeverity = "low" | "medium" | "high" | "unknown"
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
  | "empty"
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

export interface MlHistoryListParams {
  limit?: number
  cursor?: string | null
  visibility?: MlVisibility | null
  includeExpired?: boolean
}

export interface MlModelRunHistoryParams extends MlHistoryListParams {
  modelFamily?: MlHistoryModelFamily | null
  status?: MlHistoryStatus | null
}

export interface MlForecastHistoryParams extends MlHistoryListParams {
  symbol?: string | null
  timeframe?: MlHistoryTimeframe | string | null
}

export interface MlSentimentHistoryParams extends MlHistoryListParams {
  symbol?: string | null
  sourceType?: MlSentimentSourceType | null
}

export interface MlAnomalyHistoryParams extends MlHistoryListParams {
  symbol?: string | null
  timeframe?: MlHistoryTimeframe | string | null
  severity?: MlAnomalySeverity | null
}

export interface MlHistoryResponseBase {
  state: MlHistoryState
  source: "ml_result_persistence"
  count: number
  limit: number
  nextCursor: string | null
  unavailableReason: "persistence_unavailable" | null
  message: string | null
  uiState: MlUiState
}

export interface MlModelRunHistoryRecord {
  id: string
  visibility: MlVisibility
  modelFamily: MlHistoryModelFamily
  modelName: string | null
  modelVersion: string | null
  status: MlHistoryStatus
  latencyMs: number | null
  requestHash: string
  inputSummary: Record<string, unknown>
  outputSummary: Record<string, unknown>
  errorCode: string | null
  errorMessage: string | null
  generatedAt: string
  expiresAt: string | null
  retentionPolicy: string | null
  retentionExpiresAt: string | null
  isStale: boolean
  metadata: Record<string, unknown>
}

export interface MlModelRunHistoryResponse extends MlHistoryResponseBase {
  runs: MlModelRunHistoryRecord[]
}

export interface MlForecastHistoryRecord {
  id: string
  modelRunId: string
  visibility: MlVisibility
  symbol: string
  timeframe: MlHistoryTimeframe | string
  horizon: number
  forecastPoints: KronosForecastPoint[]
  confidenceBands: unknown | null
  sourceCandleWindow: Record<string, unknown>
  advisory: "not_trading_advice"
  generatedAt: string
  expiresAt: string
  retentionPolicy: string | null
  retentionExpiresAt: string | null
  isStale: boolean
  metadata: Record<string, unknown>
}

export interface MlForecastHistoryResponse extends MlHistoryResponseBase {
  forecasts: MlForecastHistoryRecord[]
}

export interface MlSentimentHistoryRecord {
  id: string
  modelRunId: string
  visibility: MlVisibility
  symbol: string | null
  sourceType: MlSentimentSourceType
  sourceReference: string
  sourceProvider: string | null
  sourcePublishedAt: string | null
  sourceUrlHash: string | null
  sanitizedTitle: string | null
  sanitizedSnippet: string | null
  textHash: string
  label: MlSentimentLabel
  score: number | null
  confidence: number | null
  probabilities: Record<string, number>
  generatedAt: string
  expiresAt: string | null
  retentionPolicy: string | null
  retentionExpiresAt: string | null
  isStale: boolean
  metadata: Record<string, unknown>
}

export interface MlSentimentHistoryResponse extends MlHistoryResponseBase {
  sentiment: MlSentimentHistoryRecord[]
}

export interface MlAnomalyHistoryRecord {
  id: string
  modelRunId: string
  visibility: MlVisibility
  symbol: string
  timeframe: MlHistoryTimeframe | string
  anomalyScore: number | null
  threshold: number | null
  isAnomaly: boolean
  severity: MlAnomalySeverity
  sourceFeatureWindow: Record<string, unknown>
  generatedAt: string
  expiresAt: string | null
  retentionPolicy: string | null
  retentionExpiresAt: string | null
  isStale: boolean
  metadata: Record<string, unknown>
}

export interface MlAnomalyHistoryResponse extends MlHistoryResponseBase {
  anomalies: MlAnomalyHistoryRecord[]
}

const availabilityStateSchema = z.enum(["available", "degraded", "unavailable", "timeout"])
const historyStateSchema = z.enum(["available", "empty", "unavailable"])
const visibilitySchema = z.enum(["public_market", "user_private"])
const historyModelFamilySchema = z.enum(["kronos", "finbert", "isolation_forest"])
const historyStatusSchema = z.enum([
  "success",
  "unavailable",
  "timeout",
  "invalid_request",
  "model_error",
  "upstream_error",
  "degraded",
])
const historyTimeframeSchema = z.enum([
  "1m",
  "3m",
  "5m",
  "15m",
  "30m",
  "1h",
  "2h",
  "4h",
  "6h",
  "8h",
  "12h",
  "1d",
  "3d",
  "1w",
  "1M",
])
const sentimentSourceTypeSchema = z.enum([
  "news_article",
  "market_update",
  "operator_seed",
  "user_private_note",
  "external_reference",
])
const sentimentLabelSchema = z.enum(["positive", "negative", "neutral", "unknown"])
const anomalySeveritySchema = z.enum(["low", "medium", "high", "unknown"])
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
const safeRecordSchema = z.record(z.string(), z.unknown()).default({})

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

const historyBaseSchema = z.object({
  state: historyStateSchema,
  source: z.literal("ml_result_persistence").default("ml_result_persistence"),
  count: z.number().int().nonnegative().default(0),
  limit: z.number().int().positive(),
  next_cursor: nullableStringSchema,
  unavailable_reason: z.literal("persistence_unavailable").nullable().optional(),
  message: nullableStringSchema,
})

const modelRunHistoryRecordSchema = z.object({
  id: z.string(),
  visibility: visibilitySchema,
  model_family: historyModelFamilySchema,
  model_name: nullableStringSchema,
  model_version: nullableStringSchema,
  status: historyStatusSchema,
  latency_ms: z.number().int().nonnegative().nullable().optional(),
  request_hash: z.string(),
  input_summary: safeRecordSchema,
  output_summary: safeRecordSchema,
  error_code: nullableStringSchema,
  error_message: nullableStringSchema,
  generated_at: z.string(),
  expires_at: nullableStringSchema,
  retention_policy: nullableStringSchema,
  retention_expires_at: nullableStringSchema,
  is_stale: z.boolean().default(false),
  metadata: safeRecordSchema,
})

const modelRunHistoryResponseSchema = historyBaseSchema.extend({
  runs: z.array(modelRunHistoryRecordSchema).default([]),
})

const forecastHistoryRecordSchema = z.object({
  id: z.string(),
  model_run_id: z.string(),
  visibility: visibilitySchema,
  symbol: z.string(),
  timeframe: z.union([historyTimeframeSchema, z.string()]),
  horizon: z.number().int(),
  forecast_points: z.array(z.unknown()).default([]),
  confidence_bands: z.unknown().nullable().optional(),
  source_candle_window: safeRecordSchema,
  advisory: z.literal("not_trading_advice").default("not_trading_advice"),
  generated_at: z.string(),
  expires_at: z.string(),
  retention_policy: nullableStringSchema,
  retention_expires_at: nullableStringSchema,
  is_stale: z.boolean().default(false),
  metadata: safeRecordSchema,
})

const forecastHistoryResponseSchema = historyBaseSchema.extend({
  forecasts: z.array(forecastHistoryRecordSchema).default([]),
})

const sentimentHistoryRecordSchema = z.object({
  id: z.string(),
  model_run_id: z.string(),
  visibility: visibilitySchema,
  symbol: nullableStringSchema,
  source_type: sentimentSourceTypeSchema,
  source_reference: z.string(),
  source_provider: nullableStringSchema,
  source_published_at: nullableStringSchema,
  source_url_hash: nullableStringSchema,
  sanitized_title: nullableStringSchema,
  sanitized_snippet: nullableStringSchema,
  text_hash: z.string(),
  label: sentimentLabelSchema,
  score: decimalValueSchema,
  confidence: decimalValueSchema,
  probabilities: z.record(z.string(), z.union([z.string(), z.number()])).default({}),
  generated_at: z.string(),
  expires_at: nullableStringSchema,
  retention_policy: nullableStringSchema,
  retention_expires_at: nullableStringSchema,
  is_stale: z.boolean().default(false),
  metadata: safeRecordSchema,
})

const sentimentHistoryResponseSchema = historyBaseSchema.extend({
  sentiment: z.array(sentimentHistoryRecordSchema).default([]),
})

const anomalyHistoryRecordSchema = z.object({
  id: z.string(),
  model_run_id: z.string(),
  visibility: visibilitySchema,
  symbol: z.string(),
  timeframe: z.union([historyTimeframeSchema, z.string()]),
  anomaly_score: decimalValueSchema,
  threshold: decimalValueSchema,
  is_anomaly: z.boolean(),
  severity: anomalySeveritySchema,
  source_feature_window: safeRecordSchema,
  generated_at: z.string(),
  expires_at: nullableStringSchema,
  retention_policy: nullableStringSchema,
  retention_expires_at: nullableStringSchema,
  is_stale: z.boolean().default(false),
  metadata: safeRecordSchema,
})

const anomalyHistoryResponseSchema = historyBaseSchema.extend({
  anomalies: z.array(anomalyHistoryRecordSchema).default([]),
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
    empty: "No data yet",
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
  if (state === "empty") return "No persisted results yet."
  if (state === "timeout") return "The ML gateway request timed out."
  if (state === "invalid_request") return "The ML gateway rejected the request values."
  if (state === "model_error") return "The upstream model could not produce a safe result."
  if (state === "upstream_error") return "The upstream ML service returned an error."
  if (state === "degraded") return "The ML gateway is degraded."
  return fallback
}

export function mlUiStateFromHistory(state: MlHistoryState): MlUiState {
  if (state === "available") return "success"
  if (state === "empty") return "empty"
  return "unavailable"
}

export function mlUiStateFromHistoryStatus(status: MlHistoryStatus): MlUiState {
  if (status === "success") return "success"
  return status
}

function mapHistoryBase(raw: z.infer<typeof historyBaseSchema>): MlHistoryResponseBase {
  return {
    state: raw.state,
    source: raw.source,
    count: raw.count,
    limit: raw.limit,
    nextCursor: raw.next_cursor ?? null,
    unavailableReason: raw.unavailable_reason ?? null,
    message: raw.message ?? null,
    uiState: mlUiStateFromHistory(raw.state),
  }
}

function timestampOrFallback(value: unknown, fallback: string) {
  if (typeof value !== "string" || !value.trim()) return fallback
  return value
}

function mapForecastHistoryPoint(raw: unknown, fallbackTimestamp: string): KronosForecastPoint {
  if (typeof raw === "number" || typeof raw === "string") {
    return {
      timestamp: fallbackTimestamp,
      open: null,
      high: null,
      low: null,
      close: numberOrNull(raw),
      volume: null,
    }
  }

  const record =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {}
  const close = numberOrNull(record.close ?? record.predicted_price ?? record.predictedPrice ?? record.value)
  const high = numberOrNull(record.high ?? record.upper_band ?? record.upperBand)
  const low = numberOrNull(record.low ?? record.lower_band ?? record.lowerBand)

  return {
    timestamp: timestampOrFallback(record.timestamp ?? record.time ?? record.generated_at, fallbackTimestamp),
    open: numberOrNull(record.open),
    high,
    low,
    close,
    volume: numberOrNull(record.volume),
  }
}

function mapHistoryParams(params: Record<string, unknown> = {}) {
  const mapped: Record<string, unknown> = {}
  Object.entries(params).forEach(([key, value]) => {
    if (value === null || value === undefined || value === "") return
    mapped[key] = value
  })
  return mapped
}

function modelRunHistoryParams(params: MlModelRunHistoryParams = {}) {
  return mapHistoryParams({
    limit: params.limit,
    cursor: params.cursor,
    visibility: params.visibility,
    include_expired: params.includeExpired,
    model_family: params.modelFamily,
    status: params.status,
  })
}

function forecastHistoryParams(params: MlForecastHistoryParams = {}) {
  return mapHistoryParams({
    limit: params.limit,
    cursor: params.cursor,
    visibility: params.visibility,
    include_expired: params.includeExpired,
    symbol: params.symbol,
    timeframe: params.timeframe,
  })
}

function sentimentHistoryParams(params: MlSentimentHistoryParams = {}) {
  return mapHistoryParams({
    limit: params.limit,
    cursor: params.cursor,
    visibility: params.visibility,
    include_expired: params.includeExpired,
    symbol: params.symbol,
    source_type: params.sourceType,
  })
}

function anomalyHistoryParams(params: MlAnomalyHistoryParams = {}) {
  return mapHistoryParams({
    limit: params.limit,
    cursor: params.cursor,
    visibility: params.visibility,
    include_expired: params.includeExpired,
    symbol: params.symbol,
    timeframe: params.timeframe,
    severity: params.severity,
  })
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

export function mapMlModelRunHistoryDto(raw: unknown): MlModelRunHistoryResponse {
  const parsed = modelRunHistoryResponseSchema.parse(raw)
  return {
    ...mapHistoryBase(parsed),
    runs: parsed.runs.map((run) => ({
      id: run.id,
      visibility: run.visibility,
      modelFamily: run.model_family,
      modelName: run.model_name ?? null,
      modelVersion: run.model_version ?? null,
      status: run.status,
      latencyMs: run.latency_ms ?? null,
      requestHash: run.request_hash,
      inputSummary: run.input_summary,
      outputSummary: run.output_summary,
      errorCode: run.error_code ?? null,
      errorMessage: run.error_message ?? null,
      generatedAt: run.generated_at,
      expiresAt: run.expires_at ?? null,
      retentionPolicy: run.retention_policy ?? null,
      retentionExpiresAt: run.retention_expires_at ?? null,
      isStale: run.is_stale,
      metadata: run.metadata,
    })),
  }
}

export function mapMlForecastHistoryDto(raw: unknown): MlForecastHistoryResponse {
  const parsed = forecastHistoryResponseSchema.parse(raw)
  return {
    ...mapHistoryBase(parsed),
    forecasts: parsed.forecasts.map((forecast) => ({
      id: forecast.id,
      modelRunId: forecast.model_run_id,
      visibility: forecast.visibility,
      symbol: forecast.symbol,
      timeframe: forecast.timeframe,
      horizon: forecast.horizon,
      forecastPoints: forecast.forecast_points.map((point) =>
        mapForecastHistoryPoint(point, forecast.generated_at),
      ),
      confidenceBands: forecast.confidence_bands ?? null,
      sourceCandleWindow: forecast.source_candle_window,
      advisory: forecast.advisory,
      generatedAt: forecast.generated_at,
      expiresAt: forecast.expires_at,
      retentionPolicy: forecast.retention_policy ?? null,
      retentionExpiresAt: forecast.retention_expires_at ?? null,
      isStale: forecast.is_stale,
      metadata: forecast.metadata,
    })),
  }
}

export function mapMlFinBertSentimentHistoryDto(raw: unknown): MlSentimentHistoryResponse {
  const parsed = sentimentHistoryResponseSchema.parse(raw)
  return {
    ...mapHistoryBase(parsed),
    sentiment: parsed.sentiment.map((item) => ({
      id: item.id,
      modelRunId: item.model_run_id,
      visibility: item.visibility,
      symbol: item.symbol ?? null,
      sourceType: item.source_type,
      sourceReference: item.source_reference,
      sourceProvider: item.source_provider ?? null,
      sourcePublishedAt: item.source_published_at ?? null,
      sourceUrlHash: item.source_url_hash ?? null,
      sanitizedTitle: item.sanitized_title ?? null,
      sanitizedSnippet: item.sanitized_snippet ?? null,
      textHash: item.text_hash,
      label: item.label,
      score: numberOrNull(item.score),
      confidence: numberOrNull(item.confidence),
      probabilities: Object.fromEntries(
        Object.entries(item.probabilities).map(([key, value]) => [key, numberOrNull(value) ?? 0]),
      ),
      generatedAt: item.generated_at,
      expiresAt: item.expires_at ?? null,
      retentionPolicy: item.retention_policy ?? null,
      retentionExpiresAt: item.retention_expires_at ?? null,
      isStale: item.is_stale,
      metadata: item.metadata,
    })),
  }
}

export function mapMlIsolationForestAnomalyHistoryDto(raw: unknown): MlAnomalyHistoryResponse {
  const parsed = anomalyHistoryResponseSchema.parse(raw)
  return {
    ...mapHistoryBase(parsed),
    anomalies: parsed.anomalies.map((anomaly) => ({
      id: anomaly.id,
      modelRunId: anomaly.model_run_id,
      visibility: anomaly.visibility,
      symbol: anomaly.symbol,
      timeframe: anomaly.timeframe,
      anomalyScore: numberOrNull(anomaly.anomaly_score),
      threshold: numberOrNull(anomaly.threshold),
      isAnomaly: anomaly.is_anomaly,
      severity: anomaly.severity,
      sourceFeatureWindow: anomaly.source_feature_window,
      generatedAt: anomaly.generated_at,
      expiresAt: anomaly.expires_at ?? null,
      retentionPolicy: anomaly.retention_policy ?? null,
      retentionExpiresAt: anomaly.retention_expires_at ?? null,
      isStale: anomaly.is_stale,
      metadata: anomaly.metadata,
    })),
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
  const features = [changePercent, latest.volume, rangePercent]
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

export async function getMlModelRunHistory(params: MlModelRunHistoryParams = {}) {
  const raw = await api.get<unknown>(API_ENDPOINTS.mlHistoryRuns, {
    params: modelRunHistoryParams(params),
    timeout: ML_GATEWAY_CLIENT_TIMEOUT_MS,
  })
  return mapMlModelRunHistoryDto(raw)
}

export async function getMlKronosForecastHistory(params: MlForecastHistoryParams = {}) {
  const raw = await api.get<unknown>(API_ENDPOINTS.mlKronosForecastHistory, {
    params: forecastHistoryParams(params),
    timeout: ML_GATEWAY_CLIENT_TIMEOUT_MS,
  })
  return mapMlForecastHistoryDto(raw)
}

export async function getMlFinBertSentimentHistory(params: MlSentimentHistoryParams = {}) {
  const raw = await api.get<unknown>(API_ENDPOINTS.mlFinbertSentimentHistory, {
    params: sentimentHistoryParams(params),
    timeout: ML_GATEWAY_CLIENT_TIMEOUT_MS,
  })
  return mapMlFinBertSentimentHistoryDto(raw)
}

export async function getMlIsolationForestAnomalyHistory(params: MlAnomalyHistoryParams = {}) {
  const raw = await api.get<unknown>(API_ENDPOINTS.mlIsolationForestAnomalyHistory, {
    params: anomalyHistoryParams(params),
    timeout: ML_GATEWAY_CLIENT_TIMEOUT_MS,
  })
  return mapMlIsolationForestAnomalyHistoryDto(raw)
}
