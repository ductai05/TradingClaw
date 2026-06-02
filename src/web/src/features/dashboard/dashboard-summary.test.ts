import { describe, expect, it } from "vitest"

import { mapMonitorAlertsDto, mapMonitorStatusDto } from "./dashboard-api"
import { mapDashboardSummary } from "./dashboard-summary"

const status = mapMonitorStatusDto({
  total_simulations: 4,
  by_status: { running: 2, triggered: 1, stopped: 1 },
  components: { backend: "ok" },
  timestamp: "2026-06-02T00:00:00.000Z",
})

const alerts = mapMonitorAlertsDto({
  total: 1,
  limit: 5,
  alerts: [
    {
      alert_id: "alert-1",
      simulation_id: "sim-1",
      alert_type: "stop_loss_triggered",
      trigger_price: "68420",
      tick: {
        symbol: "BTCUSDT",
        price: "68420",
        timestamp: "2026-06-02T00:00:00.000Z",
      },
      metadata: {},
      mode: "paper",
      created_at: "2026-06-02T00:01:00.000Z",
    },
  ],
})

describe("mapDashboardSummary", () => {
  it("maps monitor status and alerts into dashboard cards", () => {
    const summary = mapDashboardSummary(status, alerts)

    expect(summary.botStatuses).toEqual([
      { status: "running", label: "Running", count: 2 },
      { status: "triggered", label: "Triggered", count: 1 },
      { status: "stopped", label: "Stopped", count: 1 },
    ])
    expect(summary.alerts[0]).toMatchObject({
      id: "alert-1",
      symbol: "BTCUSDT",
      severity: "high",
      price: 68420,
    })
    expect(summary.markets[0]).toMatchObject({ symbol: "BTCUSDT", state: "ready" })
  })

  it("returns empty dashboard data without fabricated monitor values", () => {
    const summary = mapDashboardSummary()

    expect(summary.portfolio.unavailableReason).toBeTruthy()
    expect(summary.botStatuses).toEqual([])
    expect(summary.markets).toEqual([])
  })
})
