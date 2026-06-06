import { Suspense, type ReactNode } from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { createMemoryRouter, RouterProvider } from "react-router-dom"

import { appRoutes } from "./app-routes"
import App from "./App"

const useAuthMock = vi.hoisted(() => vi.fn())
const useProfileMock = vi.hoisted(() => vi.fn())
const toastProviderMock = vi.hoisted(() => vi.fn(() => <div data-testid="toast-provider" />))

vi.mock("@/hooks/use-auth", () => ({
  useAuth: useAuthMock,
}))

vi.mock("@/features/profile/use-profile", () => ({
  useProfile: useProfileMock,
}))

vi.mock("@/providers/auth-provider", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

vi.mock("@/providers/theme-provider", () => ({
  ThemeProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

vi.mock("@/components/shared/toast-events", () => ({
  ToastProvider: toastProviderMock,
  notifyUnexpectedError: vi.fn(),
}))

vi.mock("@/layouts/root-layout", async () => {
  const { Outlet } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom")
  return {
    default: () => (
      <div>
        <div>root shell</div>
        <Outlet />
      </div>
    ),
  }
})

vi.mock("@/features/auth/pages/login-page", () => ({
  default: () => <div>login route</div>,
}))
vi.mock("@/features/auth/pages/register-page", () => ({
  default: () => <div>register route</div>,
}))
vi.mock("@/features/auth/pages/forgot-password-page", () => ({
  default: () => <div>forgot route</div>,
}))
vi.mock("@/features/auth/pages/reset-password-page", () => ({
  default: () => <div>reset route</div>,
}))
vi.mock("@/features/docs", () => ({
  default: () => <div>docs route</div>,
}))
vi.mock("@/features/dashboard", () => ({
  default: () => <div>dashboard route</div>,
}))
vi.mock("@/features/market", () => ({
  default: () => <div>market route</div>,
}))
vi.mock("@/features/bots", () => ({
  default: () => <div>bots route</div>,
}))
vi.mock("@/features/alerts", () => ({
  default: () => <div>alerts route</div>,
}))
vi.mock("@/features/journal", () => ({
  default: () => <div>journal route</div>,
}))
vi.mock("@/features/reports", () => ({
  default: () => <div>reports route</div>,
}))
vi.mock("@/features/settings", () => ({
  default: () => <div>settings route</div>,
}))
vi.mock("@/features/profile", () => ({
  default: () => <div>profile route</div>,
}))
vi.mock("@/features/onboarding", () => ({
  default: () => <div>onboarding route</div>,
}))

type ProfileRouteState = {
  data: unknown
  error: unknown
  isPending: boolean
  isLoading: boolean
  isError: boolean
  refetch: ReturnType<typeof vi.fn>
}

function existingProfileState(): ProfileRouteState {
  return {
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
  }
}

function renderRoute(
  path: string,
  isAuthenticated: boolean,
  profileState: ProfileRouteState = existingProfileState(),
) {
  useAuthMock.mockReturnValue({
    isReady: true,
    initialized: true,
    isAuthenticated,
    loading: false,
    session: { expiresAt: Math.floor(Date.now() / 1000) + 300 },
  })
  useProfileMock.mockReturnValue(isAuthenticated ? profileState : { ...profileState, data: undefined })
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })

  return render(
    <Suspense fallback={<div>loading</div>}>
      <RouterProvider router={router} />
    </Suspense>,
  )
}

describe("app routes", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders public auth routes without app shell", async () => {
    renderRoute("/login", false)

    expect(await screen.findByText("login route")).toBeDefined()
    expect(screen.queryByText("root shell")).toBeNull()
  })

  it("renders the public docs route without app shell", async () => {
    renderRoute("/docs#policy", false)

    expect(await screen.findByText("docs route")).toBeDefined()
    expect(screen.queryByText("root shell")).toBeNull()
  })

  it.each([
    ["/market", "market route"],
    ["/bots", "bots route"],
    ["/alerts", "alerts route"],
    ["/journal", "journal route"],
    ["/reports", "reports route"],
    ["/settings", "settings route"],
    ["/settings?tab=credentials", "settings route"],
    ["/settings?tab=llm", "settings route"],
    ["/settings?tab=unknown", "settings route"],
  ])("renders protected app route %s for authenticated users", async (path, routeText) => {
    renderRoute(path, true)

    expect(await screen.findByText("root shell")).toBeDefined()
    expect(await screen.findByText(routeText)).toBeDefined()
  })

  it("redirects /profile to the protected settings profile tab", async () => {
    renderRoute("/profile", true)

    expect(await screen.findByText("root shell")).toBeDefined()
    expect(await screen.findByText("settings route")).toBeDefined()
  })

  it("renders the protected onboarding route without the app shell", async () => {
    renderRoute("/onboarding", true, {
      data: undefined,
      error: {
        code: "not_found",
        message: "Profile not found.",
        retryable: false,
        status: 404,
      },
      isPending: false,
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
    })

    expect(await screen.findByText("onboarding route")).toBeDefined()
    expect(screen.queryByText("root shell")).toBeNull()
  })

  it("redirects unauthenticated protected routes to login", async () => {
    renderRoute("/bots", false)

    expect(await screen.findByText("login route")).toBeDefined()
  })

  it("mounts exactly one global toast provider at app root", async () => {
    useAuthMock.mockReturnValue({
      isReady: true,
      initialized: true,
      isAuthenticated: true,
      loading: false,
      session: { expiresAt: Math.floor(Date.now() / 1000) + 300 },
    })
    useProfileMock.mockReturnValue(existingProfileState())

    render(<App />)

    expect(await screen.findAllByTestId("toast-provider")).toHaveLength(1)
    expect(toastProviderMock).toHaveBeenCalledTimes(1)
  })
})
