import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  notifyLoginFailed,
  notifyLoginSucceeded,
  notifySignOut,
} from "@/components/shared/toast-events"

const toastMock = vi.hoisted(() => ({
  error: vi.fn(),
  info: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: toastMock,
}))

describe("auth workflow toasts", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits centralized login success and failure toasts", () => {
    notifyLoginSucceeded()
    notifyLoginFailed(new Error("Invalid credentials."))

    expect(toastMock.success).toHaveBeenCalledWith("Signed in", {
      description: "Session restored.",
    })
    expect(toastMock.error).toHaveBeenCalledWith("Sign in failed", {
      description: "Invalid credentials.",
    })
  })

  it("emits signout success and warning toasts", () => {
    notifySignOut(false)
    notifySignOut(true)

    expect(toastMock.success).toHaveBeenCalledTimes(1)
    expect(toastMock.warning).toHaveBeenCalledTimes(1)
  })
})
