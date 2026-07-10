import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { PeriodSelector } from "./period-selector"

describe("PeriodSelector", () => {
  afterEach(() => {
    cleanup()
  })

  it("opens period options, marks the current value, and closes after selection", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(<PeriodSelector value="this-week" onChange={onChange} />)

    const button = screen.getByRole("button", { name: /report period/i })
    expect(button.getAttribute("aria-expanded")).toBe("false")

    await user.click(button)

    expect(button.getAttribute("aria-expanded")).toBe("true")
    const listbox = screen.getByRole("listbox", { name: /report period options/i })
    expect(within(listbox).getByRole("option", { name: "This Week" }).getAttribute("aria-selected")).toBe("true")
    expect(within(listbox).getByRole("option", { name: "This Month" }).getAttribute("aria-selected")).toBe("false")

    await user.click(within(listbox).getByRole("option", { name: "This Month" }))

    expect(onChange).toHaveBeenCalledWith("this-month")
    expect(screen.queryByRole("listbox", { name: /report period options/i })).toBeNull()
  })
})
