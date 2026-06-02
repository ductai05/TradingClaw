import { beforeEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import {
  notifyCredentialDeleted,
  notifyCredentialFailed,
  notifyCredentialRotated,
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

describe("credential toast events", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits success toasts for rotate and delete workflows", () => {
    notifyCredentialRotated()
    notifyCredentialDeleted()

    expect(toastMock.success).toHaveBeenCalledTimes(2)
  })

  it("emits validation, unauthorized, and network failure toasts", () => {
    notifyCredentialFailed(
      "rotate",
      new NormalizedApiError({
        code: "validation_error",
        message: "Backend rejected values.",
        retryable: false,
        status: 422,
      }),
    )
    notifyCredentialFailed(
      "delete",
      new NormalizedApiError({
        code: "unauthorized",
        message: "Sign in required.",
        retryable: false,
        status: 401,
      }),
    )
    notifyCredentialFailed(
      "rotate",
      new NormalizedApiError({
        code: "network_error",
        message: "Backend unreachable.",
        retryable: true,
      }),
    )

    expect(toastMock.warning).toHaveBeenCalledTimes(2)
    expect(toastMock.error).toHaveBeenCalledTimes(1)
  })
})
