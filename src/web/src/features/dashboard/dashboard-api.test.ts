import { beforeEach, describe, expect, it } from "vitest"

import { apiClient } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  getMonitorAlerts,
  getMonitorStatus,
  mapDashboardErrorStatus,
  mapMonitorAlertsDto,
  mapMonitorStatusDto,
} from "./dashboard-api"
import { getLatestNewsSummary } from "./news-summary-api"
import { createSignalOrderPreview, getSignalExplanation, getSignals } from "./signals-api"

describe("dashboard-api", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  it("maps monitor status backend responses into dashboard status values", () => {
    expect(
      mapMonitorStatusDto({
        total_simulations: 4,
        by_status: { running: 2, triggered: 1, stopped: 1 },
        components: { backend: "ok", bot_engine: "ok" },
        timestamp: "2026-06-02T00:00:00.000Z",
      }),
    ).toMatchObject({
      totalSimulations: 4,
      byStatus: { running: 2, triggered: 1, stopped: 1 },
      components: { backend: "ok", bot_engine: "ok" },
      updatedAt: "2026-06-02T00:00:00.000Z",
    })
  })

  it("maps monitor alerts into severity, price, and timestamp display values", () => {
    const mapped = mapMonitorAlertsDto({
      total: 2,
      limit: 5,
      alerts: [
        {
          alert_id: "alert-1",
          simulation_id: "sim-1",
          alert_type: "stop_loss_triggered",
          trigger_price: "68420.50",
          tick: {
            symbol: "BTCUSDT",
            price: "68420.50",
            timestamp: "2026-06-02T00:00:00.000Z",
          },
          metadata: {},
          mode: "paper",
          created_at: "2026-06-02T00:01:00.000Z",
        },
        {
          alert_id: "alert-2",
          simulation_id: "sim-2",
          alert_type: "take_profit_triggered",
          trigger_price: "3810",
          tick: {
            symbol: "ETHUSDT",
            price: "3810",
            timestamp: "2026-06-02T00:02:00.000Z",
          },
          metadata: {},
          mode: "paper",
          created_at: "2026-06-02T00:03:00.000Z",
        },
      ],
    })

    expect(mapped.alerts[0]).toMatchObject({
      alertType: "stop loss triggered",
      id: "alert-1",
      price: 68420.5,
      severity: "high",
      symbol: "BTCUSDT",
    })
    expect(mapped.alerts[1].severity).toBe("medium")
  })

  it("calls monitor endpoints through the shared API client", async () => {
    const seenRequests: Array<{ method?: string; params?: unknown; url?: string }> = []
    installApiMock((config) => {
      seenRequests.push({ method: config.method, params: config.params, url: config.url })
      if (config.url === API_ENDPOINTS.monitorAlerts) {
        return { alerts: [], total: 0, limit: 3 }
      }
      return {
        total_simulations: 0,
        by_status: { running: 0, triggered: 0, stopped: 0 },
        components: { backend: "ok" },
        timestamp: "2026-06-02T00:00:00.000Z",
      }
    })

    await expect(getMonitorStatus()).resolves.toMatchObject({ totalSimulations: 0 })
    await expect(getMonitorAlerts(3)).resolves.toMatchObject({ limit: 3 })

    expect(seenRequests).toEqual([
      { method: "get", params: undefined, url: API_ENDPOINTS.monitorStatus },
      { method: "get", params: { limit: 3 }, url: API_ENDPOINTS.monitorAlerts },
    ])
    expect(apiClient.defaults.adapter).not.toBeNull()
  })

  it("calls signal and news endpoints through the shared API client", async () => {
    const seenRequests: Array<{ method?: string; params?: unknown; url?: string }> = []
    installApiMock((config) => {
      seenRequests.push({ method: config.method, params: config.params, url: config.url })
      if (config.url === API_ENDPOINTS.signals) return { items: [], total: 0 }
      if (config.url === API_ENDPOINTS.signalExplanation("sig-1")) {
        return { signal_id: "sig-1", language: "vi", explanation: "ok", factors: [], fallback_used: false }
      }
      if (config.url === API_ENDPOINTS.signalOrderPreview("sig-1")) {
        return { signal_id: "sig-1", mode: "sandbox", asset_symbol: "BTCUSDT", direction: "BUY", quantity: 0.01, order_type: "MARKET", warning: "sandbox" }
      }
      return { summary_type: "DAILY", generated_at: "2026-06-04T00:00:00Z", status: "READY", items: [{ rank: 1, headline: "h", sentiment_label: "neutral", fact_score: 0.8, importance_score: 0.7, summary_text: "s" }] }
    })

    await getSignals("BTCUSDT", 2)
    await getSignalExplanation("sig-1")
    await createSignalOrderPreview("sig-1", 0.01)
    await getLatestNewsSummary("DAILY")

    expect(seenRequests).toEqual([
      { method: "get", params: { asset_symbol: "BTCUSDT", limit: 2 }, url: API_ENDPOINTS.signals },
      { method: "get", params: undefined, url: API_ENDPOINTS.signalExplanation("sig-1") },
      { method: "post", params: undefined, url: API_ENDPOINTS.signalOrderPreview("sig-1") },
      { method: "get", params: { summary_type: "DAILY" }, url: API_ENDPOINTS.latestNewsSummary },
    ])
  })

  it("classifies dashboard backend errors for protected workflow states", () => {
    expect(
      mapDashboardErrorStatus(
        new NormalizedApiError({
          code: "unauthorized",
          message: "Sign in required.",
          retryable: false,
          status: 401,
        }),
      ),
    ).toBe("unauthorized")
    expect(
      mapDashboardErrorStatus(
        new NormalizedApiError({
          code: "network_error",
          message: "Backend unreachable.",
          retryable: true,
        }),
      ),
    ).toBe("network-error")
  })
})
