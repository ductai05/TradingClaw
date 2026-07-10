import { marketHandlers } from './market.handlers'
import { portfolioHandlers } from './portfolio.handlers'
import { botsHandlers } from './bots.handlers'
import { forecastHandlers } from './forecast.handlers'
import { profileHandlers } from './profile.handlers'

export const handlers = [
  ...profileHandlers,
  ...marketHandlers,
  ...portfolioHandlers,
  ...botsHandlers,
  ...forecastHandlers,
]
