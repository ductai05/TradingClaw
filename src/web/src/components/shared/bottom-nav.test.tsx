import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { BottomNav } from "./bottom-nav"

describe("BottomNav", () => {
  it("renders mobile navigation links", () => {
    render(
      <MemoryRouter>
        <BottomNav />
      </MemoryRouter>,
    )

    expect(screen.getByRole("link", { name: /Dashboard/i }).getAttribute("href")).toBe("/")
    expect(screen.getByRole("link", { name: /Settings/i }).getAttribute("href")).toBe("/settings")
  })
})
