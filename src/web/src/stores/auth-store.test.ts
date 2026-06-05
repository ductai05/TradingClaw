import { beforeEach, describe, expect, it } from "vitest"

import { redactedAuthMessage } from "@/features/auth/auth-errors"
import { AUTH_STORAGE_MODE_KEY, SUPABASE_STORAGE_KEY } from "@/lib/supabase"
import { selectAccessToken, selectAuthIsReady, useAuthStore } from "./auth-store"

describe("auth store", () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
    useAuthStore.getState().logoutCleanup()
  })

  it("migrates Supabase session storage when remember me changes", () => {
    window.sessionStorage.setItem(SUPABASE_STORAGE_KEY, "session-payload")

    useAuthStore.getState().migrateRememberMe(true)

    expect(window.localStorage.getItem(SUPABASE_STORAGE_KEY)).toBe("session-payload")
    expect(window.sessionStorage.getItem(SUPABASE_STORAGE_KEY)).toBeNull()
    expect(window.localStorage.getItem(AUTH_STORAGE_MODE_KEY)).toBe("local")

    useAuthStore.getState().migrateRememberMe(false)

    expect(window.sessionStorage.getItem(SUPABASE_STORAGE_KEY)).toBe("session-payload")
    expect(window.localStorage.getItem(SUPABASE_STORAGE_KEY)).toBeNull()
    expect(window.localStorage.getItem(AUTH_STORAGE_MODE_KEY)).toBe("session")
  })

  it("prunes both browser storage adapters on logout", () => {
    window.localStorage.setItem(SUPABASE_STORAGE_KEY, "local-payload")
    window.sessionStorage.setItem(SUPABASE_STORAGE_KEY, "session-payload")
    window.localStorage.setItem(AUTH_STORAGE_MODE_KEY, "local")
    useAuthStore.getState().setSession(
      {
        user: { id: "user-1", email: "user@example.com" },
        rememberMe: true,
        storageMode: "local",
      },
      "access-token-should-disappear",
    )

    useAuthStore.getState().logoutCleanup()

    expect(window.localStorage.getItem(SUPABASE_STORAGE_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(SUPABASE_STORAGE_KEY)).toBeNull()
    expect(window.localStorage.getItem(AUTH_STORAGE_MODE_KEY)).toBeNull()
    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(useAuthStore.getState().rememberMe).toBe(false)
    expect(useAuthStore.getState().storageMode).toBe("session")
    expect(useAuthStore.getState().lastAuthEvent).toBe("signed_out")
  })

  it("tracks auth readiness separately from authentication state", () => {
    useAuthStore.setState({
      user: null,
      session: null,
      accessToken: null,
      loading: true,
      initialized: false,
      isReady: false,
    })

    expect(selectAuthIsReady()).toBe(false)

    useAuthStore.getState().setSession(
      {
        user: { id: "user-1", email: "user@example.com" },
        rememberMe: false,
        storageMode: "session",
      },
      "access-token-ready",
    )

    expect(selectAuthIsReady()).toBe(true)
    expect(selectAccessToken()).toBe("access-token-ready")
    expect(useAuthStore.getState().initialized).toBe(true)
    expect(useAuthStore.getState().loading).toBe(false)
  })

  it("marks auth ready after cleanup so route guards can settle", () => {
    useAuthStore.setState({
      user: { id: "user-1", email: "user@example.com" },
      session: {
        user: { id: "user-1", email: "user@example.com" },
        rememberMe: true,
        storageMode: "local",
      },
      accessToken: "access-token-active",
      loading: true,
      initialized: false,
      isReady: false,
    })

    useAuthStore.getState().logoutCleanup()

    expect(selectAuthIsReady()).toBe(true)
    expect(selectAccessToken()).toBeNull()
  })

  it("redacts token-shaped values from auth messages", () => {
    expect(redactedAuthMessage("failed Bearer eyJabc.def.ghi")).toBe("failed [redacted]")
  })
})
