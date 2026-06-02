import type { Ticker } from "@/types/market"

export type Timeframe = "1m" | "5m" | "15m" | "1h" | "4h" | "1d"
export type MarketConnectionState = "live" | "stale" | "reconnecting" | "closed" | "error"

export interface MarketWorkspaceState {
  symbol: string
  timeframe: Timeframe
  watchlist: string[]
}

export interface SymbolSearchItem {
  symbol: string
  name: string
  market: string
}

export interface WatchlistState {
  symbols: string[]
  error: string | null
}

export interface TickerBarItem {
  symbol: string
  ticker: Ticker | null
  state: MarketConnectionState
  error?: string | null
}
