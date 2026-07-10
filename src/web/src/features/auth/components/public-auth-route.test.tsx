import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter, Route, Routes } from "react-router-dom"

import { PublicAuthRoute } from "./public-auth-route"

const useAuthMock = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/use-auth", () => ({
  useAuth: useAuthMock,
}))

function renderPublicRoute(authState: unknown, initialEntry: string | { pathname: string; state?: unknown }) {
  useAuthMock.mockReturnValue(authState)
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<PublicAuthRoute />}>
          <Route path="/login" element={<div>login screen</div>} />
          <Route path="/reset-password" element={<div>reset screen</div>} />
        </Route>
        <Route path="/reports" element={<div>reports screen</div>} />
        <Route path="/" element={<div>dashboard screen</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe("PublicAuthRoute", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders public auth content for unauthenticated users", () => {
    renderPublicRoute(
      { initialized: true, isAuthenticated: false, loading: false },
      "/login",
    )

    expect(screen.getByText("login screen")).toBeDefined()
  })

  it("redirects authenticated users to the requested app route", async () => {
    renderPublicRoute(
      { initialized: true, isAuthenticated: true, loading: false },
      { pathname: "/login", state: { from: { pathname: "/reports" } } },
    )

    expect(await screen.findByText("reports screen")).toBeDefined()
  })

  it("keeps authenticated recovery sessions on the reset-password route", async () => {
    renderPublicRoute(
      { initialized: true, isAuthenticated: true, loading: false },
      "/reset-password#type=recovery&access_token=redacted",
    )

    expect(await screen.findByText("reset screen")).toBeDefined()
  })

  it("shows a loading spinner until auth initialization finishes", () => {
    const { container } = renderPublicRoute(
      { initialized: false, isAuthenticated: false, loading: true },
      "/login",
    )

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()
  })
})
