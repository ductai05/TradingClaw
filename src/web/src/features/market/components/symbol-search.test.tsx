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
    render(<SymbolSearch onSelect={vi.fn()} selectedSymbol="BTCUSDT" />)

    await user.click(screen.getByRole("button", { name: /open asset selector/i }))
    await user.type(screen.getByLabelText("Search symbols"), "ltc")

    expect(screen.getByText("LTCUSDT")).toBeDefined()
    expect(screen.getByText("Litecoin")).toBeDefined()
    expect(screen.queryByRole("option", { name: /BTCUSDT/i })).toBeNull()
  })

  it("emits selected symbol", async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<SymbolSearch onSelect={onSelect} selectedSymbol="BTCUSDT" />)

    await user.click(screen.getByRole("button", { name: /open asset selector/i }))
    await user.type(screen.getByLabelText("Search symbols"), "eth")
    await user.click(screen.getByRole("option", { name: /ETHUSDT/i }))

    expect(onSelect).toHaveBeenCalledWith("ETHUSDT")
  })

  it("renders backend enriched asset metadata and unsupported funding state", async () => {
    const user = userEvent.setup()
    render(
      <SymbolSearch
        selectedSymbol="BTCUSDT"
        onSelect={vi.fn()}
        symbols={[
          {
            symbol: "BTCUSDT",
            baseAsset: "BTC",
            quoteAsset: "USDT",
            name: "Bitcoin",
            market: "binance",
            lastPrice: 68420.5,
            changePct: 1.25,
            fundingState: "unsupported",
          },
        ]}
      />,
    )

    await user.click(screen.getByRole("button", { name: /open asset selector/i }))

    expect(screen.getByText("$68,420.5")).toBeDefined()
    expect(screen.getByText("+1.25%")).toBeDefined()
    expect(screen.getByText(/funding unsupported/i)).toBeDefined()
  })
})
