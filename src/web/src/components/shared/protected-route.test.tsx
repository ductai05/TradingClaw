import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom"

import { NormalizedApiError } from "@/lib/api-errors"
import { ProtectedRoute } from "./protected-route"

const useAuthMock = vi.hoisted(() => vi.fn())
const useProfileMock = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/use-auth", () => ({
  useAuth: useAuthMock,
}))

vi.mock("@/features/profile/use-profile", () => ({
  useProfile: useProfileMock,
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
        <Route path="/" element={<div>dashboard screen</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/account" element={<div>private screen</div>} />
          <Route path="/onboarding" element={<div>onboarding screen</div>} />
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

  function mockAuthenticatedUser() {
    useAuthMock.mockReturnValue({
      isReady: true,
      initialized: true,
      isAuthenticated: true,
      loading: false,
      session: { expiresAt: Math.floor(Date.now() / 1000) + 300 },
    })
  }

  function mockExistingProfile() {
    useProfileMock.mockReturnValue({
      data: {
        fullName: "Existing Trader",
        avatarUrl: "",
        riskLevel: "medium",
        investmentGoal: "Long-term growth",
        onboardingCompleted: true,
        userState: "active",
      },
      error: null,
      isPending: false,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
  }

  it("renders protected content for authenticated users", async () => {
    mockAuthenticatedUser()
    mockExistingProfile()

    renderRoute()

    expect(await screen.findByText("private screen")).toBeDefined()
    expect(useProfileMock).toHaveBeenCalled()
  })

  it("redirects unauthenticated users to login", async () => {
    useAuthMock.mockReturnValue({
      isReady: true,
      initialized: true,
      isAuthenticated: false,
      loading: false,
      session: null,
    })
    useProfileMock.mockReturnValue({
      data: undefined,
      error: null,
      isPending: false,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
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

    mockExistingProfile()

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
    useProfileMock.mockReturnValue({
      data: undefined,
      error: null,
      isPending: false,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })

    renderRoute("/account")

    expect(await screen.findByText("from /account")).toBeDefined()
    expect(await screen.findByText("Sign in to access this workspace.")).toBeDefined()
  })

  it("redirects authenticated users to onboarding when profile lookup returns 404", async () => {
    mockAuthenticatedUser()
    useProfileMock.mockReturnValue({
      data: undefined,
      error: new NormalizedApiError({
        code: "not_found",
        message: "Profile not found.",
        retryable: false,
        status: 404,
      }),
      isPending: false,
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
    })

    renderRoute("/account")

    expect(await screen.findByText("onboarding screen")).toBeDefined()
  })

  it("keeps onboarding reachable for authenticated users who still have no profile", async () => {
    mockAuthenticatedUser()
    useProfileMock.mockReturnValue({
      data: undefined,
      error: new NormalizedApiError({
        code: "not_found",
        message: "Profile not found.",
        retryable: false,
        status: 404,
      }),
      isPending: false,
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
    })

    renderRoute("/onboarding")

    expect(await screen.findByText("onboarding screen")).toBeDefined()
  })

  it("redirects authenticated users with existing profiles away from onboarding", async () => {
    mockAuthenticatedUser()
    mockExistingProfile()

    renderRoute("/onboarding")

    expect(await screen.findByText("dashboard screen")).toBeDefined()
  })

  it("shows a retryable state for profile service errors that are not missing profile", async () => {
    mockAuthenticatedUser()
    const refetch = vi.fn()
    useProfileMock.mockReturnValue({
      data: undefined,
      error: new NormalizedApiError({
        code: "server_error",
        message: "Profile service unavailable.",
        retryable: true,
        status: 503,
      }),
      isPending: false,
      isLoading: false,
      isError: true,
      refetch,
    })

    renderRoute("/account")

    expect(await screen.findByText("Profile unavailable")).toBeDefined()
    expect(screen.getByRole("button", { name: /retry/i })).toBeDefined()
  })
})
