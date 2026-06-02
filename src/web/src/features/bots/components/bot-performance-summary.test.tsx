import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { BotPerformanceSummary } from "./bot-performance-summary"
import { SimulationHistoryTimeline } from "./simulation-history-timeline"

describe("bot performance panels", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders performance summary cards", () => {
    render(
      <BotPerformanceSummary
        performance={{
          alertCount: 2,
          lastTickAt: null,
          status: "active",
        }}
      />,
    )

    expect(screen.getByText("active")).toBeDefined()
    expect(screen.getByText("2")).toBeDefined()
    expect(screen.getByText("No ticks")).toBeDefined()
  })

  it("renders simulation timeline empty and populated states", () => {
    render(<SimulationHistoryTimeline events={[]} />)

    expect(screen.getByText("No simulation events yet.")).toBeDefined()

    cleanup()
    render(
      <SimulationHistoryTimeline
        events={[
          {
            id: "event-1",
            label: "stop loss triggered",
            timestamp: "2026-06-02T00:00:00.000Z",
            detail: "Triggered at 48000",
          },
        ]}
      />,
    )

    expect(screen.getByText("stop loss triggered")).toBeDefined()
    expect(screen.getByText("Triggered at 48000")).toBeDefined()
  })
})
