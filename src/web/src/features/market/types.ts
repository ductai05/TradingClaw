export type Timeframe = "1m" | "5m" | "15m" | "1h" | "4h" | "1d" | "1w"

export interface SymbolSearchItem {
  symbol: string
  baseAsset: string
  quoteAsset: string
  name?: string
  market?: string
  iconKey?: string | null
  lastPrice?: number | null
  changePct?: number | null
  volume24h?: number | null
  status?: string
  fundingState?: FundingSupport["state"]
}

export interface SandboxBalance {
  asset: string
  free: string
  locked: string
  total?: string
  source?: string
  updatedAt?: string
}

export interface SandboxOrderRequest {
  symbol: string
  side: 'BUY' | 'SELL'
  type: 'MARKET' | 'LIMIT'
  quantity?: string
  quote_order_qty?: string
  price?: string
  time_in_force?: 'GTC' | 'IOC' | 'FOK'
  client_order_id?: string
  /** Set true to override a RiskGuard behavioral alert and place the order anyway. */
  confirmed?: boolean
}

export type RiskFlag = 'fomo' | 'revenge' | 'behavioral'

export interface RiskAlert {
  code: 'RISK_ALERT'
  flag: RiskFlag | null
  severity: string
  score: number | null
  reasons: string[]
}

export interface SandboxOrderResult {
  orderId: string
  clientOrderId?: string
  status: string
  symbol: string
  side: string
  type?: string
  executedQty: string
  price: string
  origQty?: string
  cumulativeQuoteQty?: string
  source?: string
  createdAt?: string
  fills?: SandboxOrderFill[]
}

export interface TradingRules {
  minQuantity?: string | null
  minNotional?: string | null
  stepSize?: string | null
  tickSize?: string | null
  quotePrecision?: number | null
  basePrecision?: number | null
  supportedIntervals: string[]
  supportedOrderTypes: string[]
}

export interface FundingSupport {
  supported: boolean
  state: "unsupported" | "available" | "unavailable"
  rate?: string | null
  nextFundingTime?: string | null
  source?: string | null
}

export interface MarketAssetSummary {
  symbol: string
  baseAsset: string
  quoteAsset: string
  provider: string
  displayName: string
  iconKey?: string | null
  status: string
  lastPrice: number | null
  changePct: number | null
  volume24h: number | null
  tradingRules: TradingRules
  funding: FundingSupport
}

export interface MarketAssetSummaryResponse {
  provider: string
  source: string
  retrievedAt: string
  assets: MarketAssetSummary[]
  unavailable: Array<{ symbol: string; code: string; message: string }>
}

export interface OrderBookLevel {
  price: string
  quantity: string
}

export interface OrderBookSnapshot {
  symbol: string
  provider: string
  source: string
  depth: number
  timestamp: string
  lastUpdateId?: string | null
  bids: OrderBookLevel[]
  asks: OrderBookLevel[]
}

export interface RecentTrade {
  tradeId?: string | null
  price: string
  quantity: string
  side: "buy" | "sell" | "unknown"
  timestamp: string
  source: string
}

export interface RecentTradesSnapshot {
  symbol: string
  provider: string
  source: string
  timestamp: string
  trades: RecentTrade[]
}

export interface SandboxOrderFill {
  id?: string
  orderId?: string
  exchangeTradeId?: string | null
  price: string
  quantity: string
  commission: string
  commissionAsset?: string | null
  filledAt?: string | null
}

export interface SandboxOrderStatusEvent {
  id?: string
  orderId?: string
  eventType: "submitted" | "accepted" | "filled" | "partially_filled" | "rejected" | "cancelled" | "failed"
  status?: string | null
  errorCode?: string | null
  message?: string | null
  createdAt: string
}

export interface SandboxOrderRecord {
  id: string
  exchangeOrderId?: string | null
  clientOrderId: string
  symbol: string
  side: "BUY" | "SELL"
  type: "MARKET" | "LIMIT"
  status: string
  source: string
  accountMode: "sandbox"
  price: string
  origQty: string
  executedQty: string
  cumulativeQuoteQty: string
  fillsCount: number
  createdAt: string
}

export interface SandboxOrderDetail extends SandboxOrderRecord {
  fills: SandboxOrderFill[]
  events: SandboxOrderStatusEvent[]
}

export interface SandboxOrderHistoryResponse {
  orders: SandboxOrderRecord[]
  nextCursor?: string | null
  limit: number
}
