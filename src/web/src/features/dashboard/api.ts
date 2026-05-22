import { apiAdapter } from '@/lib/api/adapter'
import { AiForecastSchema, FearGreedSchema } from '@/types/forecast'
import { PortfolioSummarySchema } from '@/types/portfolio'

export async function fetchForecast() {
  const raw = await apiAdapter.get('/api/forecast/latest')
  return AiForecastSchema.parse(raw)
}

export async function fetchFearGreed() {
  const raw = await apiAdapter.get('/api/forecast/fear-greed')
  return FearGreedSchema.parse(raw)
}

export async function fetchPortfolio() {
  const raw = await apiAdapter.get('/api/portfolio')
  return PortfolioSummarySchema.parse(raw)
}
