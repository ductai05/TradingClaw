import { api } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import type { NormalizedApiError } from "@/lib/api-errors"
import { statusFromError, type ProtectedWorkflowStatus } from "@/lib/protected-workflow-state"
import { z } from "zod"
import type {
  AlertSeverity,
  BotStatus,
  CredentialPortfolioSummary,
  DashboardAlerts,
  DashboardBackendStatus,
  DashboardBotStatus,
  DashboardCandle,
  DashboardComponentStatus,
  DashboardMarketTrend,
  DashboardRecentActivity,
  DashboardSandboxOrder,
  DashboardTicker,
  DashboardUnavailableFeature,
  MarketOverview,
  PortfolioTrendPoint,
  PortfolioValueSummary,
} from "./types"

const availabilityStateSchema = z.enum([
  "available",
  "empty",
  "unavailable",
  "stale",
  "degraded",
])
const decimalValueSchema = z.union([z.string(), z.number()]).nullable().optional()
const nullableStringSchema = z.string().nullable().optional()

const unavailableFeatureSchema = z.object({
  state: z.literal("unavailable"),
  reason: z.string(),
  source: z.string(),
  message: z.string(),
})

const portfolioHistoryPointSchema = z.object({
  id: z.string().nullable().optional(),
  timestamp: z.string(),
  total_value: decimalValueSchema,
  base_currency: z.string().default("USD"),
  source: z.literal("portfolio_snapshots").or(z.string()).default("portfolio_snapshots"),
})

const credentialPortfolioSummarySchema = z.object({
  exchange: z.string(),
  state: availabilityStateSchema,
  key_label: nullableStringSchema,
  base_currency: z.string().default("USD"),
  total_value: decimalValueSchema,
  absolute_change: decimalValueSchema,
  percent_change: decimalValueSchema,
  last_updated_at: nullableStringSchema,
  trend: z.array(portfolioHistoryPointSchema).default([]),
  unavailable_reason: nullableStringSchema,
  message: nullableStringSchema,
})

const portfolioSchema = z.object({
  state: availabilityStateSchema,
  source: z.string(),
  items: z.array(credentialPortfolioSummarySchema).default([]),
  last_updated_at: nullableStringSchema,
  unavailable_reason: nullableStringSchema,
  message: nullableStringSchema,
})

const portfolioHistorySchema = z.object({
  state: availabilityStateSchema,
  source: z.string(),
  base_currency: z.string().default("USD"),
  points: z.array(portfolioHistoryPointSchema).default([]),
  last_updated_at: nullableStringSchema,
  unavailable_reason: nullableStringSchema,
  message: nullableStringSchema,
})

const tickerSchema = z.object({
  symbol: z.string(),
  provider: z.string(),
  price: decimalValueSchema,
  volume_24h: decimalValueSchema,
  change_24h_pct: decimalValueSchema,
  high_24h: decimalValueSchema,
  low_24h: decimalValueSchema,
  timestamp: z.string(),
})

const candleSchema = z.object({
  symbol: z.string(),
  provider: z.string(),
  timestamp: z.string(),
  open: decimalValueSchema,
  high: decimalValueSchema,
  low: decimalValueSchema,
  close: decimalValueSchema,
  volume: decimalValueSchema,
})

const marketTrendSchema = z.object({
  state: availabilityStateSchema,
  symbol: z.string(),
  provider: z.literal("binance").or(z.string()).default("binance"),
  source: z.string(),
  interval: z.string(),
  ticker: tickerSchema.nullable().optional(),
  candles: z.array(candleSchema).default([]),
  unsupported: z.record(z.string(), unavailableFeatureSchema),
  unavailable_reason: nullableStringSchema,
  message: nullableStringSchema,
  last_updated_at: nullableStringSchema,
})

const botStatusSchema = z.object({
  state: availabilityStateSchema,
  source: z.literal("simulation_store"),
  mode: z.literal("in_memory_simulation"),
  durable: z.boolean(),
  total_simulations: z.number(),
  by_status: z.record(z.string(), z.number()),
  message: z.string(),
  last_updated_at: z.string(),
})

const alertSchema = z.object({
  alert_id: z.string(),
  simulation_id: z.string(),
  alert_type: z.string(),
  trigger_price: decimalValueSchema,
  tick: z.object({
    symbol: z.string(),
    price: decimalValueSchema,
    timestamp: z.string(),
  }),
  metadata: z.record(z.string(), z.unknown()).optional(),
  mode: z.string().optional(),
  created_at: z.string(),
})

const alertsSchema = z.object({
  state: availabilityStateSchema,
  source: z.literal("simulation_store"),
  scope: z.literal("simulation_system_alerts"),
  durable: z.boolean(),
  alerts: z.array(alertSchema).default([]),
  total: z.number(),
  limit: z.number(),
  message: z.string(),
  last_updated_at: z.string(),
})

const sandboxOrderSchema = z.object({
  id: z.string(),
  exchange_order_id: nullableStringSchema,
  client_order_id: z.string(),
  symbol: z.string(),
  side: z.string(),
  type: z.string(),
  status: z.string(),
  source: z.literal("binance_testnet").or(z.string()).default("binance_testnet"),
  account_mode: z.literal("sandbox").or(z.string()).default("sandbox"),
  price: decimalValueSchema,
  orig_qty: decimalValueSchema,
  executed_qty: decimalValueSchema,
  cumulative_quote_qty: decimalValueSchema,
  fills_count: z.number().default(0),
  created_at: z.string(),
})

const recentActivitySchema = z.object({
  state: availabilityStateSchema,
  source: z.literal("binance_testnet"),
  account_mode: z.literal("sandbox"),
  orders: z.array(sandboxOrderSchema).default([]),
  next_cursor: nullableStringSchema,
  limit: z.number(),
  unavailable_reason: nullableStringSchema,
  message: nullableStringSchema,
  last_updated_at: z.string(),
})

const componentStatusSchema = z.object({
  name: z.string(),
  state: z.enum(["connected", "degraded", "unavailable"]),
  source: z.string(),
  message: z.string(),
})

const backendStatusSchema = z.object({
  state: z.enum(["connected", "degraded", "unavailable"]),
  components: z.array(componentStatusSchema).default([]),
  unsupported: z.record(z.string(), unavailableFeatureSchema),
  checked_at: z.string(),
})

const botStatusLabels: Record<BotStatus, string> = {
  running: "Running",
  triggered: "Triggered",
  stopped: "Stopped",
  unavailable: "Unavailable",
}

function numberOrNull(value: unknown) {
  if (value === null || value === undefined || value === "") return null
  const parsed = typeof value === "number" ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function numberOrZero(value: unknown) {
  return numberOrNull(value) ?? 0
}

function portfolioUnavailableMessage(message?: string | null, reason?: string | null) {
  if (message) return message
  if (reason === "portfolio_snapshot_writer_missing") {
    return "Portfolio snapshots are unavailable because no snapshot writer has produced user-owned values yet."
  }
  return "Portfolio data is unavailable from the dashboard contract."
}

function severityForAlert(alertType: string): AlertSeverity {
  const normalized = alertType.toLowerCase()
  if (normalized.includes("stop") || normalized.includes("risk")) return "high"
  if (normalized.includes("trigger") || normalized.includes("take")) return "medium"
  return "low"
}

function mapTrendPoints(points: Array<z.infer<typeof portfolioHistoryPointSchema>>): PortfolioTrendPoint[] {
  return points
    .map((point) => {
      const value = numberOrNull(point.total_value)
      if (value === null) return null
      return {
        label: point.timestamp,
        value,
      }
    })
    .filter((point): point is PortfolioTrendPoint => Boolean(point))
}

function mapUnsupported(
  unsupported: Record<string, z.infer<typeof unavailableFeatureSchema>>,
): Record<string, DashboardUnavailableFeature> {
  return Object.fromEntries(
    Object.entries(unsupported).map(([key, value]) => [
      key,
      {
        message: value.message,
        reason: value.reason,
        source: value.source,
        state: "unavailable" as const,
      },
    ]),
  )
}

function mapCredentialPortfolioSummary(parsedItem: z.infer<typeof credentialPortfolioSummarySchema>): CredentialPortfolioSummary {
  return {
    absoluteChange: numberOrNull(parsedItem.absolute_change),
    baseCurrency: parsedItem.base_currency,
    changePercent: numberOrNull(parsedItem.percent_change),
    exchange: parsedItem.exchange,
    keyLabel: parsedItem.key_label ?? null,
    lastUpdatedAt: parsedItem.last_updated_at ?? null,
    message: parsedItem.message ?? null,
    state: parsedItem.state,
    trend: mapTrendPoints(parsedItem.trend),
    unavailableReason:
      parsedItem.state === "available" || parsedItem.state === "stale"
        ? undefined
        : portfolioUnavailableMessage(parsedItem.message, parsedItem.unavailable_reason),
    totalValue: numberOrNull(parsedItem.total_value),
  }
}

export function mapDashboardPortfolioDto(raw: unknown): PortfolioValueSummary {
  const parsed = portfolioSchema.parse(raw)

  return {
    items: parsed.items.map(mapCredentialPortfolioSummary),
    lastUpdatedAt: parsed.last_updated_at ?? null,
    message: parsed.message ?? null,
    source: parsed.source,
    state: parsed.state,
    unavailableReason: portfolioUnavailableMessage(parsed.message, parsed.unavailable_reason),
    value: null,
    changePercent: null,
    trend: [],
  }
}

export function mapDashboardPortfolioHistoryDto(raw: unknown): PortfolioValueSummary {
  const parsed = portfolioHistorySchema.parse(raw)
  const trend = mapTrendPoints(parsed.points)
  const latestPoint = trend.at(-1)

  return {
    baseCurrency: parsed.base_currency,
    changePercent: null,
    lastUpdatedAt: parsed.last_updated_at ?? latestPoint?.label ?? null,
    message: parsed.message ?? null,
    source: parsed.source,
    state: parsed.state,
    trend,
    unavailableReason:
      parsed.state === "available" || parsed.state === "stale" || parsed.state === "empty"
        ? undefined
        : portfolioUnavailableMessage(parsed.message, parsed.unavailable_reason),
    value: latestPoint?.value ?? null,
  }
}

export function mapDashboardMarketTrendDto(raw: unknown): DashboardMarketTrend {
  const parsed = marketTrendSchema.parse(raw)
  const ticker: DashboardTicker | null = parsed.ticker
    ? {
        changePercent: numberOrNull(parsed.ticker.change_24h_pct),
        high24h: numberOrNull(parsed.ticker.high_24h),
        low24h: numberOrNull(parsed.ticker.low_24h),
        price: numberOrNull(parsed.ticker.price),
        symbol: parsed.ticker.symbol,
        timestamp: parsed.ticker.timestamp,
        volume24h: numberOrNull(parsed.ticker.volume_24h),
      }
    : null
  const candles: DashboardCandle[] = parsed.candles.map((candle) => ({
    close: numberOrZero(candle.close),
    high: numberOrZero(candle.high),
    low: numberOrZero(candle.low),
    open: numberOrZero(candle.open),
    timestamp: candle.timestamp,
    volume: numberOrZero(candle.volume),
  }))

  return {
    candles,
    interval: parsed.interval,
    lastUpdatedAt: parsed.last_updated_at ?? ticker?.timestamp ?? candles.at(-1)?.timestamp ?? null,
    message: parsed.message ?? null,
    provider: parsed.provider,
    source: parsed.source,
    state: parsed.state,
    symbol: parsed.symbol,
    ticker,
    unavailableReason: parsed.unavailable_reason ?? null,
    unsupported: mapUnsupported(parsed.unsupported),
  }
}

export function mapMarketOverviewFromTrend(trend?: DashboardMarketTrend | null): MarketOverview {
  const points = trend?.candles.map((candle) => candle.close) ?? []
  return {
    changePercent: trend?.ticker?.changePercent ?? null,
    points,
    price: trend?.ticker?.price ?? points.at(-1) ?? null,
    state: trend?.state === "available" || trend?.state === "stale" ? "ready" : trend?.state === "empty" ? "empty" : "unavailable",
    symbol: trend?.symbol ?? "BTCUSDT",
  }
}

export function mapDashboardBotStatusDto(raw: unknown): DashboardBotStatus {
  const parsed = botStatusSchema.parse(raw)
  const statuses = (["running", "triggered", "stopped"] as BotStatus[]).map((status) => ({
    count: parsed.by_status[status] ?? parsed.by_status[status.toUpperCase()] ?? 0,
    label: botStatusLabels[status],
    status,
  }))

  return {
    byStatus: parsed.by_status,
    durable: parsed.durable,
    lastUpdatedAt: parsed.last_updated_at,
    message: parsed.message,
    mode: parsed.mode,
    source: parsed.source,
    state: parsed.state,
    statuses,
    totalSimulations: parsed.total_simulations,
  }
}

export function mapDashboardAlertsDto(raw: unknown): DashboardAlerts {
  const parsed = alertsSchema.parse(raw)

  return {
    alerts: parsed.alerts.map((alert) => ({
      alertType: alert.alert_type.replaceAll("_", " "),
      createdAt: alert.created_at,
      id: alert.alert_id,
      mode: alert.mode,
      price: numberOrZero(alert.trigger_price),
      severity: severityForAlert(alert.alert_type),
      source: parsed.source,
      symbol: alert.tick.symbol,
    })),
    durable: parsed.durable,
    lastUpdatedAt: parsed.last_updated_at,
    limit: parsed.limit,
    message: parsed.message,
    scope: parsed.scope,
    source: parsed.source,
    state: parsed.state,
    total: parsed.total,
  }
}

function mapSandboxOrder(order: z.infer<typeof sandboxOrderSchema>): DashboardSandboxOrder {
  return {
    accountMode: order.account_mode,
    clientOrderId: order.client_order_id,
    createdAt: order.created_at,
    cumulativeQuoteQty: numberOrNull(order.cumulative_quote_qty),
    executedQty: numberOrNull(order.executed_qty),
    fillsCount: order.fills_count,
    id: order.id,
    origQty: numberOrNull(order.orig_qty),
    price: numberOrNull(order.price),
    side: order.side,
    source: order.source,
    status: order.status,
    symbol: order.symbol,
    type: order.type,
  }
}

export function mapDashboardRecentActivityDto(raw: unknown): DashboardRecentActivity {
  const parsed = recentActivitySchema.parse(raw)

  return {
    accountMode: parsed.account_mode,
    lastUpdatedAt: parsed.last_updated_at,
    limit: parsed.limit,
    message: parsed.message ?? null,
    nextCursor: parsed.next_cursor ?? null,
    orders: parsed.orders.map(mapSandboxOrder),
    source: parsed.source,
    state: parsed.state,
    unavailableReason: parsed.unavailable_reason ?? null,
  }
}

export function mapDashboardBackendStatusDto(raw: unknown): DashboardBackendStatus {
  const parsed = backendStatusSchema.parse(raw)
  const components: DashboardComponentStatus[] = parsed.components.map((component) => ({
    message: component.message,
    name: component.name,
    source: component.source,
    state: component.state,
  }))

  return {
    checkedAt: parsed.checked_at,
    components,
    state: parsed.state,
    unsupported: mapUnsupported(parsed.unsupported),
  }
}

export function mapDashboardErrorStatus(
  error: NormalizedApiError | Error,
): ProtectedWorkflowStatus {
  return statusFromError(error)
}

export async function getDashboardPortfolio() {
  const raw = await api.get<unknown>(API_ENDPOINTS.dashboardPortfolio)
  return mapDashboardPortfolioDto(raw)
}

export async function getDashboardPortfolioHistory(limit = 30) {
  const raw = await api.get<unknown>(API_ENDPOINTS.dashboardPortfolioHistory, {
    params: { limit },
  })
  return mapDashboardPortfolioHistoryDto(raw)
}

export async function getDashboardMarketTrend(symbol = "BTCUSDT", interval = "1h", limit = 48) {
  const raw = await api.get<unknown>(`${API_ENDPOINTS.dashboardMarketTrend}/${symbol}`, {
    params: { interval, limit },
  })
  return mapDashboardMarketTrendDto(raw)
}

export async function getDashboardBotStatus() {
  const raw = await api.get<unknown>(API_ENDPOINTS.dashboardBotStatus)
  return mapDashboardBotStatusDto(raw)
}

export async function getDashboardAlerts(limit = 5) {
  const raw = await api.get<unknown>(API_ENDPOINTS.dashboardAlerts, { params: { limit } })
  return mapDashboardAlertsDto(raw)
}

export async function getDashboardRecentActivity(limit = 8) {
  const raw = await api.get<unknown>(API_ENDPOINTS.dashboardRecentActivity, {
    params: { limit },
  })
  return mapDashboardRecentActivityDto(raw)
}

export async function getDashboardStatus() {
  const raw = await api.get<unknown>(API_ENDPOINTS.dashboardStatus)
  return mapDashboardBackendStatusDto(raw)
}

const newsArticleSchema = z.object({
  id: z.string(),
  title: z.string(),
  snippet: z.string(),
  summary: z.string().nullable().optional(),
  source: z.string(),
  url: z.string().default(""),
  publishedAt: z.string(),
  sentiment: z.enum(["positive", "negative", "neutral", "unknown"]),
  confidence: z.number().nullable().optional(),
  mentionedAssets: z.array(z.string()).default([]),
})

const dashboardNewsSchema = z.object({
  state: availabilityStateSchema,
  articles: z.array(newsArticleSchema).default([]),
  message: z.string().nullable().optional(),
})

export interface DashboardNews {
  state: z.infer<typeof availabilityStateSchema>
  articles: z.infer<typeof newsArticleSchema>[]
  message?: string | null
}

export async function getDashboardNews(limit = 15): Promise<DashboardNews> {
  const raw = await api.get<unknown>(API_ENDPOINTS.dashboardNews, { params: { limit } })
  return dashboardNewsSchema.parse(raw)
}
