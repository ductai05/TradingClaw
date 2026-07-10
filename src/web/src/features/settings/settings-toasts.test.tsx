import { beforeEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import {
  notifyProfileSaved,
  notifySettingsFailed,
  notifySettingsSaved,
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

describe("profile and settings workflow toasts", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits centralized save success toasts", () => {
    notifyProfileSaved()
    notifySettingsSaved()

    expect(toastMock.success).toHaveBeenCalledTimes(2)
  })

  it("emits validation, unauthorized, and network failure toasts", () => {
    notifySettingsFailed(
      new NormalizedApiError({
        code: "validation_error",
        message: "Invalid settings.",
        retryable: false,
        status: 422,
      }),
    )
    notifySettingsFailed(
      new NormalizedApiError({
        code: "unauthorized",
        message: "Sign in required.",
        retryable: false,
        status: 401,
      }),
    )
    notifySettingsFailed(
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
