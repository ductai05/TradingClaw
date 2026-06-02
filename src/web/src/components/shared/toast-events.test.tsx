import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  notifyBotCreated,
  notifyCredentialAddUnavailable,
  notifyCredentialDeleted,
  notifyCredentialRotated,
  notifyDashboardAlert,
  notifyProfileSaved,
  notifySignOut,
  notifyStreamWarning,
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
  })

  it("emits success events for signout, profile, credential, and bot workflows", () => {
    notifySignOut()
    notifyProfileSaved()
    notifyCredentialRotated()
    notifyCredentialDeleted()
    notifyBotCreated("Momentum Breakout")

    expect(toastMock.success).toHaveBeenCalledTimes(5)
  })

  it("emits an info event when credential creation is unavailable", () => {
    notifyCredentialAddUnavailable()

    expect(toastMock.info).toHaveBeenCalledWith("Add credential", {
      description: "Credential creation is not available in this flow yet.",
    })
  })

  it("emits warning events for dashboard alerts and stream warnings", () => {
    notifyDashboardAlert("BTCUSDT risk alert")
    notifyStreamWarning("Market stream is stale")

    expect(toastMock.warning).toHaveBeenCalledTimes(2)
  })
})
