import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { JournalEntryForm } from "./journal-entry-form"

describe("JournalEntryForm", () => {
  afterEach(() => cleanup())

  it("validates required fields before submit", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(<JournalEntryForm onCancel={vi.fn()} onSubmit={onSubmit} variant="modal" />)

    await user.clear(screen.getByLabelText("Date"))
    await user.click(screen.getByRole("button", { name: "Save Entry" }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText("Date is required.")).toBeDefined()
    expect(screen.getByText("Symbol is required.")).toBeDefined()
    expect(screen.getByText("Notes are required.")).toBeDefined()
  })

  it("validates optional numeric fields and submits supported entry data", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(<JournalEntryForm onCancel={vi.fn()} onSubmit={onSubmit} variant="modal" />)

    await user.type(screen.getByLabelText("Symbol"), "ethusdt")
    await user.type(screen.getByLabelText("Entry price"), "not-a-number")
    await user.type(screen.getByLabelText("Notes"), "Failed chase entry.")
    await user.click(screen.getByRole("button", { name: "Save Entry" }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText("Entry price must be a valid number.")).toBeDefined()

    await user.clear(screen.getByLabelText("Entry price"))
    await user.type(screen.getByLabelText("Entry price"), "2500")
    await user.type(screen.getByLabelText("Tags"), "review, discipline")
    await user.click(screen.getByRole("button", { name: "Save Entry" }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        entryPrice: 2500,
        notes: "Failed chase entry.",
        symbol: "ETHUSDT",
        tags: ["review", "discipline"],
      }),
    )
  })
})
