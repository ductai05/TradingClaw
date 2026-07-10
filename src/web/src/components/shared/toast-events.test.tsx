import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  notifyBotCreated,
  notifyCredentialDeleted,
  notifyCredentialRotated,
  notifyDashboardAlert,
  notifyProfileSaved,
  notifySignOut,
  notifyStreamWarning,
  resetStreamWarningSuppressionForTests,
} from "./toast-events"

const toastMock = vi.hoisted(() => ({
  error: vi.fn(),
  info: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: toastMock,
}))

describe("toast workflow events", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resetStreamWarningSuppressionForTests()
  })

  it("emits success events for signout, profile, credential, and bot workflows", () => {
    notifySignOut()
    notifyProfileSaved()
    notifyCredentialRotated()
    notifyCredentialDeleted()
    notifyBotCreated("Momentum Breakout")

    expect(toastMock.success).toHaveBeenCalledTimes(5)
  })

  it("emits warning events for dashboard alerts and stream warnings", () => {
    notifyDashboardAlert("BTCUSDT risk alert")
    notifyStreamWarning("Market stream is stale")

    expect(toastMock.warning).toHaveBeenCalledTimes(2)
    expect(toastMock.warning).toHaveBeenLastCalledWith(
      "Market stream status",
      expect.objectContaining({
        description: "Market stream is stale",
        id: "market-stream-status",
      }),
    )
  })

  it("suppresses repeated market stream connection warning spam", () => {
    notifyStreamWarning("Market stream connection failed.")
    notifyStreamWarning("Market stream connection failed.")

    expect(toastMock.warning).toHaveBeenCalledTimes(1)
    expect(toastMock.warning).toHaveBeenCalledWith(
      "Market stream status",
      expect.objectContaining({
        description: "Market stream connection failed.",
        id: "market-stream-status",
      }),
    )
  })
})
