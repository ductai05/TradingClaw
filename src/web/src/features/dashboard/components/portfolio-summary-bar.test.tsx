import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import { PortfolioSummaryBar } from "./portfolio-summary-bar"

describe("PortfolioSummaryBar", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders loading, ready, empty, unauthorized, network-error, and retry states", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const { container, rerender } = render(<PortfolioSummaryBar loading />)

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()

    rerender(
      <PortfolioSummaryBar
        summary={{
          state: "available",
          source: "portfolio_snapshots",
          items: [
            {
              exchange: "binance",
              state: "available",
              totalValue: 125000,
              changePercent: 1.8,
              trend: [{ label: "Now", value: 80 }],
            },
          ],
        }}
        updatedAt="2026-06-02T00:00:00.000Z"
      />,
    )
    expect(screen.getAllByText("$125,000").length).toBeGreaterThan(0)
    expect(screen.getAllByText(/1\.80%/).length).toBeGreaterThan(0)

    rerender(<PortfolioSummaryBar summary={null} />)
    expect(screen.getByText("Portfolio value unavailable")).toBeDefined()

    rerender(
      <PortfolioSummaryBar
        error={
          new NormalizedApiError({
            code: "unauthorized",
            message: "Sign in required.",
            retryable: false,
            status: 401,
          })
        }
      />,
    )
    expect(screen.getByText("Dashboard requires authentication")).toBeDefined()

    rerender(
      <PortfolioSummaryBar
        error={
          new NormalizedApiError({
            code: "network_error",
            message: "Backend unreachable.",
            retryable: true,
          })
        }
        onRetry={onRetry}
      />,
    )
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders zero balance layout when exchange credentials are not configured", () => {
    render(
      <PortfolioSummaryBar
        summary={{
          state: "unavailable",
          source: "portfolio_snapshots",
          items: [],
          unavailableReason: "Portfolio value is unavailable because no API credentials are configured.",
        }}
      />
    )

    // Should display the normal layout table and padded empty rows instead of error overlays
    expect(screen.getAllByText("$0").length).toBeGreaterThan(0)
    expect(screen.getAllByText("-").length).toBeGreaterThan(0)
    expect(screen.queryByText("Portfolio value unavailable")).toBeNull()
  })
})
