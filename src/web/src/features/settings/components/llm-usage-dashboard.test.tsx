import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { mockLLMUsageSummary } from "../llm-api"
import { LLMUsageDashboard } from "./llm-usage-dashboard"

afterEach(() => cleanup())

describe("LLMUsageDashboard", () => {
  it("renders dashboard cards and utilization tone", async () => {
    const user = userEvent.setup()
    const onRefresh = vi.fn()

    render(
      <LLMUsageDashboard
        summary={{ ...mockLLMUsageSummary, budgetUtilizationPercent: 92 }}
        onRefresh={onRefresh}
      />,
    )

    expect(screen.getByText("Total Spent")).toBeDefined()
    expect(screen.getByText("Remaining Budget")).toBeDefined()
    expect(screen.getByText("Total Requests")).toBeDefined()
    expect(screen.getByText("Total Tokens")).toBeDefined()
    expect(screen.getByTestId("llm-budget-utilization").getAttribute("data-utilization-tone")).toBe("red")

    await user.click(screen.getByRole("button", { name: /refresh usage/i }))
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })
})
