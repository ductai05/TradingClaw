import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios"
import { AxiosError } from "axios"
import { cleanup, render, waitFor } from "@testing-library/react"
import type { AuthChangeEvent, Session } from "@supabase/supabase-js"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api, apiClient } from "@/lib/api-client"
import { selectAccessToken, selectAuthIsReady, useAuthStore } from "@/stores/auth-store"
import { createApiResponse, originalApiAdapter } from "@/test/api-test-utils"
import { AuthProvider, INITIAL_SESSION_RESTORE_TIMEOUT_MS } from "./auth-provider"

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  refreshSession: vi.fn(),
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

function mockRefreshedSession(): Session {
  return {
    ...mockSession(),
    access_token: "token-refreshed",
    refresh_token: "refresh-refreshed",
  }
}

function unauthorizedError(config: InternalAxiosRequestConfig) {
  return new AxiosError(
    "unauthorized",
    undefined,
    config,
    undefined,
    {
      data: {},
      status: 401,
      statusText: "Unauthorized",
      headers: {},
      config,
    },
  )
}

describe("AuthProvider", () => {
  beforeEach(() => {
    useAuthStore.getState().logoutCleanup()
    authChangeCallback = null
    unsubscribeMock = vi.fn()
    authMock.getSession.mockResolvedValue({ data: { session: mockSession() }, error: null })
    authMock.refreshSession.mockResolvedValue({ data: { session: mockRefreshedSession() }, error: null })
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
    apiClient.defaults.adapter = originalApiAdapter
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
    expect(selectAuthIsReady()).toBe(true)
    expect(authMock.onAuthStateChange).toHaveBeenCalledTimes(1)
  })

  it("marks auth ready when Supabase restores no session", async () => {
    authMock.getSession.mockResolvedValue({ data: { session: null }, error: null })

    render(
      <AuthProvider>
        <div>ready</div>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(selectAuthIsReady()).toBe(true)
      expect(useAuthStore.getState().user).toBeNull()
    })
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
    expect(selectAuthIsReady()).toBe(true)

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
    expect(selectAuthIsReady()).toBe(true)
    expect(useAuthStore.getState().error?.message).toBe("Initial auth session restore timed out.")
  })

  it("syncs refreshed tokens from Supabase auth state events", async () => {
    render(
      <AuthProvider>
        <div>ready</div>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(selectAccessToken()).toBe("token-123")
    })

    authChangeCallback?.("TOKEN_REFRESHED", mockRefreshedSession())

    expect(selectAccessToken()).toBe("token-refreshed")
    expect(useAuthStore.getState().lastAuthEvent).toBe("token_refreshed")
    expect(selectAuthIsReady()).toBe(true)
  })

  it("refreshes once and retries concurrent 401 requests with the new token", async () => {
    render(
      <AuthProvider>
        <div>ready</div>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(selectAccessToken()).toBe("token-123")
    })

    const adapter = vi.fn<AxiosAdapter>(async (config) => {
      if (config.headers.Authorization === "Bearer token-123") {
        throw unauthorizedError(config)
      }
      return createApiResponse(config, { ok: true })
    })
    apiClient.defaults.adapter = adapter

    await expect(Promise.all([api.get("/private-a"), api.get("/private-b")])).resolves.toEqual([
      { ok: true },
      { ok: true },
    ])

    expect(authMock.refreshSession).toHaveBeenCalledTimes(1)
    expect(authMock.signOut).not.toHaveBeenCalled()
    expect(selectAccessToken()).toBe("token-refreshed")
  })

  it("signs out once when unauthorized recovery cannot refresh the session", async () => {
    authMock.refreshSession.mockResolvedValueOnce({
      data: { session: null },
      error: new Error("refresh failed"),
    })
    render(
      <AuthProvider>
        <div>ready</div>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(selectAccessToken()).toBe("token-123")
    })

    apiClient.defaults.adapter = vi.fn<AxiosAdapter>(async (config) => {
      throw unauthorizedError(config)
    })

    await expect(api.get("/private")).rejects.toMatchObject({
      code: "unauthorized",
    })

    expect(authMock.refreshSession).toHaveBeenCalledTimes(1)
    expect(authMock.signOut).toHaveBeenCalledTimes(1)
    expect(selectAccessToken()).toBeNull()
    expect(selectAuthIsReady()).toBe(true)
  })

  it("signs out once when a refreshed-token retry is still rejected", async () => {
    render(
      <AuthProvider>
        <div>ready</div>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(selectAccessToken()).toBe("token-123")
    })

    apiClient.defaults.adapter = vi.fn<AxiosAdapter>(async (config) => {
      throw unauthorizedError(config)
    })

    await expect(api.get("/private")).rejects.toMatchObject({
      code: "unauthorized",
    })

    expect(authMock.refreshSession).toHaveBeenCalledTimes(1)
    expect(authMock.signOut).toHaveBeenCalledTimes(1)
    expect(selectAccessToken()).toBeNull()
    expect(selectAuthIsReady()).toBe(true)
  })
})
