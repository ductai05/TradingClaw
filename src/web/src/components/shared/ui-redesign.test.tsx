import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"

import { CardSkeleton } from "./card-skeleton"
import { DataTable } from "./data-table"
import { FilterBar } from "./filter-bar"
import { StatusBadge } from "./status-badge"
import { ViewModeToggle } from "./view-mode-toggle"

describe("Tier 2 shared UI controls", () => {
  it("renders select filters and search input with change handlers", async () => {
    const user = userEvent.setup()
    const onFilterChange = vi.fn()
    const onSearchChange = vi.fn()
    const onClear = vi.fn()

    function Harness() {
      const [searchValue, setSearchValue] = useState("")

      return (
        <FilterBar
          filters={[
            {
              label: "Status",
              options: [
                { label: "All statuses", value: "all" },
                { label: "Active", value: "active" },
              ],
              value: "all",
              onChange: onFilterChange,
            },
          ]}
          search={{
            label: "Search bots",
            placeholder: "Search by name",
            value: searchValue,
            onChange: (value) => {
              setSearchValue(value)
              onSearchChange(value)
            },
          }}
          onClear={onClear}
        />
      )
    }

    render(<Harness />)

    await user.selectOptions(screen.getByLabelText("Status"), "active")
    await user.type(screen.getByLabelText("Search bots"), "btc")
    await user.click(screen.getByRole("button", { name: "Clear filters" }))

    expect(onFilterChange).toHaveBeenCalledWith("active")
    expect(onSearchChange).toHaveBeenLastCalledWith("btc")
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  it("renders semantic status badges for states and severities", () => {
    render(<StatusBadge status="critical" label="Critical" />)

    const badge = screen.getByText("Critical")
    expect(badge.getAttribute("data-status")).toBe("critical")
    expect(badge.getAttribute("aria-label")).toBe("Critical")
  })

  it("switches between grid and list view modes", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(<ViewModeToggle value="grid" onChange={onChange} />)

    expect(screen.getByRole("button", { name: "Grid view" }).getAttribute("aria-pressed")).toBe("true")
    await user.click(screen.getByRole("button", { name: "List view" }))

    expect(onChange).toHaveBeenCalledWith("list")
  })

  it("renders data table columns, rows, and empty copy", () => {
    const columns = [
      { key: "symbol", header: "Symbol" },
      { key: "pnl", header: "PnL", align: "right" as const },
    ]

    const { rerender } = render(
      <DataTable
        ariaLabel="Bot list"
        columns={columns}
        rows={[{ id: "bot-1", symbol: "BTCUSDT", pnl: "+12.4%" }]}
      />,
    )

    expect(screen.getByRole("table", { name: "Bot list" })).toBeTruthy()
    expect(screen.getByText("BTCUSDT")).toBeTruthy()
    expect(screen.getByText("+12.4%")).toBeTruthy()

    rerender(<DataTable ariaLabel="Bot list" columns={columns} rows={[]} emptyMessage="No bots match" />)
    expect(screen.getByText("No bots match")).toBeTruthy()
  })

  it("renders a stable number of card skeletons", () => {
    render(<CardSkeleton count={3} ariaLabel="Loading bot cards" />)

    expect(screen.getAllByLabelText("Loading bot cards")).toHaveLength(3)
  })
})
