import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter, Route, Routes } from "react-router-dom"

import { ThemeProvider } from "@/providers/theme-provider"
import RootLayout from "./root-layout"

const logoutMock = vi.hoisted(() => vi.fn())
const backendStatusMock = vi.hoisted(() => vi.fn())
const profileMock = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    isAuthenticated: true,
    logout: logoutMock,
    user: {
      avatarUrl: "",
      email: "layout@example.com",
      fullName: "Layout User",
      id: "layout-user",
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

vi.mock("@/features/dashboard/hooks/use-dashboard-data", () => ({
  useDashboardBotStatus: () => ({
    data: { byStatus: { running: 2, triggered: 1, stopped: 3 }, totalSimulations: 6 },
    isLoading: false,
    isError: false,
  }),
}))

vi.mock("@/components/shared/toast-events", () => ({
  notifySignOut: vi.fn(),
}))

vi.mock("@/features/market/hooks/use-market-data", () => ({
  useAssetSummaries: () => ({ data: { assets: [] }, isLoading: false }),
}))

function renderLayout(path = "/market") {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<RootLayout />}>
            <Route path="/" element={<div>Dashboard content</div>} />
            <Route path="/market" element={<div>Market content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe("RootLayout responsive shell", () => {
  beforeEach(() => {
    logoutMock.mockReset()
    logoutMock.mockResolvedValue({ error: null })
    backendStatusMock.mockReturnValue({
      description: "Health endpoint responded in 64 ms.",
      label: "Backend connected",
      latencyMs: 64,
      status: "connected",
    })
    profileMock.mockReturnValue({
      data: null,
      isError: false,
      isLoading: false,
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("keeps a bounded app shell and scrollable content area", () => {
    renderLayout()

    expect(screen.getByTestId("app-shell").className).toContain("h-dvh")
    expect(screen.getByTestId("app-shell").className).toContain("overflow-hidden")
    expect(screen.getByTestId("app-content").className).toContain("min-w-0")
    expect(screen.getByTestId("app-main").className).toContain("overflow-x-hidden")
    expect(screen.getByTestId("app-main").className).toContain("pb-24")
    expect(screen.getByTestId("app-main").className).toContain("md:p-6")
  })

  it("keeps desktop and mobile navigation surfaces stable at responsive breakpoints", () => {
    renderLayout("/")

    expect(screen.getByTestId("desktop-sidebar").className).toContain("hidden")
    expect(screen.getByTestId("desktop-sidebar").className).toContain("md:flex")
    expect(screen.getByTestId("topbar").className).toContain("shrink-0")
    expect(screen.getByTestId("mobile-bottom-nav").className).toContain("fixed")
    expect(screen.getByTestId("mobile-bottom-nav").className).toContain("md:hidden")
  })
})
