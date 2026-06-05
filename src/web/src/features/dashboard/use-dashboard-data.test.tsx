import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { notifyApiAuthReady, setApiAuthReadyProvider, setApiAuthTokenProvider } from "@/lib/api-client"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { useMonitorStatus, useRecentMonitorAlerts } from "./hooks/use-dashboard-data"

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

function HookProbe() {
  const status = useMonitorStatus()
  const alerts = useRecentMonitorAlerts(2)

  return (
    <div>
      <div data-testid="status-state">
        {status.isError ? "status-error" : status.data ? "status-ready" : "status-loading"}
      </div>
      <div data-testid="alerts-state">
        {alerts.isError ? "alerts-error" : alerts.data ? "alerts-ready" : "alerts-loading"}
      </div>
      <div data-testid="alerts-count">{alerts.data?.alerts.length ?? 0}</div>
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

      if (config.url === API_ENDPOINTS.monitorAlerts) {
        return {
          total: 0,
          limit: 2,
          alerts: [],
        }
      }

      return {
        total_simulations: 2,
        by_status: { running: 1, triggered: 1, stopped: 0 },
        components: { backend: "ok" },
        timestamp: "2026-06-02T00:00:00.000Z",
      }
    })

    renderProbe()

    await Promise.resolve()
    expect(authorizationHeaders).toEqual([])

    accessToken = "dashboard-token"
    authReady = true
    notifyApiAuthReady()

    await waitFor(() => {
      expect(screen.getByTestId("status-state").textContent).toBe("status-ready")
      expect(screen.getByTestId("alerts-state").textContent).toBe("alerts-ready")
    })
    expect(authorizationHeaders).toEqual(["Bearer dashboard-token", "Bearer dashboard-token"])
  })

  it("keeps monitor status and alerts independent when status fails", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.monitorStatus) {
        throw new NormalizedApiError({
          code: "network_error",
          message: "Status unavailable.",
          retryable: true,
        })
      }
      return {
        total: 1,
        limit: 2,
        alerts: [
          {
            alert_id: "alert-1",
            simulation_id: "sim-1",
            alert_type: "take_profit_triggered",
            trigger_price: "3810",
            tick: { symbol: "ETHUSDT", price: "3810", timestamp: "2026-06-02T00:00:00.000Z" },
            metadata: {},
            mode: "paper",
            created_at: "2026-06-02T00:01:00.000Z",
          },
        ],
      }
    })

    renderProbe()

    await waitFor(() => {
      expect(screen.getByTestId("status-state").textContent).toBe("status-error")
      expect(screen.getByTestId("alerts-state").textContent).toBe("alerts-ready")
      expect(screen.getByTestId("alerts-count").textContent).toBe("1")
    })
  })

  it("keeps monitor status ready when alerts fail", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.monitorAlerts) {
        throw new NormalizedApiError({
          code: "unauthorized",
          message: "Alerts require auth.",
          retryable: false,
          status: 401,
        })
      }
      return {
        total_simulations: 2,
        by_status: { running: 1, triggered: 1, stopped: 0 },
        components: { backend: "ok" },
        timestamp: "2026-06-02T00:00:00.000Z",
      }
    })

    renderProbe()

    await waitFor(() => {
      expect(screen.getByTestId("status-state").textContent).toBe("status-ready")
      expect(screen.getByTestId("alerts-state").textContent).toBe("alerts-error")
    })
  })
})
