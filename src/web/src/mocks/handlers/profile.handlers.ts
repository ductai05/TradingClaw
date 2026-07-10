import { http, HttpResponse } from 'msw'

// Matches GET {VITE_API_URL}/profiles/me (API_ENDPOINTS.profile). Returns a completed
// profile so ProtectedRoute passes the onboarding gate during mock-auth UI review.
export const profileHandlers = [
  http.get('*/profiles/me', () =>
    HttpResponse.json({
      id: 'mock-user-0001',
      email: 'trader@tradingclaw.dev',
      full_name: 'Mock Trader',
      avatar_url: '',
      risk_level: 'medium',
      investment_goal: 'Grow capital steadily',
      onboarding_completed: true,
      user_state: 'active',
      updated_at: new Date().toISOString(),
    }),
  ),
]
