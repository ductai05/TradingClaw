import { describe, expect, it } from "vitest"

import { mapDashboardSummary } from "./dashboard-summary"
import type { MonitorAlertList, MonitorStatus } from "@/types/monitor"

const status: MonitorStatus = {
  total_simulations: 4,
  by_status: { running: 2, triggered: 1, stopped: 1 },
  components: { backend: "ok" },
  timestamp: "2026-06-02T00:00:00.000Z",
}

const alerts: MonitorAlertList = {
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
}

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

  it("returns unavailable fallbacks without backend data", () => {
    const summary = mapDashboardSummary()

    expect(summary.portfolio.unavailableReason).toBeTruthy()
    expect(summary.botStatuses).toContainEqual({
      status: "unavailable",
      label: "Unavailable",
      count: 1,
    })
    expect(summary.markets[0]).toMatchObject({ state: "empty" })
  })
})
