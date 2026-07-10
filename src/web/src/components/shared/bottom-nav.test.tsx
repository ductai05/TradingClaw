import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { BottomNav } from "./bottom-nav"

const logoutMock = vi.hoisted(() => vi.fn())
const notifySignOutMock = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    logout: logoutMock,
  }),
}))

vi.mock("@/components/shared/toast-events", () => ({
  notifySignOut: notifySignOutMock,
}))

describe("BottomNav", () => {
  beforeEach(() => {
    logoutMock.mockReset()
    notifySignOutMock.mockReset()
    logoutMock.mockResolvedValue({ error: null })
    window.innerWidth = 360
  })

  afterEach(() => {
    cleanup()
  })

  it("renders mobile navigation links", () => {
    render(
      <MemoryRouter>
        <BottomNav />
      </MemoryRouter>,
    )

    expect(screen.getByRole("link", { name: /Dashboard/i }).getAttribute("href")).toBe("/")
    expect(screen.getByRole("link", { name: /Settings/i }).getAttribute("href")).toBe("/settings")
  })

  it("keeps logout available in the 360 px mobile navigation surface", async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <BottomNav />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole("button", { name: /log out/i }))

    expect(logoutMock).toHaveBeenCalledTimes(1)
    expect(notifySignOutMock).toHaveBeenCalledWith(false)
  })
})
