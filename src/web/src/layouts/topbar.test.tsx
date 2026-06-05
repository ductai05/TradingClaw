import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { ThemeProvider } from "@/providers/theme-provider"
import { Topbar } from "./topbar"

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

describe("Topbar logout integration", () => {
  beforeEach(() => {
    logoutMock.mockReset()
    notifySignOutMock.mockReset()
    logoutMock.mockResolvedValue({ error: null })
  })

  it("exposes logout in the account area", async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Topbar />
        </MemoryRouter>
      </ThemeProvider>,
    )

    await user.click(screen.getByRole("button", { name: /log out/i }))

    expect(logoutMock).toHaveBeenCalledTimes(1)
    expect(notifySignOutMock).toHaveBeenCalledWith(false)
  })
})
