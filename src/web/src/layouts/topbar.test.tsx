import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ThemeProvider } from "@/providers/theme-provider"
import { Topbar } from "./topbar"

const logoutMock = vi.hoisted(() => vi.fn())
const notifySignOutMock = vi.hoisted(() => vi.fn())
const backendStatusMock = vi.hoisted(() => vi.fn())
const profileMock = vi.hoisted(() => vi.fn())
const monitorStatusMock = vi.hoisted(() => vi.fn())

vi.mock("@/features/dashboard/hooks/use-dashboard-data", () => ({
  useMonitorStatus: () => monitorStatusMock(),
}))

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    isAuthenticated: true,
    logout: logoutMock,
    user: {
      avatarUrl: "",
      email: "claw.trader@example.com",
      fullName: "Claw Trader",
      id: "auth-user-1",
      riskLevel: "medium",
    },
  }),
}))

vi.mock("@/hooks/use-backend-status", () => ({
  useBackendStatus: backendStatusMock,
}))

vi.mock("@/features/profile/use-profile", () => ({
  useProfile: profileMock,
}))

vi.mock("@/components/shared/toast-events", () => ({
  notifySignOut: notifySignOutMock,
}))

describe("Topbar Phase B1 shell UX", () => {
  beforeEach(() => {
    logoutMock.mockReset()
    notifySignOutMock.mockReset()
    backendStatusMock.mockReset()
    profileMock.mockReset()
    monitorStatusMock.mockReset()
    logoutMock.mockResolvedValue({ error: null })
    backendStatusMock.mockReturnValue({
      description: "Health endpoint responded in 84 ms.",
      label: "Backend connected",
      latencyMs: 84,
      status: "connected",
    })
    monitorStatusMock.mockReturnValue({
      data: {
        byStatus: { running: 2, triggered: 1, stopped: 1 },
      },
      isLoading: false,
      isError: false,
    })
    profileMock.mockReturnValue({
      data: {
        avatarUrl: "",
        email: "profile.trader@example.com",
        fullName: "Ada Risk",
        riskLevel: "high",
        userState: "active",
      },
      isError: false,
      isLoading: false,
    })
  })

  afterEach(() => {
    cleanup()
  })

  function renderTopbar() {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Topbar />
        </MemoryRouter>
      </ThemeProvider>,
    )
  }

  it("removes the global symbol search and shows live backend status", () => {
    renderTopbar()

    expect(screen.queryByPlaceholderText(/search symbol/i)).toBeNull()
    expect(screen.getByText("Backend connected")).toBeTruthy()
    expect(screen.getByRole("status").getAttribute("title")).toBe("Health endpoint responded in 84 ms.")
  })

  it.each([
    ["checking", "Checking backend", "waiting"],
    ["slow", "Backend slow", "slow response"],
    ["disconnected", "Backend disconnected", "health check failed"],
  ])("renders the %s backend status state", (status, label, description) => {
    backendStatusMock.mockReturnValue({
      description,
      label,
      latencyMs: status === "slow" ? 2200 : null,
      status,
    })

    renderTopbar()

    expect(screen.getByText(label)).toBeTruthy()
    expect(screen.getByRole("status").getAttribute("title")).toBe(description)
  })

  it("opens an accessible avatar dropdown with profile links and a safe upload gap", async () => {
    const user = userEvent.setup()
    renderTopbar()

    await user.click(screen.getByRole("button", { name: /open profile menu/i }))

    expect(await screen.findByText("Ada Risk")).toBeTruthy()
    expect(screen.getByText("profile.trader@example.com")).toBeTruthy()
    expect(screen.getByText("High risk")).toBeTruthy()
    expect(screen.getByText("Profile active")).toBeTruthy()
    expect(screen.getByRole("link", { name: /settings/i }).getAttribute("href")).toBe(
      "/settings?tab=profile",
    )
    expect(screen.getByRole("link", { name: /docs and support/i }).getAttribute("href")).toBe(
      "/docs",
    )
    expect(
      (screen.getByRole("button", { name: /avatar upload unavailable/i }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
    expect(screen.getByText(/profile avatar upload contract is not available/i)).toBeTruthy()
  })

  it("keeps logout available from the account menu", async () => {
    const user = userEvent.setup()
    renderTopbar()

    await user.click(screen.getByRole("button", { name: /open profile menu/i }))

    await user.click(await screen.findByRole("button", { name: /log out/i }))

    expect(logoutMock).toHaveBeenCalledTimes(1)
    expect(notifySignOutMock).toHaveBeenCalledWith(false)
  })
})
