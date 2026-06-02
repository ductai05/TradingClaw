import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter, Route, Routes } from "react-router-dom"

import { ThemeProvider } from "@/providers/theme-provider"
import RootLayout from "./root-layout"

const logoutMock = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    isAuthenticated: true,
    logout: logoutMock,
  }),
}))

vi.mock("@/components/shared/toast-events", () => ({
  notifySignOut: vi.fn(),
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
