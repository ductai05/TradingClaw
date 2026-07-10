import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { notifyApiAuthReady, setApiAuthReadyProvider, setApiAuthTokenProvider } from "@/lib/api-client"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  useDashboardAlerts,
  useDashboardBotStatus,
  useDashboardMarketTrend,
  useDashboardPortfolio,
  useDashboardPortfolioHistory,
  useDashboardRecentActivity,
  useDashboardStatus,
} from "./hooks/use-dashboard-data"

const unsupported = {
  ai_prediction: {
    state: "unavailable",
    reason: "phase_f_not_implemented",
    source: "not_implemented",
    message: "AI prediction remains unavailable until Phase F.",
  },
  news: {
    state: "unavailable",
    reason: "news_contract_not_implemented",
    source: "not_implemented",
    message: "News is unavailable.",
  },
  sentiment: {
    state: "unavailable",
    reason: "phase_f_not_implemented",
    source: "not_implemented",
    message: "Sentiment is unavailable.",
  },
  ml: {
    state: "unavailable",
    reason: "ml_gateway_not_implemented",
    source: "not_implemented",
    message: "ML gateway data is unavailable.",
  },
}

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

function mockDashboardResponse(url?: string) {
  if (url === API_ENDPOINTS.dashboardPortfolio) {
    return {
      state: "unavailable",
      source: "portfolio_snapshots",
      base_currency: "USD",
      unavailable_reason: "portfolio_snapshot_writer_missing",
    }
  }
  if (url === API_ENDPOINTS.dashboardPortfolioHistory) {
    return {
      state: "unavailable",
      source: "portfolio_snapshots",
      base_currency: "USD",
      points: [],
      unavailable_reason: "portfolio_snapshot_writer_missing",
    }
  }
  if (url === `${API_ENDPOINTS.dashboardMarketTrend}/BTCUSDT`) {
    return {
      state: "empty",
      symbol: "BTCUSDT",
      provider: "binance",
      source: "binance_testnet",
      interval: "1h",
      ticker: null,
      candles: [],
      unsupported,
    }
  }
  if (url === API_ENDPOINTS.dashboardBotStatus) {
    return {
      state: "available",
      source: "simulation_store",
      mode: "in_memory_simulation",
      durable: false,
      total_simulations: 1,
      by_status: { running: 1 },
      message: "Bot status reflects current in-memory simulations only.",
      last_updated_at: "2026-06-02T00:00:00.000Z",
    }
  }
  if (url === API_ENDPOINTS.dashboardAlerts) {
    return {
      state: "empty",
      source: "simulation_store",
      scope: "simulation_system_alerts",
      durable: false,
      alerts: [],
      total: 0,
      limit: 2,
      message: "No simulation alerts have been emitted.",
      last_updated_at: "2026-06-02T00:00:00.000Z",
    }
  }
  if (url === API_ENDPOINTS.dashboardRecentActivity) {
    return {
      state: "empty",
      source: "binance_testnet",
      account_mode: "sandbox",
      orders: [],
      next_cursor: null,
      limit: 8,
      last_updated_at: "2026-06-02T00:00:00.000Z",
    }
  }
  return {
    state: "connected",
    components: [],
    unsupported,
    checked_at: "2026-06-02T00:00:00.000Z",
  }
}

function HookProbe() {
  const portfolio = useDashboardPortfolio()
  const history = useDashboardPortfolioHistory(30)
  const marketTrend = useDashboardMarketTrend("BTCUSDT", "1h", 48)
  const botStatus = useDashboardBotStatus()
  const alerts = useDashboardAlerts(2)
  const recentActivity = useDashboardRecentActivity(8)
  const backendStatus = useDashboardStatus()

  return (
    <div>
      <div data-testid="portfolio-state">
        {portfolio.isError ? "portfolio-error" : portfolio.data ? "portfolio-ready" : "portfolio-loading"}
      </div>
      <div data-testid="history-state">
        {history.isError ? "history-error" : history.data ? "history-ready" : "history-loading"}
      </div>
      <div data-testid="market-state">
        {marketTrend.isError ? "market-error" : marketTrend.data ? "market-ready" : "market-loading"}
      </div>
      <div data-testid="bot-state">
        {botStatus.isError ? "bot-error" : botStatus.data ? "bot-ready" : "bot-loading"}
      </div>
      <div data-testid="alerts-state">
        {alerts.isError ? "alerts-error" : alerts.data ? "alerts-ready" : "alerts-loading"}
      </div>
      <div data-testid="activity-state">
        {recentActivity.isError ? "activity-error" : recentActivity.data ? "activity-ready" : "activity-loading"}
      </div>
      <div data-testid="status-state">
        {backendStatus.isError ? "status-error" : backendStatus.data ? "status-ready" : "status-loading"}
      </div>
    </div>
  )
}

function renderProbe() {
  return render(
    <QueryClientProvider client={createTestClient()}>
      <HookProbe />
    </QueryClientProvider>,
  )
}

describe("dashboard query hooks", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
    setApiAuthReadyProvider(null)
    setApiAuthTokenProvider(null)
  })

  it("waits for a restored auth token before dashboard queries hit the API", async () => {
    let authReady = false
    let accessToken: string | null = null
    const authorizationHeaders: Array<string | undefined> = []

    setApiAuthReadyProvider(() => authReady)
    setApiAuthTokenProvider(() => accessToken)
    installApiMock((config) => {
      authorizationHeaders.push(config.headers.Authorization?.toString())
      return mockDashboardResponse(config.url)
    })

    renderProbe()

    await Promise.resolve()
    expect(authorizationHeaders).toEqual([])

    accessToken = "dashboard-token"
    authReady = true
    notifyApiAuthReady()

    await waitFor(() => {
      expect(screen.getByTestId("portfolio-state").textContent).toBe("portfolio-ready")
      expect(screen.getByTestId("history-state").textContent).toBe("history-ready")
      expect(screen.getByTestId("market-state").textContent).toBe("market-ready")
      expect(screen.getByTestId("bot-state").textContent).toBe("bot-ready")
      expect(screen.getByTestId("alerts-state").textContent).toBe("alerts-ready")
      expect(screen.getByTestId("activity-state").textContent).toBe("activity-ready")
      expect(screen.getByTestId("status-state").textContent).toBe("status-ready")
    })
    expect(authorizationHeaders).toHaveLength(7)
    expect(authorizationHeaders.every((header) => header === "Bearer dashboard-token")).toBe(true)
  })

  it("keeps dashboard contracts independent when portfolio fails", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.dashboardPortfolio) {
        throw new NormalizedApiError({
          code: "network_error",
          message: "Portfolio unavailable.",
          retryable: true,
        })
      }
      return mockDashboardResponse(config.url)
    })

    renderProbe()

    await waitFor(() => {
      expect(screen.getByTestId("portfolio-state").textContent).toBe("portfolio-error")
      expect(screen.getByTestId("market-state").textContent).toBe("market-ready")
      expect(screen.getByTestId("bot-state").textContent).toBe("bot-ready")
      expect(screen.getByTestId("alerts-state").textContent).toBe("alerts-ready")
      expect(screen.getByTestId("activity-state").textContent).toBe("activity-ready")
    })
  })

  it("keeps bot status ready when alerts fail", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.dashboardAlerts) {
        throw new NormalizedApiError({
          code: "unauthorized",
          message: "Alerts require auth.",
          retryable: false,
          status: 401,
        })
      }
      return mockDashboardResponse(config.url)
    })

    renderProbe()

    await waitFor(() => {
      expect(screen.getByTestId("bot-state").textContent).toBe("bot-ready")
      expect(screen.getByTestId("alerts-state").textContent).toBe("alerts-error")
    })
  })
})
