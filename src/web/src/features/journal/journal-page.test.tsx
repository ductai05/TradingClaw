import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import { afterEach, describe, expect, it } from "vitest"

import Journal from "."

// Journal reads router state (Tutor->Journal handoff prefill), so it must mount inside a Router.
function renderJournal() {
  return render(
    <MemoryRouter>
      <Journal />
    </MemoryRouter>,
  )
}

describe("Journal page", () => {
  afterEach(() => {
    cleanup()
    localStorage.clear()
  })

  it("creates a trade journal entry, marks the calendar date, filters entries, and shows tutor feedback", async () => {
    const user = userEvent.setup()
    renderJournal()

    await user.click(screen.getByRole("button", { name: "New Entry" }))
    expect(screen.getByRole("dialog", { name: /new journal entry/i })).toBeDefined()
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

    expect(screen.queryByRole("dialog", { name: /new journal entry/i })).toBeNull()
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

  it("edits an existing entry in place and persists the changed fields", async () => {
    const user = userEvent.setup()
    renderJournal()

    await user.click(screen.getByRole("button", { name: "New Entry" }))
    await user.type(screen.getByLabelText("Symbol"), "BTCUSDT")
    await user.type(screen.getByLabelText("Notes"), "Breakout followed the plan.")
    await user.click(screen.getByRole("button", { name: "Save Entry" }))

    expect(screen.getByText("BTCUSDT trade")).toBeDefined()

    await user.click(screen.getByRole("button", { name: "Edit BTCUSDT trade" }))
    await user.clear(screen.getByLabelText("Symbol"))
    await user.type(screen.getByLabelText("Symbol"), "ethusdt")
    await user.clear(screen.getByLabelText("Notes"))
    await user.type(screen.getByLabelText("Notes"), "Reworked the thesis on the retest.")
    await user.click(screen.getByRole("button", { name: "Update Entry" }))

    // Updates in place: no duplicate card, symbol + notes reflect the edit.
    expect(screen.queryByText("BTCUSDT trade")).toBeNull()
    expect(screen.getByText("ETHUSDT trade")).toBeDefined()
    expect(screen.getByText("Reworked the thesis on the retest.")).toBeDefined()
    expect(screen.getAllByText(/trade$/).length).toBe(1)
  })

  it("keeps validation and escape close inside the new-entry modal", async () => {
    const user = userEvent.setup()
    renderJournal()

    await user.click(screen.getByRole("button", { name: "New Entry" }))
    expect(screen.getByRole("dialog", { name: /new journal entry/i })).toBeDefined()

    await user.clear(screen.getByLabelText("Date"))
    await user.click(screen.getByRole("button", { name: "Save Entry" }))

    expect(screen.getByText("Date is required.")).toBeDefined()
    expect(screen.getByText("Symbol is required.")).toBeDefined()
    expect(screen.getByText("Notes are required.")).toBeDefined()
    expect(screen.getByRole("dialog", { name: /new journal entry/i })).toBeDefined()

    await user.keyboard("{Escape}")

    expect(screen.queryByRole("dialog", { name: /new journal entry/i })).toBeNull()
  })
})
