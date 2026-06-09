import { createWebSocketClient, type WebSocketClientStatus } from "@/lib/websocket-client"
import { mapBackendTicker } from "@/lib/api-mappers"
import type { Ticker } from "@/types/market"
import type { MarketTickerFrame } from "@/lib/ws-client"

export type MarketStreamStatus = WebSocketClientStatus

export type ParsedMarketStreamFrame =
  | { ticker: Ticker; type: "ticker" }
  | { description: string; type: "alert" }

function normalizeSymbol(symbol: string) {
  return symbol.trim().toUpperCase()
}

export function buildMarketStreamEndpoint(
  symbol: string,
  baseUrl = import.meta.env.VITE_WS_URL,
) {
  const value = baseUrl?.trim()
  if (!value) {
    throw new Error("VITE_WS_URL is required for market stream connections.")
  }
  return `${value.replace(/\/$/, "")}/${encodeURIComponent(normalizeSymbol(symbol))}`
}

function isPingFrame(value: unknown) {
  return Boolean(value && typeof value === "object" && (value as { type?: unknown }).type === "ping")
}

function isTickerFrame(value: unknown): value is MarketTickerFrame {
  if (!value || typeof value !== "object") return false
  const frame = value as Partial<MarketTickerFrame>
  return Boolean(frame.symbol && frame.price && frame.timestamp)
}

function isAlertFrame(value: unknown): value is { message: string; symbol: string; type: "alert" } {
  if (!value || typeof value !== "object") return false
  const frame = value as { message?: unknown; symbol?: unknown; type?: unknown }
  return frame.type === "alert" && typeof frame.symbol === "string" && typeof frame.message === "string"
}

export function parseMarketStreamPayload(value: unknown): ParsedMarketStreamFrame | null {
  if (isPingFrame(value)) return null
  if (isAlertFrame(value)) {
    return {
      description: `${normalizeSymbol(value.symbol)} ${value.message}`,
      type: "alert",
    }
  }
  if (!isTickerFrame(value)) return null
  return {
    ticker: mapBackendTicker({ ...value, symbol: normalizeSymbol(value.symbol) }),
    type: "ticker",
  }
}

export function streamAlertDescription(frame: ParsedMarketStreamFrame | null) {
  return frame?.type === "alert" ? frame.description : null
}

export function marketStreamStatusLabel(status: MarketStreamStatus) {
  if (status === "open") return "connected"
  if (status === "connecting") return "checking"
  if (status === "stale") return "slow response"
  if (status === "closed") return "disconnected"
  if (status === "error" || status === "unauthorized") return "error"
  return "waiting"
}

interface MarketStreamOptions {
  maxReconnects?: number
  onError?: (message: string) => void
  onFrame: (frame: ParsedMarketStreamFrame) => void
  onStatus: (status: MarketStreamStatus) => void
  staleAfterMs?: number
  symbol: string
}

export function createMarketStreamClient(options: MarketStreamOptions) {
  return createWebSocketClient<ParsedMarketStreamFrame>({
    maxReconnects: options.maxReconnects,
    onError: (message) => {
      options.onError?.(
        message === "WebSocket sent an unreadable message."
          ? "Market stream sent an unreadable message."
          : "Market stream status changed. Check the workspace stream badge.",
      )
    },
    onMessage: options.onFrame,
    onStatus: options.onStatus,
    parseMessage: parseMarketStreamPayload,
    realtimeAlertDescription: streamAlertDescription,
    staleAfterMs: options.staleAfterMs,
    url: buildMarketStreamEndpoint(options.symbol),
    warnOnReconnectFailure: false,
  })
}
