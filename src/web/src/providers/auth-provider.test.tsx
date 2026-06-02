import { cleanup, render, waitFor } from "@testing-library/react"
import type { AuthChangeEvent, Session } from "@supabase/supabase-js"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { selectAccessToken, useAuthStore } from "@/stores/auth-store"
import { AuthProvider, INITIAL_SESSION_RESTORE_TIMEOUT_MS } from "./auth-provider"

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signOut: vi.fn(),
}))

type AuthChangeCallback = (event: AuthChangeEvent, session: Session | null) => void

let authChangeCallback: AuthChangeCallback | null = null
let unsubscribeMock: ReturnType<typeof vi.fn>

vi.mock("@/lib/supabase", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/supabase")>()
  return {
    ...actual,
    getAuthStorageMode: vi.fn(() => "session"),
    supabase: { auth: authMock },
  }
})

function mockSession(): Session {
  return {
    access_token: "token-123",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: 123456,
    refresh_token: "refresh-123",
    user: {
      id: "user-1",
      aud: "authenticated",
      role: "authenticated",
      email: "user@example.com",
      app_metadata: {},
      user_metadata: { full_name: "Test User" },
      created_at: "2026-06-02T00:00:00.000Z",
      updated_at: "2026-06-02T00:00:00.000Z",
    },
  } as Session
}

describe("AuthProvider", () => {
  beforeEach(() => {
    useAuthStore.getState().logoutCleanup()
    authChangeCallback = null
    unsubscribeMock = vi.fn()
    authMock.getSession.mockResolvedValue({ data: { session: mockSession() }, error: null })
    authMock.onAuthStateChange.mockImplementation((callback: AuthChangeCallback) => {
      authChangeCallback = callback
      return {
        data: { subscription: { unsubscribe: unsubscribeMock } },
      }
    })
    authMock.signOut.mockResolvedValue({ error: null })
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.clearAllMocks()
    useAuthStore.getState().logoutCleanup()
  })

  it("hydrates the auth store from a mocked Supabase session", async () => {
    render(
      <AuthProvider>
        <div>ready</div>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(useAuthStore.getState().user?.id).toBe("user-1")
    })

    expect(selectAccessToken()).toBe("token-123")
    expect(authMock.onAuthStateChange).toHaveBeenCalledTimes(1)
  })

  it("handles Supabase sign-out events and unsubscribes on cleanup", async () => {
    const { unmount } = render(
      <AuthProvider>
        <div>ready</div>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(useAuthStore.getState().user?.id).toBe("user-1")
    })

    authChangeCallback?.("SIGNED_OUT", null)

    expect(useAuthStore.getState().user).toBeNull()
    expect(useAuthStore.getState().lastAuthEvent).toBe("signed_out")

    unmount()

    expect(unsubscribeMock).toHaveBeenCalledTimes(1)
  })

  it("clears local auth state when initial session restore times out", async () => {
    vi.useFakeTimers()
    authMock.getSession.mockReturnValue(new Promise(() => undefined))

    render(
      <AuthProvider>
        <div>ready</div>
      </AuthProvider>,
    )

    await vi.advanceTimersByTimeAsync(INITIAL_SESSION_RESTORE_TIMEOUT_MS)

    expect(useAuthStore.getState().initialized).toBe(true)
    expect(useAuthStore.getState().loading).toBe(false)
    expect(useAuthStore.getState().user).toBeNull()
    expect(useAuthStore.getState().error?.message).toBe("Initial auth session restore timed out.")
  })
})
