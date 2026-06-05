import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { AppBreadcrumbs } from "./app-breadcrumbs"

describe("AppBreadcrumbs", () => {
  it("renders dashboard breadcrumb for nested routes", () => {
    render(
      <MemoryRouter initialEntries={["/market/BTCUSDT"]}>
        <AppBreadcrumbs />
      </MemoryRouter>,
    )

    expect(screen.getByText("Dashboard")).toBeDefined()
    expect(screen.getByText("Market")).toBeDefined()
    expect(screen.getByText("BTCUSDT")).toBeDefined()
  })
})
