import { http, HttpResponse } from 'msw'
import portfolio from '../fixtures/portfolio.json'

export const portfolioHandlers = [
  http.get('*/api/portfolio', () => {
    return HttpResponse.json(portfolio)
  }),
]
