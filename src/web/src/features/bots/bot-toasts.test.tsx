import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  notifyBotCreated,
  notifyBotCreateFailed,
  notifyBotPendingEvaluation,
  notifyBotRetry,
  notifyBotValidationWarning,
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

describe("bot workflow toasts", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits create success, create failure, pending evaluation, retry, and validation toasts", () => {
    notifyBotValidationWarning("Choose a strategy.")
    notifyBotCreated("Trailing Stop")
    notifyBotCreateFailed(new Error("Simulation failed."))
    notifyBotPendingEvaluation("sim-1")
    notifyBotRetry("sim-1")

    expect(toastMock.warning).toHaveBeenCalledTimes(2)
    expect(toastMock.success).toHaveBeenCalledTimes(1)
    expect(toastMock.error).toHaveBeenCalledTimes(1)
    expect(toastMock.info).toHaveBeenCalledTimes(1)
  })
})
