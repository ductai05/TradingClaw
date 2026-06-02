import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { RecentAlertsTimeline } from "./recent-alerts-timeline"

describe("RecentAlertsTimeline", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders alert severity labels", () => {
    render(
      <RecentAlertsTimeline
        alerts={[
          {
            id: "alert-1",
            symbol: "BTCUSDT",
            alertType: "stop loss triggered",
            severity: "high",
            price: 68420,
            createdAt: "2026-06-02T00:00:00.000Z",
          },
          {
            id: "alert-2",
            symbol: "ETHUSDT",
            alertType: "take profit triggered",
            severity: "medium",
            price: 3810,
            createdAt: "2026-06-02T00:00:00.000Z",
          },
        ]}
      />,
    )

    expect(screen.getByText("high")).toBeDefined()
    expect(screen.getByText("medium")).toBeDefined()
  })

  it("renders empty state when no alerts exist", () => {
    render(<RecentAlertsTimeline alerts={[]} />)

    expect(screen.getByText("No alerts received.")).toBeDefined()
  })
})
