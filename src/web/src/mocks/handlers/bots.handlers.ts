import { http, HttpResponse } from 'msw'
import bots from '../fixtures/bots.json'

export const botsHandlers = [
  http.get('*/api/bots', () => {
    return HttpResponse.json(bots)
  }),

  http.get('/api/bots/:id', ({ params }) => {
    const bot = bots.find((b) => b.id === params.id)
    if (!bot) return new HttpResponse(null, { status: 404 })
    return HttpResponse.json(bot)
  }),

  http.patch('*/api/bots/:id/status', async ({ params, request }) => {
    const body = await request.json() as { status: string }
    const bot = bots.find((b) => b.id === params.id)
    if (!bot) return new HttpResponse(null, { status: 404 })
    return HttpResponse.json({ ...bot, status: body.status })
  }),
]
