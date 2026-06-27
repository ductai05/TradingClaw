import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import { AnomalyDetectionPanel } from "./anomaly-detection-panel"

const anomalies = [
  {
    id: "anomaly-1",
    time: 1780444800,
    price: 68500,
    severity: "high" as const,
    description: "BTCUSDT volatility spike",
  },
  {
    id: "anomaly-2",
    time: 1780448400,
    price: 68000,
    severity: "medium" as const,
    description: "BTCUSDT volume anomaly",
  },
  {
    id: "anomaly-3",
    time: 1780452000,
    price: null,
    severity: "low" as const,
    description: "BTCUSDT low confidence anomaly",
  },
]

describe("AnomalyDetectionPanel", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders loading and empty states with advisory text", () => {
    const { rerender } = render(<AnomalyDetectionPanel data={[]} isLoading />)

    expect(screen.getByText("Anomaly Detection (Isolation Forest)")).toBeDefined()

    rerender(
      <AnomalyDetectionPanel
        data={[]}
        status={{
          message: "No persisted anomaly events.",
          state: "unavailable",
        }}
      />,
    )

    expect(screen.getByText("Isolation Forest unavailable")).toBeDefined()
    expect(screen.getByText("No persisted anomaly events.")).toBeDefined()
    expect(screen.getByText(/informational only and not trading advice/i)).toBeDefined()
  })

  it("renders retryable error state", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <AnomalyDetectionPanel
        data={[]}
        error={
          new NormalizedApiError({
            code: "network_error",
            message: "Anomaly backend unreachable.",
            retryable: true,
          })
        }
        onRetry={onRetry}
      />,
    )

    expect(screen.getByText("Anomaly data unavailable")).toBeDefined()
    expect(screen.getByText("Anomaly backend unreachable.")).toBeDefined()

    await user.click(screen.getByRole("button", { name: /retry/i }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders anomaly rows, severity colors, metadata, and fallback badges", () => {
    const { container } = render(
      <AnomalyDetectionPanel
        data={anomalies}
        status={{
          expiresAt: "2026-06-03T01:02:00.000Z",
          generatedAt: "2026-06-03T00:02:00.000Z",
          isStale: true,
          source: "ml_result_persistence",
          state: "success",
        }}
        isMock
      />,
    )

    expect(screen.getByText("Available")).toBeDefined()
    expect(screen.getByText("Stale")).toBeDefined()
    expect(screen.getByText("Demo fallback")).toBeDefined()
    expect(screen.getByText("BTCUSDT volatility spike")).toBeDefined()
    expect(screen.getByText("BTCUSDT volume anomaly")).toBeDefined()
    expect(screen.getByText("BTCUSDT low confidence anomaly")).toBeDefined()
    expect(screen.getByText("$68,500")).toBeDefined()
    expect(screen.getByText("Unavailable")).toBeDefined()
    expect(screen.getByText(/Generated /)).toBeDefined()
    expect(screen.getByText(/Expires /)).toBeDefined()
    expect(screen.getByText(/informational only and not trading advice/i)).toBeDefined()

    expect(container.querySelector(".bg-rose-500")).not.toBeNull()
    expect(container.querySelector(".bg-amber-500")).not.toBeNull()
    expect(container.querySelector(".bg-blue-500")).not.toBeNull()
  })
})
