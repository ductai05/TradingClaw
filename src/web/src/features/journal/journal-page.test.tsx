import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"

import Journal from "."

describe("Journal page", () => {
  afterEach(() => {
    cleanup()
    localStorage.clear()
  })

  it("creates a trade journal entry, marks the calendar date, filters entries, and shows tutor feedback", async () => {
    const user = userEvent.setup()
    render(<Journal />)

    await user.click(screen.getByRole("button", { name: "New Entry" }))
    await user.clear(screen.getByLabelText("Date"))
    await user.type(screen.getByLabelText("Date"), "2026-06-03")
    await user.type(screen.getByLabelText("Symbol"), "BTCUSDT")
    await user.selectOptions(screen.getByLabelText("Type"), "long")
    await user.type(screen.getByLabelText("Entry price"), "50000")
    await user.type(screen.getByLabelText("Exit price"), "51200")
    await user.type(screen.getByLabelText("PnL"), "1200")
    await user.type(screen.getByLabelText("Notes"), "Breakout followed the plan.")
    await user.type(screen.getByLabelText("Tags"), "breakout, plan")
    await user.click(screen.getByRole("button", { name: "Save Entry" }))

    expect(screen.getByText("BTCUSDT trade")).toBeDefined()
    expect(screen.getAllByText("2026-06-03").length).toBeGreaterThan(0)
    expect(screen.getByText("Tutor Feedback")).toBeDefined()
    expect(screen.getByLabelText("Calendar date 2026-06-03 has entries")).toBeDefined()

    await user.type(screen.getByLabelText("Search journal"), "btc")
    expect(screen.getByText("BTCUSDT trade")).toBeDefined()

    await user.clear(screen.getByLabelText("Search journal"))
    await user.type(screen.getByLabelText("Search journal"), "eth")
    expect(screen.getByText("No journal entries match your filters")).toBeDefined()
  })
})
