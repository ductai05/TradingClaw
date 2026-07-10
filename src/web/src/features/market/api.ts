import { api } from '@/lib/api-client'
import { mapBackendCandle, mapBackendTicker } from '@/lib/api-mappers'
import { API_ENDPOINTS } from '@/lib/api-contracts'
import { BackendCandleSchema, BackendTickerSchema, CandleBarSchema, TickerSchema } from '@/types/market'
import { z } from 'zod'
import type {
  MarketAssetSummary,
  MarketAssetSummaryResponse,
  OrderBookSnapshot,
  RecentTradesSnapshot,
} from './types'

const TradingRulesSchema = z.object({
  min_quantity: z.string().nullable().optional(),
  min_notional: z.string().nullable().optional(),
  step_size: z.string().nullable().optional(),
  tick_size: z.string().nullable().optional(),
  quote_precision: z.number().nullable().optional(),
  base_precision: z.number().nullable().optional(),
  supported_intervals: z.array(z.string()).default([]),
  supported_order_types: z.array(z.string()).default([]),
})

const FundingSupportSchema = z.object({
  supported: z.boolean().default(false),
  state: z.enum(['unsupported', 'available', 'unavailable']).default('unsupported'),
  rate: z.string().nullable().optional(),
  next_funding_time: z.string().nullable().optional(),
  source: z.string().nullable().optional(),
})

const MarketAssetSummarySchema = z.object({
  symbol: z.string(),
  base_asset: z.string(),
  quote_asset: z.string(),
  provider: z.string(),
  display_name: z.string(),
  icon_key: z.string().nullable().optional(),
  status: z.string().default('TRADING'),
  last_price: z.string().nullable().optional(),
  change_24h_pct: z.string().nullable().optional(),
  volume_24h: z.string().nullable().optional(),
  trading_rules: TradingRulesSchema,
  funding: FundingSupportSchema.default({ supported: false, state: 'unsupported' }),
})

const MarketUnavailableSchema = z.object({
  symbol: z.string(),
  code: z.string(),
  message: z.string(),
})

const MarketAssetSummaryResponseSchema = z.object({
  provider: z.string(),
  source: z.string(),
  retrieved_at: z.string(),
  assets: z.array(MarketAssetSummarySchema),
  unavailable: z.array(MarketUnavailableSchema).default([]),
})

const OrderBookLevelSchema = z.object({
  price: z.string(),
  quantity: z.string(),
})

const OrderBookResponseSchema = z.object({
  symbol: z.string(),
  provider: z.string(),
  source: z.string(),
  depth: z.number(),
  timestamp: z.string(),
  last_update_id: z.string().nullable().optional(),
  bids: z.array(OrderBookLevelSchema),
  asks: z.array(OrderBookLevelSchema),
})

const RecentTradeSchema = z.object({
  trade_id: z.string().nullable().optional(),
  price: z.string(),
  quantity: z.string(),
  side: z.enum(['buy', 'sell', 'unknown']).default('unknown'),
  timestamp: z.string(),
  source: z.string(),
})

const RecentTradesResponseSchema = z.object({
  symbol: z.string(),
  provider: z.string(),
  source: z.string(),
  timestamp: z.string(),
  trades: z.array(RecentTradeSchema),
})

function toNumberOrNull(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function mapMarketAssetSummary(
  dto: z.infer<typeof MarketAssetSummarySchema>,
): MarketAssetSummary {
  return {
    symbol: dto.symbol,
    baseAsset: dto.base_asset,
    quoteAsset: dto.quote_asset,
    provider: dto.provider,
    displayName: dto.display_name,
    iconKey: dto.icon_key,
    status: dto.status,
    lastPrice: toNumberOrNull(dto.last_price),
    changePct: toNumberOrNull(dto.change_24h_pct),
    volume24h: toNumberOrNull(dto.volume_24h),
    tradingRules: {
      minQuantity: dto.trading_rules.min_quantity,
      minNotional: dto.trading_rules.min_notional,
      stepSize: dto.trading_rules.step_size,
      tickSize: dto.trading_rules.tick_size,
      quotePrecision: dto.trading_rules.quote_precision,
      basePrecision: dto.trading_rules.base_precision,
      supportedIntervals: dto.trading_rules.supported_intervals,
      supportedOrderTypes: dto.trading_rules.supported_order_types,
    },
    funding: {
      supported: dto.funding.supported,
      state: dto.funding.state,
      rate: dto.funding.rate,
      nextFundingTime: dto.funding.next_funding_time,
      source: dto.funding.source,
    },
  }
}

export async function fetchCandles(symbol: string, provider = 'binance', interval = '1h', limit = 1000) {
  const raw = await api.get(`/market-data/${provider}/ohlcv/${symbol}`, {
    params: { interval, limit },
  })
  const candles = z.array(BackendCandleSchema).parse(raw).map(mapBackendCandle)
  return z.array(CandleBarSchema).parse(candles)
}

export async function fetchTicker(symbol: string, provider = 'binance') {
  const raw = await api.get(`/market-data/${provider}/ticker/${symbol}`)
  return TickerSchema.parse(mapBackendTicker(BackendTickerSchema.parse(raw)))
}

export async function fetchAssetSummaries(
  provider = 'binance',
  options: { limit?: number; quoteAsset?: string; symbols?: string[] } = {},
): Promise<MarketAssetSummaryResponse> {
  const raw = await api.get(`${API_ENDPOINTS.marketData}/${provider}/asset-summaries`, {
    params: {
      limit: options.limit ?? 50,
      quote_asset: options.quoteAsset,
      symbols: options.symbols?.map((item) => item.trim().toUpperCase()).filter(Boolean).join(','),
    },
  })
  const parsed = MarketAssetSummaryResponseSchema.parse(raw)
  return {
    provider: parsed.provider,
    source: parsed.source,
    retrievedAt: parsed.retrieved_at,
    assets: parsed.assets.map(mapMarketAssetSummary),
    unavailable: parsed.unavailable,
  }
}

export async function fetchOrderBook(
  symbol: string,
  provider = 'binance',
  depth = 20,
): Promise<OrderBookSnapshot> {
  const raw = await api.get(`${API_ENDPOINTS.marketData}/${provider}/order-book/${symbol}`, {
    params: { limit: depth },
  })
  const parsed = OrderBookResponseSchema.parse(raw)
  return {
    symbol: parsed.symbol,
    provider: parsed.provider,
    source: parsed.source,
    depth: parsed.depth,
    timestamp: parsed.timestamp,
    lastUpdateId: parsed.last_update_id,
    bids: parsed.bids,
    asks: parsed.asks,
  }
}

export async function fetchRecentTrades(
  symbol: string,
  provider = 'binance',
  limit = 50,
): Promise<RecentTradesSnapshot> {
  const raw = await api.get(`${API_ENDPOINTS.marketData}/${provider}/trades/${symbol}`, {
    params: { limit },
  })
  const parsed = RecentTradesResponseSchema.parse(raw)
  return {
    symbol: parsed.symbol,
    provider: parsed.provider,
    source: parsed.source,
    timestamp: parsed.timestamp,
    trades: parsed.trades.map((trade) => ({
      tradeId: trade.trade_id,
      price: trade.price,
      quantity: trade.quantity,
      side: trade.side,
      timestamp: trade.timestamp,
      source: trade.source,
    })),
  }
}
