import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  notifyBotCreated,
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

  it("emits warning events for dashboard alerts and stream warnings", () => {
    notifyDashboardAlert("BTCUSDT risk alert")
    notifyStreamWarning("Market stream is stale")

    expect(toastMock.warning).toHaveBeenCalledTimes(2)
  })
})
