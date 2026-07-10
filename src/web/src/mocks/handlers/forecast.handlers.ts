import { http, HttpResponse } from 'msw'

export const forecastHandlers = [
  http.get('*/api/forecast/latest', () => {
    return HttpResponse.json({
      symbol: 'BTCUSDT',
      action: 'BUY',
      confidence: 0.78,
      summary:
        'Multiple bullish signals converging. AI model detects early accumulation phase with high probability of upward breakout within 24-48 hours.',
      evidence: [
        'RSI divergence on 4H timeframe',
        'On-chain whale accumulation detected',
        'Fear & Greed trending from Fear to Neutral',
        'MACD bullish crossover confirmed',
      ],
      timestamp: new Date().toISOString(),
    })
  }),

  http.get('*/api/forecast/fear-greed', () => {
    return HttpResponse.json({
      value: 42,
      label: 'Fear',
      updatedAt: new Date().toISOString(),
    })
  }),
]
