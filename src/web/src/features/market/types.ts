export type Timeframe = "1m" | "5m" | "15m" | "1h" | "4h" | "1d"

export interface SymbolSearchItem {
  symbol: string
  baseAsset: string
  quoteAsset: string
  name?: string
  market?: string
}

export interface SandboxBalance {
  asset: string
  free: string
  locked: string
}

export interface SandboxOrderRequest {
  symbol: string
  side: 'BUY' | 'SELL'
  type: 'MARKET' | 'LIMIT'
  quantity?: string
  quote_order_qty?: string
  price?: string
  time_in_force?: 'GTC' | 'IOC' | 'FOK'
}

export interface SandboxOrderResult {
  orderId: string
  status: string
  symbol: string
  side: string
  executedQty: string
  price: string
}
