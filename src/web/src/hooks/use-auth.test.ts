import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useAuthStore } from "@/stores/auth-store"
import { useAuth } from "./use-auth"

const authMock = vi.hoisted(() => ({
  getUser: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  signUp: vi.fn(),
  updateUser: vi.fn(),
}))

vi.mock("@/lib/supabase", () => ({
  clearAuthStorage: vi.fn(),
  getAuthStorageMode: vi.fn(() => "session"),
  migrateAuthStorage: vi.fn(),
  supabase: { auth: authMock },
}))

describe("useAuth", () => {
  beforeEach(() => {
    useAuthStore.getState().logoutCleanup()
    authMock.getUser.mockResolvedValue({
      data: { user: { email: "trader@example.com" } },
      error: null,
    })
    authMock.resetPasswordForEmail.mockResolvedValue({ error: null })
    authMock.signInWithPassword.mockResolvedValue({ data: { session: null }, error: null })
    authMock.updateUser.mockResolvedValue({ error: null })
  })

  afterEach(() => {
    vi.clearAllMocks()
    useAuthStore.getState().logoutCleanup()
  })

  it("routes forgot-password emails back to the reset-password page", async () => {
    const { result } = renderHook(() => useAuth())

    await act(async () => {
      await result.current.forgotPassword({ email: "trader@example.com" })
    })

    expect(authMock.resetPasswordForEmail).toHaveBeenCalledWith("trader@example.com", {
      redirectTo: "http://localhost:3000/reset-password",
    })
  })

  it("reauthenticates with the old password before changing the current password", async () => {
    const { result } = renderHook(() => useAuth())

    await act(async () => {
      await result.current.changePassword({
        currentPassword: "OldPass1!",
        password: "NewPass1!",
        confirmPassword: "NewPass1!",
      })
    })

    expect(authMock.getUser).toHaveBeenCalledTimes(1)
    expect(authMock.signInWithPassword).toHaveBeenCalledWith({
      email: "trader@example.com",
      password: "OldPass1!",
    })
    expect(authMock.updateUser).toHaveBeenCalledWith({ password: "NewPass1!" })
  })
})
