import { marketHandlers } from './market.handlers'
import { portfolioHandlers } from './portfolio.handlers'
import { botsHandlers } from './bots.handlers'
import { forecastHandlers } from './forecast.handlers'

export const handlers = [
  ...marketHandlers,
  ...portfolioHandlers,
  ...botsHandlers,
  ...forecastHandlers,
]
