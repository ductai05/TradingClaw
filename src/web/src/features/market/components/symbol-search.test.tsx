import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { SymbolSearch } from "./symbol-search"

describe("SymbolSearch", () => {
  afterEach(() => {
    cleanup()
  })

  it("filters symbols by name and symbol", async () => {
    const user = userEvent.setup()
    render(<SymbolSearch onSelect={vi.fn()} />)

    await user.type(screen.getByLabelText("Search symbols"), "sol")

    expect(screen.getByText("SOLUSDT")).toBeDefined()
    expect(screen.queryByText("BTCUSDT")).toBeNull()
  })

  it("emits selected symbol", async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<SymbolSearch onSelect={onSelect} />)

    await user.type(screen.getByLabelText("Search symbols"), "eth")
    await user.click(screen.getByRole("button", { name: /ETHUSDT/i }))

    expect(onSelect).toHaveBeenCalledWith("ETHUSDT")
  })
})
