import { createWebSocketClient, type WebSocketClientStatus } from './websocket-client'

export type MarketStreamStatus = WebSocketClientStatus

export interface MarketTickerFrame {
  symbol: string
  provider: string
  price: string
  volume_24h: string
  change_24h_pct: string
  high_24h: string
  low_24h: string
  timestamp: string
}

interface MarketStreamOptions {
  symbol: string
  onStatus: (status: MarketStreamStatus) => void
  onTicker: (ticker: MarketTickerFrame) => void
  onError?: (message: string) => void
  maxReconnects?: number
  staleAfterMs?: number
}

function requiredWsBaseUrl(baseUrl = import.meta.env.VITE_WS_URL) {
  const value = baseUrl?.trim()
  if (!value) {
    throw new Error("VITE_WS_URL is required for market stream connections.")
  }
  return value
}

export function buildMarketStreamUrl(symbol: string, baseUrl = import.meta.env.VITE_WS_URL) {
  const normalizedSymbol = symbol.trim().toUpperCase()
  return `${requiredWsBaseUrl(baseUrl).replace(/\/$/, '')}/${encodeURIComponent(normalizedSymbol)}`
}

function isPingFrame(value: unknown) {
  return Boolean(value && typeof value === 'object' && (value as { type?: unknown }).type === 'ping')
}

function isTickerFrame(value: unknown): value is MarketTickerFrame {
  if (!value || typeof value !== 'object') return false
  const frame = value as Partial<MarketTickerFrame>
  return Boolean(frame.symbol && frame.price && frame.timestamp)
}

export function createMarketStreamClient(options: MarketStreamOptions) {
  return createWebSocketClient<MarketTickerFrame>({
    url: buildMarketStreamUrl(options.symbol),
    maxReconnects: options.maxReconnects,
    staleAfterMs: options.staleAfterMs,
    onStatus: options.onStatus,
    onMessage: options.onTicker,
    onError: (message) => {
      options.onError?.(
        message === 'WebSocket sent an unreadable message.'
          ? 'Market stream sent an unreadable message.'
          : 'Market stream connection failed.',
      )
    },
    parseMessage(value) {
      if (isPingFrame(value)) return null
      return isTickerFrame(value) ? value : null
    },
  })
}
