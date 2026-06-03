import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom"

import { ProtectedRoute } from "./protected-route"

const useAuthMock = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/use-auth", () => ({
  useAuth: useAuthMock,
}))

function LoginProbe() {
  const location = useLocation()
  const state = location.state as { from?: { pathname?: string }; authMessage?: string } | null
  return (
    <div>
      <div>login screen</div>
      <div>from {state?.from?.pathname ?? "none"}</div>
      <div>{state?.authMessage ?? "no auth copy"}</div>
    </div>
  )
}

function renderRoute(initialPath = "/account") {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<LoginProbe />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/account" element={<div>private screen</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe("ProtectedRoute", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders protected content for authenticated users", async () => {
    useAuthMock.mockReturnValue({
      isReady: true,
      initialized: true,
      isAuthenticated: true,
      loading: false,
      session: { expiresAt: Math.floor(Date.now() / 1000) + 300 },
    })

    renderRoute()

    expect(await screen.findByText("private screen")).toBeDefined()
  })

  it("redirects unauthenticated users to login", async () => {
    useAuthMock.mockReturnValue({
      isReady: true,
      initialized: true,
      isAuthenticated: false,
      loading: false,
      session: null,
    })

    renderRoute()

    expect(await screen.findByText("login screen")).toBeDefined()
  })

  it("shows a loading spinner until auth initialization finishes", () => {
    useAuthMock.mockReturnValue({
      isReady: false,
      initialized: false,
      isAuthenticated: false,
      loading: true,
      session: null,
    })

    const { container } = renderRoute()

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()
  })

  it("keeps loading while auth is initialized but not ready for API calls", () => {
    useAuthMock.mockReturnValue({
      isReady: false,
      initialized: true,
      isAuthenticated: false,
      loading: false,
      session: null,
    })

    const { container } = renderRoute()

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()
    expect(screen.queryByText("login screen")).toBeNull()
  })

  it("allows expired-looking sessions to render so Supabase refresh can recover them", async () => {
    useAuthMock.mockReturnValue({
      isReady: true,
      initialized: true,
      isAuthenticated: true,
      loading: false,
      session: { expiresAt: Math.floor(Date.now() / 1000) - 300 },
    })

    renderRoute()

    expect(await screen.findByText("private screen")).toBeDefined()
  })

  it("preserves the requested route and auth copy for login completion", async () => {
    useAuthMock.mockReturnValue({
      isReady: true,
      initialized: true,
      isAuthenticated: false,
      loading: false,
      session: null,
    })

    renderRoute("/account")

    expect(await screen.findByText("from /account")).toBeDefined()
    expect(await screen.findByText("Sign in to access this workspace.")).toBeDefined()
  })
})
