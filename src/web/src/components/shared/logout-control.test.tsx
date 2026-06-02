import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { LogoutControl } from "./logout-control"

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

function LocationProbe() {
  const location = useLocation()
  return <span data-testid="location">{location.pathname}</span>
}

function renderLogoutControl() {
  return render(
    <MemoryRouter initialEntries={["/profile"]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <LogoutControl />
              <LocationProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe("LogoutControl", () => {
  beforeEach(() => {
    logoutMock.mockReset()
    notifySignOutMock.mockReset()
    logoutMock.mockResolvedValue({ error: null })
  })

  afterEach(() => {
    cleanup()
  })

  it("signs out remotely, sends a success toast, and redirects to login", async () => {
    const user = userEvent.setup()
    renderLogoutControl()

    await user.click(screen.getByRole("button", { name: /log out/i }))

    expect(logoutMock).toHaveBeenCalledTimes(1)
    expect(notifySignOutMock).toHaveBeenCalledWith(false)
    expect(screen.getByTestId("location").textContent).toBe("/login")
  })

  it("still redirects and warns when remote sign out fails after local cleanup", async () => {
    const user = userEvent.setup()
    logoutMock.mockResolvedValue({
      error: {
        code: "network_error",
        message: "Remote sign out failed.",
        source: "network",
        recoverable: true,
      },
    })

    renderLogoutControl()

    await user.click(screen.getByRole("button", { name: /log out/i }))

    expect(logoutMock).toHaveBeenCalledTimes(1)
    expect(notifySignOutMock).toHaveBeenCalledWith(true)
    expect(screen.getByTestId("location").textContent).toBe("/login")
  })

  it("shows a stable loading state while logout is pending", async () => {
    const user = userEvent.setup()
    let resolveLogout: (value: { error: null }) => void = () => undefined
    logoutMock.mockReturnValue(
      new Promise((resolve) => {
        resolveLogout = resolve
      }),
    )

    renderLogoutControl()
    await user.click(screen.getByRole("button", { name: /log out/i }))

    expect(screen.getByRole("button", { name: /signing out/i }).hasAttribute("disabled")).toBe(true)

    resolveLogout({ error: null })
    await waitFor(() => expect(notifySignOutMock).toHaveBeenCalledWith(false))
  })
})
