import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"

import { LLMUsageLimits } from "./llm-usage-limits"

afterEach(() => cleanup())

describe("LLMUsageLimits", () => {
  it("updates budget thresholds and summary", async () => {
    const user = userEvent.setup()

    render(<LLMUsageLimits />)

    await user.selectOptions(screen.getByLabelText(/limit type/i), "day")
    await user.clear(screen.getByLabelText(/budget amount/i))
    await user.type(screen.getByLabelText(/budget amount/i), "120")
    fireEvent.change(screen.getByLabelText(/soft limit/i), { target: { value: "60" } })
    fireEvent.change(screen.getByLabelText(/hard limit/i), { target: { value: "90" } })

    expect(screen.getAllByText(/per day/i).length).toBeGreaterThan(0)
    expect(screen.getByText("$72.00 soft alert")).toBeDefined()
    expect(screen.getByText("$108.00 hard stop")).toBeDefined()
  })

  it("disables budget controls in unlimited mode", async () => {
    const user = userEvent.setup()

    render(<LLMUsageLimits />)

    await user.selectOptions(screen.getByLabelText(/limit type/i), "unlimited")

    expect((screen.getByLabelText(/budget amount/i) as HTMLInputElement).disabled).toBe(true)
    expect(screen.getByText(/no budget cap is active/i)).toBeDefined()
  })
})
