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
          changePercent: 1.8,
          trend: [{ label: "Now", value: 80 }],
          value: 125000,
        }}
        updatedAt="2026-06-02T00:00:00.000Z"
      />,
    )
    expect(screen.getByText("$125,000")).toBeDefined()
    expect(screen.getByText(/1.8%/)).toBeDefined()

    rerender(<PortfolioSummaryBar summary={null} />)
    expect(screen.queryByText("Portfolio summary unavailable")).toBeNull()
    expect(container.firstChild).toBeNull()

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
})
