import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { NormalizedApiError } from "@/lib/api-errors"
import { RecentAlertsTimeline } from "./recent-alerts-timeline"

const notifyDashboardAlertMock = vi.hoisted(() => vi.fn())

vi.mock("@/components/shared/toast-events", () => ({
  notifyDashboardAlert: notifyDashboardAlertMock,
}))

describe("RecentAlertsTimeline", () => {
  afterEach(() => {
    cleanup()
    notifyDashboardAlertMock.mockReset()
  })

  it("renders alert severity labels", () => {
    render(
      <MemoryRouter>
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
        />
      </MemoryRouter>,
    )

    expect(screen.getByText("high")).toBeDefined()
    expect(screen.getByText("medium")).toBeDefined()
  })

  it("renders empty state when no alerts exist", () => {
    render(
      <MemoryRouter>
        <RecentAlertsTimeline alerts={[]} />
      </MemoryRouter>,
    )

    expect(screen.getByText("No simulation or system alerts received.")).toBeDefined()
  })

  it("renders retry state for network errors", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(
      <MemoryRouter>
        <RecentAlertsTimeline
          error={
            new NormalizedApiError({
              code: "network_error",
              message: "Backend unreachable.",
              retryable: true,
            })
          }
          onRetry={onRetry}
        />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole("button", { name: /retry/i }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("deduplicates dashboard alert toasts by alert id", () => {
    const alert = {
      alertType: "stop loss triggered",
      createdAt: "2026-06-02T00:00:00.000Z",
      id: "alert-1",
      price: 68420,
      severity: "high" as const,
      symbol: "BTCUSDT",
    }
    const { rerender } = render(
      <MemoryRouter>
        <RecentAlertsTimeline alerts={[alert]} />
      </MemoryRouter>,
    )

    rerender(
      <MemoryRouter>
        <RecentAlertsTimeline alerts={[alert]} />
      </MemoryRouter>,
    )
    rerender(
      <MemoryRouter>
        <RecentAlertsTimeline
          alerts={[{ ...alert, id: "alert-2", alertType: "risk threshold breached" }]}
        />
      </MemoryRouter>,
    )

    expect(notifyDashboardAlertMock).toHaveBeenCalledTimes(2)
    expect(notifyDashboardAlertMock).toHaveBeenLastCalledWith(
      "BTCUSDT risk threshold breached",
    )
  })
})
