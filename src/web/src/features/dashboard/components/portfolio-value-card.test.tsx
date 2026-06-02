import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { PortfolioValueCard } from "./portfolio-value-card"

describe("PortfolioValueCard", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders skeleton content while loading", () => {
    const { container } = render(<PortfolioValueCard loading />)

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()
  })

  it("renders explicit unavailable state", () => {
    render(
      <PortfolioValueCard
        summary={{
          value: null,
          changePercent: null,
          trend: [],
          unavailableReason: "Portfolio backend contract is not available.",
        }}
      />,
    )

    expect(screen.getByText("Portfolio backend contract is not available.")).toBeDefined()
  })
})
