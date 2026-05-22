import { http, HttpResponse } from 'msw'
import candles from '../fixtures/candles.json'

export const marketHandlers = [
  http.get('*/api/market/:symbol/candles', () => {
    return HttpResponse.json(candles)
  }),

  http.get('*/api/market/:symbol/ticker', ({ params }) => {
    return HttpResponse.json({
      symbol: params.symbol,
      price: 47500,
      change: 850,
      changePct: 1.82,
      volume: 28400,
    })
  }),

  http.get('*/api/market/:symbol/signal', ({ params }) => {
    return HttpResponse.json({
      symbol: params.symbol,
      action: 'BUY',
      confidence: 0.82,
      reasoning:
        'RSI recovering from oversold levels (32 → 48). MACD bullish crossover confirmed on 4H chart. Order book shows strong bid support at $46,800. AI model detects accumulation pattern consistent with prior breakout setups.',
      targetPrice: 49800,
      timestamp: new Date().toISOString(),
    })
  }),
]
