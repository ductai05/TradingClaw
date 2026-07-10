import { api } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { isApiError } from "@/lib/api-errors"
import type {
  RiskAlert,
  SandboxBalance,
  SandboxOrderDetail,
  SandboxOrderFill,
  SandboxOrderHistoryResponse,
  SandboxOrderRecord,
  SandboxOrderRequest,
  SandboxOrderResult,
  SandboxOrderStatusEvent,
} from "./types"

/**
 * Extract a RiskGuard alert from a failed order response (HTTP 409 RISK_ALERT).
 * Returns null for any other error so the caller can fall back to a plain message.
 */
export function extractRiskAlert(error: unknown): RiskAlert | null {
  if (!isApiError(error) || error.status !== 409) return null
  const payload = error.payload as { detail?: unknown } | undefined
  const detail = payload?.detail as Record<string, unknown> | undefined
  if (!detail || detail.code !== "RISK_ALERT") return null
  return {
    code: "RISK_ALERT",
    flag: (detail.flag as RiskAlert["flag"]) ?? null,
    severity: typeof detail.severity === "string" ? detail.severity : "unknown",
    score: typeof detail.score === "number" ? detail.score : null,
    reasons: Array.isArray(detail.reasons) ? (detail.reasons as string[]) : [],
  }
}

function isMockMode() {
  return import.meta.env.VITE_ENABLE_MOCKS === "true"
}

export async function fetchSandboxBalances(): Promise<SandboxBalance[]> {
  if (isMockMode()) {
    await new Promise(r => setTimeout(r, 800))
    return [
      { asset: "USDT", free: "10000.00", locked: "0.00" },
      { asset: "BTC", free: "0.50000", locked: "0.00" },
      { asset: "ETH", free: "5.0000", locked: "0.00" }
    ]
  }

  const response = await api.get<{ balances?: Array<Record<string, unknown>> }>(API_ENDPOINTS.sandboxBalances)
  return response?.balances?.map(mapBalance) ?? []
}

export async function placeSandboxOrder(order: SandboxOrderRequest): Promise<SandboxOrderResult> {
  if (isMockMode()) {
    await new Promise(r => setTimeout(r, 1200))
    return {
      orderId: `mock-${Date.now()}`,
      status: "FILLED",
      symbol: order.symbol,
      side: order.side,
      executedQty: order.quantity || order.quote_order_qty || "0",
      price: order.price || "68500.00"
    }
  }

  const response = await api.post<Record<string, unknown>>(API_ENDPOINTS.sandboxOrders, order)
  return mapOrderResult(response)
}

export async function fetchSandboxOrderHistory(
  symbol?: string,
  options: { cursor?: string | null; limit?: number } = {},
): Promise<SandboxOrderHistoryResponse> {
  const response = await api.get<{
    orders: Array<Record<string, unknown>>
    next_cursor?: string | null
    limit: number
  }>(API_ENDPOINTS.sandboxOrders, {
    params: {
      cursor: options.cursor || undefined,
      limit: options.limit ?? 25,
      symbol,
    },
  })
  return {
    orders: response?.orders?.map(mapOrderRecord) ?? [],
    nextCursor: response?.next_cursor,
    limit: response?.limit ?? 25,
  }
}

export async function fetchSandboxOrderDetail(orderId: string): Promise<SandboxOrderDetail> {
  const response = await api.get<Record<string, unknown>>(
    `${API_ENDPOINTS.sandboxOrders}/${encodeURIComponent(orderId)}`,
  )
  return mapOrderDetail(response)
}

function stringValue(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback
}

function numberValue(value: unknown, fallback = 0) {
  return typeof value === "number" ? value : fallback
}

function arrayValue(value: unknown) {
  return Array.isArray(value) ? value : []
}

function mapBalance(raw: Record<string, unknown>): SandboxBalance {
  return {
    asset: stringValue(raw.asset),
    free: stringValue(raw.free, "0"),
    locked: stringValue(raw.locked, "0"),
    total: stringValue(raw.total, "0"),
    source: stringValue(raw.source),
    updatedAt: stringValue(raw.updated_at),
  }
}

function mapOrderFill(raw: Record<string, unknown>): SandboxOrderFill {
  return {
    id: stringValue(raw.id),
    orderId: stringValue(raw.order_id),
    exchangeTradeId: typeof raw.exchange_trade_id === "string" ? raw.exchange_trade_id : null,
    price: stringValue(raw.price, "0"),
    quantity: stringValue(raw.quantity ?? raw.qty, "0"),
    commission: stringValue(raw.commission, "0"),
    commissionAsset:
      typeof raw.commission_asset === "string" ? raw.commission_asset : null,
    filledAt:
      typeof raw.filled_at === "string"
        ? raw.filled_at
        : typeof raw.created_at === "string"
          ? raw.created_at
          : null,
  }
}

function mapOrderEvent(raw: Record<string, unknown>): SandboxOrderStatusEvent {
  return {
    id: stringValue(raw.id),
    orderId: stringValue(raw.order_id),
    eventType: stringValue(raw.event_type, "submitted") as SandboxOrderStatusEvent["eventType"],
    status: typeof raw.status === "string" ? raw.status : null,
    errorCode: typeof raw.error_code === "string" ? raw.error_code : null,
    message: typeof raw.message === "string" ? raw.message : null,
    createdAt: stringValue(raw.created_at),
  }
}

function mapOrderRecord(raw: Record<string, unknown>): SandboxOrderRecord {
  return {
    id: stringValue(raw.id),
    exchangeOrderId: typeof raw.exchange_order_id === "string" ? raw.exchange_order_id : null,
    clientOrderId: stringValue(raw.client_order_id),
    symbol: stringValue(raw.symbol),
    side: stringValue(raw.side, "BUY") as SandboxOrderRecord["side"],
    type: stringValue(raw.type, "MARKET") as SandboxOrderRecord["type"],
    status: stringValue(raw.status, "UNKNOWN"),
    source: stringValue(raw.source, "binance_testnet"),
    accountMode: "sandbox",
    price: stringValue(raw.price, "0"),
    origQty: stringValue(raw.orig_qty, "0"),
    executedQty: stringValue(raw.executed_qty, "0"),
    cumulativeQuoteQty: stringValue(raw.cumulative_quote_qty, "0"),
    fillsCount: numberValue(raw.fills_count),
    createdAt: stringValue(raw.created_at),
  }
}

function mapOrderDetail(raw: Record<string, unknown>): SandboxOrderDetail {
  return {
    ...mapOrderRecord(raw),
    fills: arrayValue(raw.fills).map((fill) => mapOrderFill(fill as Record<string, unknown>)),
    events: arrayValue(raw.events).map((event) => mapOrderEvent(event as Record<string, unknown>)),
  }
}

function mapOrderResult(raw: Record<string, unknown>): SandboxOrderResult {
  return {
    orderId: stringValue(raw.order_id ?? raw.orderId),
    clientOrderId: stringValue(raw.client_order_id ?? raw.clientOrderId),
    status: stringValue(raw.status, "UNKNOWN"),
    symbol: stringValue(raw.symbol),
    side: stringValue(raw.side),
    type: stringValue(raw.type),
    executedQty: stringValue(raw.executed_qty ?? raw.executedQty, "0"),
    price: stringValue(raw.price, "0"),
    origQty: stringValue(raw.orig_qty, "0"),
    cumulativeQuoteQty: stringValue(raw.cumulative_quote_qty, "0"),
    source: stringValue(raw.source, "binance_testnet"),
    createdAt: stringValue(raw.created_at),
    fills: arrayValue(raw.fills).map((fill) => mapOrderFill(fill as Record<string, unknown>)),
  }
}
