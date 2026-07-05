import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom"

import { CommandPalette } from "./command-palette"

const useAuthMock = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/use-auth", () => ({
  useAuth: useAuthMock,
}))

function LocationProbe() {
  const location = useLocation()
  return <div>path {location.pathname}</div>
}

describe("CommandPalette", () => {
  it("opens with keyboard shortcut and runs route actions", async () => {
    useAuthMock.mockReturnValue({ isAuthenticated: true })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <CommandPalette />
        <Routes>
          <Route path="*" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.keyboard("{Control>}k{/Control}")
    expect(screen.getByText("Command Palette")).toBeDefined()

    await user.click(screen.getByRole("button", { name: "Market" }))

    expect(screen.getByText("path /market")).toBeDefined()
  }, 10000)
})
